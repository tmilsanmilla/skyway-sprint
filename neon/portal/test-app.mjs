import {readFileSync} from 'node:fs';
import {randomUUID,randomBytes} from 'node:crypto';
import {localPostgres} from './fixture.mjs';
// Use the exact parameterized query emitted by the game service.
const source=readFileSync(new URL('../../lib/portal/hosted-skyway.ts',import.meta.url),'utf8');
export const portalSQL=source.split('const portalSQL = `')[1].split('`;')[0];
export const contextSQL=source.split('const contextSQL = `')[1].split('`;')[0];
export const native=async()=>{
  const cluster=await localPostgres(process.env.SKYWAY_TEST_PG_BIN);
  let client;
  try{
    for(const file of ['fixture.sql','../skyway-portal.sql','../skyway-portal-context.sql','../skyway-portal-readiness.sql','../skyway-portal-init.sql']){
      const body=readFileSync(new URL(file,import.meta.url),'utf8');
      try{await cluster.exec(body)}catch(error){
        if(error.position)console.error(file,body.slice(Math.max(0,error.position-74),Number(error.position)+115));
        throw error;
      }
    }
    client=await cluster.connect('skyway_server_runtime');
    const query=async(sql,args=[])=>(await cluster.query(sql,args)).rows;
    const value=async(sql,args=[])=>Object.values((await query(sql,args))[0])[0];
    const transact=async(args,setup=contextSQL,connection=client)=>{
      await connection.query('begin');
      try{
        const scope=await connection.query(setup,args);
        if(scope.rows[0]?.initialized!==true)throw Error('context not scoped');
        const rows=await connection.query(portalSQL,args);
        await connection.query('commit');
        return rows;
      } catch(error) {await connection.query('rollback');throw error}
    };
    const invoke=async(payload,proof)=> (await transact([payload,proof])).rows[0].result;
    const player=async(link=true)=>{
      const sub=randomUUID(),name="rider"+sub.slice(0,7),address=name+"@example.invalid",device=randomBytes(32).toString('hex');
      const id=await value('insert into neon_auth."user"(name,email,"emailVerified") values($1,$2,true) returning id',[name,address]);
      await query('insert into neon_auth.account("userId","providerId",password) values($1,\'credential\',\'fixture\')',[id]);
      await query('insert into public.player_profiles(user_id,username) values($1,$2)',[id,name]);
      await query('insert into public.player_stats values($1,135,685,100)',[id]);
      await query("insert into public.player_unlocks values($1,'racer','character','epic')",[id]);
      if(link)await query("insert into app_private.pixel_links values('https://pixel-pulse-websites.vercel.app/api/sso',$1,$2,$3,$4,true,3,6)",[sub,id,name,address]);
      return {sub,name,id,address,device};
    };
    return {query,value,player,invoke,transact,cluster,client,close:async()=>{try{await client.end()}finally{await cluster.close()}}};
  }catch(error){await client?.end();await cluster.close();throw error}
};
export function proof(player,operation,options={}){
  const sec=Math.floor(Date.now()/1000);
  return {subject:player?.sub,installation:player?.device,operation,epoch:6,issued:sec,until:(sec+5)*1000,nonce:randomUUID(),...options};
}
