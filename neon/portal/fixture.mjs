// Optional native fixture. Always initialize a fresh private directory, listen
// on its Unix socket only, and discard the cluster and synthetic data at exit.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { Client } from "pg";

export async function localPostgres(bin) {
  if (!path.isAbsolute(bin)) throw new Error("Expected local PostgreSQL binary directory");
  const root = mkdtempSync(path.join(os.tmpdir(), "skyway-return-fixture-"));
  const data = path.join(root,"db");
  // macOS's system temporary path can exceed the Unix socket length limit.
  const socket = mkdtempSync("/tmp/skyway-return-sock-");
  const options = {host:socket,port:54937,user:"skyway_fixture",database:"postgres",ssl:false};
  const logfile = path.join(root,"postgres.log");
  const cli = (name,args) => execFileSync(path.join(bin,name),args,{encoding:"utf8",
    env:{PATH:bin + ":/usr/bin:/bin",LC_ALL:"C"},stdio:["ignore","pipe","pipe"]});
  let started=false;
  const closeCluster = () => {
    if (started) cli("pg_ctl",["-D",data,"-m","immediate","-w","stop"]);
    rmSync(root,{recursive:true,force:true});
    rmSync(socket,{recursive:true,force:true});
  };
  async function connect(user="neondb_owner",database="neondb") {
    const client = new Client({...options,user,database});
    await client.connect();
    return client;
  }
  try {
    cli("initdb",["-D",data,"--no-locale","--encoding=UTF8","--username=skyway_fixture",
      "--auth-local=trust","--auth-host=reject"]);
    const config = `-k ${socket} -p ${options.port} -c listen_addresses='' -c shared_buffers=12MB`;
    cli("pg_ctl",["-D",data,"-l",logfile,"-o",config,"-w","start"]);
    started=true;
    const admin=await connect(options.user,options.database);
    try{
      await admin.query('create role neondb_owner login');
      await admin.query('create database neondb owner neondb_owner');
    }finally{await admin.end()}
    const rootClient=await connect(options.user);
    try{
      await rootClient.query("create role skyway_server_runtime login;create role skyway_server_api;grant skyway_server_api to skyway_server_runtime;create role anon;create role anonymous;create role authenticated;alter schema public owner to neondb_owner;");
    }finally{await rootClient.end()}
    const client=await connect();
    return {query:(s,a)=>client.query(s,a),exec:(s)=>client.query(s),connect,
      close:async()=>{try{await client.end();}finally{closeCluster();}}};
  } catch (error) {
    let serverLog="";
    try { serverLog=readFileSync(logfile,"utf8"); } catch {}
    closeCluster();
    throw new Error("Fresh socket-only PostgreSQL fixture failed to start: "+(error.stderr||error.message)+" "+serverLog);
  }
}
