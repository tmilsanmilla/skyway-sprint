// Rebuild the fixed SQL switch from the reviewed game call signatures.
// No function name, expression, or SQL type comes from a web request.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
const dir=new URL("./",import.meta.url);
const read=name=>readFileSync(new URL(name,dir),"utf8");
const registry=JSON.parse(read("commands.json"));
const names=new Set();
const ident=/^[a-z][a-z_0-9]*$/;
const types=new Set(["text","text[]","uuid","uuid[]","integer","bigint","boolean","numeric","jsonb","double precision"]);
const fallback=/^(?:NULL::[a-z]+(?:\[\])?|false|[0-9]+|'[ a-z{}]*'::(?:text|jsonb))$/;
const asKeys=keys=>"array["+keys.map(k=>"'"+k+"'").join(",")+"]::text[]";
function branch({name,keys,types:args,defaults,many,result,sig}){
  assert.ok(ident.test(name)&&keys.every(k=>ident.test(k))&&args.every(a=>types.has(a)));
  assert.ok(defaults.every(x=>fallback.test(x))&&/^[0-9a-f]{32}$/.test(sig));
  assert.equal(keys.length,args.length);
  const signature=name+"("+args.join(",")+")";
  assert.ok(!names.has(signature));names.add(signature);
  const required=keys.length-defaults.length;
  const optional=(i,key)=>i<required?"a."+key:"case when args?'"+key+"' then a."+key+" else "+defaults[i-required]+" end";
  const f="public."+name+"("+keys.map((k,i)=>optional(i,k)).join(",")+")";
  const unpack=keys.length?"jsonb_to_record(args) as a("+keys.map((k,i)=>k+" "+args[i]).join(",")+")":"";
  const operation=many?
    "select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into answer from "+(unpack?unpack+", lateral ":"")+f+" as x;":
    result==="void"?"perform "+f+(unpack?" from "+unpack:"")+"; answer:='null'::jsonb;":
    "select to_jsonb("+f+") into answer"+(unpack?" from "+unpack:"")+";";
  return "    when op='"+name+"' and "+(keys.length?"args-"+asKeys(keys)+"='{}'::jsonb":"args='{}'::jsonb")+
   (required?" and args ?& "+asKeys(keys.slice(0,required)):"")+" then\n"+
   "      if not has_function_privilege('authenticated','public."+signature+"'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;\n"+
   "      "+operation;
}
const calls=registry.map(branch).join("\n");
const signatureChecks=registry.map(({name,types:args,sig})=>"    ('public."+name+"("+args.join(",")+")','"+sig+"')").join(",\n");
const header=read("authorize.sql.in").replace("-- SIGNATURES",signatureChecks);
const body=read("dispatch.sql.in").replace("-- ALLOWED_COMMANDS",calls);
const sql=header+"\n"+body+"\n"+read("session.sql.in");
const path=new URL("../skyway-portal.sql",dir);
if(process.argv.includes("--check"))assert.equal(readFileSync(path,"utf8"),sql);
else writeFileSync(path,sql);
console.log(names.size+" registered gameplay signatures");
