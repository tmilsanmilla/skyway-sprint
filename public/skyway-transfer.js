"use strict";
// The browser copy is a recovery queue, never proof of an identity or a score.
// The existing authoritative game engine verifies every run and ownership.
const format="pixel-skyway-recovery-v1";
const audioKey="skyway.audio.v1",prefix="skyway-solo-results-v1:";
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const bytes=v=>new TextEncoder().encode(JSON.stringify(v)).length;
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const assert=(ok,message="This Skyway copy could not be read. Keep the original file.")=>{if(!ok)throw Error(message)};
const validateKeys=(v,keys)=>assert(plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)));
const label=async id=>{
  assert(uuid.test(id));
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("skyway-portable-label-v1/"+id));
  return Array.from(new Uint8Array(digest,0,16),n=>n.toString(16).padStart(2,"0")).join("").match(/.{4}/g).join("-");
};
function checkAudio(p){
 if(!p)return null;
 assert(plain(p)&&["energetic","jazz","calm"].includes(p.soundtrack)&&[p.musicVolume,p.sfxVolume].every(n=>Number.isFinite(n)&&n>=0&&n<=1));
 return {soundtrack:p.soundtrack,musicVolume:p.musicVolume,sfxVolume:p.sfxVolume};
}
const packetFields=["version","mode","character","elapsed","score","wave","checkpoints","actions","events","trial","finishTrial"];
function checkRun(row){
 validateKeys(row,["runId","packet"]);
 const p=row.packet;
 validateKeys(p,packetFields);
 assert(typeof row.runId==="string"&&uuid.test(row.runId)&&p.version===1&&typeof p.mode==="string"&&typeof p.character==="string"&&
  typeof p.finishTrial==="boolean"&&(p.trial===null||typeof p.trial==="string")&&[p.elapsed,p.score,p.wave].every(n=>Number.isFinite(n)&&n>=0)&&
  [p.checkpoints,p.actions,p.events].every(Array.isArray));
 assert(bytes(row)<550000,"A run is too large to restore here. Keep its original browser copy.");
 const inspect=(o,depth=0)=>{
  assert(depth<22);
  if(!o||typeof o!=="object")return;
  for(const [k,v] of Object.entries(o)){
   assert(!/^(?:__proto__|constructor|prototype)$|passw|token|cookie|bearer|secret|private_key/i.test(k));
   inspect(v,depth+1);
  }
 };
 inspect(p);
 return row;
}
function validate(bundle){
 validateKeys(bundle,["format","player","runs","start","audio"]);
 assert(bundle.format===format&&typeof bundle.player==="string"&&uuid.test(bundle.player)&&Array.isArray(bundle.runs)&&bundle.runs.length<=200&&
   (bundle.start===null||typeof bundle.start==="string"&&uuid.test(bundle.start)));
 const runs=bundle.runs.map(checkRun);
 assert(new Set(runs.map(r=>r.runId)).size===runs.length);
 const audio=checkAudio(bundle.audio);
 assert(audio||runs.length||bundle.start,"There is nothing to transfer for this player on this device.");
 assert(bytes(bundle)<=6*1024*1024);
 return {...bundle,audio};
}
// Local-only export. A player label filters the same device's game records.
// No HTTP call, automatic account lookup, sign-in credential or game mutation.
async function prepare(storage,wanted,includeAudio){
  assert(/^[a-f0-9]{4}(?:-[a-f0-9]{4}){7}$/.test(wanted),"Paste the player label from Pixel Pulse.");
  const owners=new Set();
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(key?.startsWith(prefix)){
      const u=key.slice(prefix.length).replace(/:start$/,"");
      if(uuid.test(u)&&await label(u)===wanted)owners.add(u);
    }
  }
  assert(owners.size===1,"No pending run for this player was found in this browser. Already synced scores and settings are on Pixel Pulse.");
  const [player]=owners;
  const key=prefix+player;
  const drafts=JSON.parse(storage.getItem(key)||"[]");
  assert(Array.isArray(drafts));
  const runs=drafts.map(row=>{
    assert(row&&row.owner===player&&row.ending===true&&!row.result);
    return {runId:row.runId,packet:row.packet};
  });
  return validate({format,player,runs,start:storage.getItem(key+":start"),
    audio:includeAudio?checkAudio(JSON.parse(storage.getItem(audioKey)||"null")):null});
}
const result=document.getElementById("message");
document.getElementById("export").addEventListener("click",async()=>{
  try{
    const copy=await prepare(localStorage,document.getElementById("label").value.trim().toLowerCase(),document.getElementById("audio").checked);
    const url=URL.createObjectURL(new Blob([JSON.stringify(copy)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="skyway-recovery.json";
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    result.textContent="Download requested. Open the file on the Pixel Pulse transfer page. The original copy is still in this browser.";
  }catch(e){result.textContent=e instanceof SyntaxError||e?.name==="SecurityError"?"Browser storage could not be read. Keep the original copy.":e.message}
});
