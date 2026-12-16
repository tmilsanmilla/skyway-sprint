// Skyway's full game uses the existing Pixel session. No OAuth token, player
// password, Neon credential or reusable authorization is stored in this UI.
import {createSoloRunBuffer} from "../app/solo-run-buffer.ts";
import {notifyVersusMutation} from "../app/versus-mutation.ts";
const endpoint="/preview/skyway-sprint/api/";
export const signIn="/?account=1&game=skyway-sprint";
export const connect="/connect/skyway-sprint";
const named=/^[a-z0-9_ ]{3,25}$/;
const id=/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/;
const error=(message,status=503)=>({data:null,error:{message,code:String(status)},status});
const changed=()=>error("Your sign-in changed. Reopen Skyway Sprint.",401);
const blocked=()=>error("Skyway could not reach your save. Check your connection.",503);
const bootReads=new Set(["player_profiles","player_stats","player_loadouts","player_unlocks","extraction_catalog",
 "is_admin","get_admin_role","get_player_progression","get_my_pixel_identity","get_player_account_preferences","get_mastery_profile"]);
const post=async(path,data,{timeout=10500,signal}={})=>{
 const clock=AbortSignal.timeout(timeout);
 const result=await fetch(endpoint+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),
   cache:"no-store",credentials:"same-origin",redirect:"error",signal:signal?AbortSignal.any([clock,signal]):clock});
 if(!/^application\/json\b/i.test(result.headers.get("content-type")||""))throw Error("Game service unavailable.");
 return {status:result.status,body:await result.json()};
};
let pendingLink=false;
let initial=null, active=null, left=false, liveSession=null, barrier=0, refreshFlight=null, leaving;
let alert=()=>{};
export function onAccessChange(callback){alert=callback}
const session=async()=>{
 const {status,body}=await post("session",{});
 if(status===401&&body.state==="signin")return {state:"signin"};
 if(status===409&&body.state==="connect")return {state:"connect"};
 if(status===403&&body.state==="denied")return {state:"denied"};
 if(status!==200||body.state!=="ready"||!id.test(body.player?.id)||!named.test(body.player?.name)||
    !/^[a-f0-9]{64}$/.test(body.binding))return {state:"unavailable"};
 return {state:"ready",player:body.player,binding:body.binding};
};
export async function openPlayer(){
 const turn=++barrier;
 const got=await session().catch(()=>({state:"unavailable"}));
 if(turn!==barrier)return "changed";
 pendingLink=got.state==="connect";
 initial=got.state==="ready"?got:null;
 liveSession=initial?Object.freeze({user:{id:got.player.id,email:got.player.name,app_metadata:{provider:"pixel-pulse"}}}):null;
 left=false;
 return got.state;
}
function invalidate(reason){
 if(left)return;
 try{soloRuns.capture()}catch{}
 active=initial=liveSession=null;left=true;++barrier;
 alert(reason);
}
export async function recheck(){
 if(left||!initial)return;
 if(refreshFlight)return refreshFlight;
 const bound=initial;
 const current=barrier;
 refreshFlight=(async()=>{
   const check=await session().catch(()=>({state:"unavailable"}));
   if(current!==barrier||initial!==bound||left)return;
   if(check.state!=="ready"||check.binding!==bound.binding||check.player?.id!==bound.player.id){
     invalidate(check.state==="ready"?"changed":check.state);
   }
 })().finally(()=>refreshFlight=null);
 return refreshFlight;
}
let view=null, invalidateGame=null;
const soloRuns=createSoloRunBuffer({rpc:(name,args,options)=>rpc(name,args,options),owner:()=>active?.player.id??null,view:()=>view?.()??null,
 storage:()=>typeof window!=="undefined"?window.localStorage:null});
export const retryPendingSoloRuns=()=>soloRuns.retryPending();
export const captureSoloRun=()=>soloRuns.capture();
export const setSoloRunView=read=>{view=read};
export const setRealtimeMutationListener=callback=>{invalidateGame=callback};

async function send(s,calls,{depart=false,timeout=9500}={}){
 if(!s||(!depart&&s!==active))return changed();
 let response;
 try{response=await post("game",{player:s.player.id,binding:s.binding,calls},{timeout})}catch{return blocked()}
 if(!depart&&s!==active)return changed();
 const {status,body}=response;
 if(status===200&&body.state==="ok"&&Array.isArray(body.answers)&&body.answers.length===calls.length)
   return {data:body.answers,error:null,status};
 if(status===401||status===403||body.state==="changed"){
    if(!depart)invalidate(body.state);
    return changed();
 }
 if(status===409)return error("The game state changed. Check your progress before trying again.",status);
 if(status===413)return error("This pending save is too large. Keep the backup on this device.",413);
 if(status===429)return error("Please wait a moment before trying again.",429);
 if(status===400)return error("This action is unavailable on Pixel Pulse.",400);
 return blocked();
}
// Combine only the game’s normal, independent inventory reads within
// a single browser turn. Mutations always use their own request.
let batch;
const call=(name,args={})=>{
 const s=active;
 if(!s||s!==initial)return Promise.resolve(changed());
 const op={name,args};
 if(!bootReads.has(name))return send(s,[op],{timeout:(name.startsWith('get_1v1_')||name==='get_photon_race_state')?6000:9000})
    .then(response=>response.error?response:{...response,data:response.data[0]});
 if(!batch||batch.session!==s||batch.items.length>=12){
    const pending=batch={session:s,items:[]};
    setTimeout(async()=>{
      if(pending===batch)batch=null;
      const group=await send(s,pending.items.map(x=>x.op));
      for(const [index,item] of pending.items.entries())
        item.resolve(group.error?group:{...group,data:group.data[index]});
    },0);
 }
 return new Promise(resolve=>batch.items.push({op,resolve}));
};
function rpc(name,args={}){
 if(name==="register_player_device")return call(name,{});
 return call(name,args);
}
const table=name=>{
 let key,value;
 const owner=active;
 const builder={
   select(){return builder},
   eq(k,v){key=k;value=v;return builder},
   maybeSingle(){return Promise.resolve(builder)},
   then(resolve,reject){
    const allowed=name==="extraction_catalog"?key==="active"&&value===true:
      ["player_profiles","player_stats","player_unlocks","player_loadouts"].includes(name)&&key==="user_id"&&value===owner?.player.id;
    return (owner&&owner===active&&allowed?call(name):Promise.resolve(changed())).then(resolve,reject);
   }
 };
 return builder;
};
export const setDataSession=(session,expectedId)=>{
 if(!session){active=null;return true}
 if(left||session!==liveSession||!initial||expectedId!==initial.player.id||session.user.id!==expectedId)return false;
 active=initial;return true;
};
export const verifyCurrentNeonSession=async()=>active&&!left&&active===initial?null:{message:"Verify your Pixel Pulse account."};
export const ensureNeonCompatibleSession=async session=>{
 if(session!==null&&(!initial||session!==liveSession||left))throw Error("Sign-in changed.");
 return session;
};
export const checkGuestDeviceAccess=async()=>{
 try{
  let {status,body}=await post('guest',{});
  if(status===200&&body.state==="confirm")({status,body}=await post('guest',{}));
  if(status===200&&["allowed","blocked"].includes(body.state))
    return {data:{device_banned:body.state==="blocked",active_bans:[]},error:null};
 }catch{}
 return blocked();
};
export const revokeDataSessionForSignOut=({expectedUserId,notifyVersus,timeoutMs=2500})=>{
 try{soloRuns.capture()}catch{}
 const snapshot=active;
 active=initial=liveSession=null;left=true;barrier++;
 leaving=!notifyVersus||!snapshot||snapshot.player.id!==expectedUserId?Promise.resolve(false):
   send(snapshot,[{name:"leave_1v1",args:{}}],{depart:true,timeout:timeoutMs}).then(r=>!r.error).catch(()=>false);
 return leaving;
};
async function signOut(){
 try{
   await leaving;
   const res=await fetch("/api/app",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",
     redirect:"error",body:JSON.stringify({action:"signout"}),cache:"no-store",signal:AbortSignal.timeout(9000)});
   const b=await res.json();
   if(!res.ok||b.error)throw Error();
   if(typeof BroadcastChannel==="function"){
     const channel=new BroadcastChannel("pixel-pulse-account");channel.postMessage("changed");channel.close();
   }
   window.location.assign("https://pixel-pulse-websites.vercel.app/");
 }catch{alert("logout")}
}
export const isPixelPulseAvailable=true,isPixelPulseReturnAvailable=true,isNeonDataEnabled=true;
export const needsLink=()=>pendingLink;
export const continueWithPixelPulse=async()=>window.location.assign(pendingLink?connect:signIn);
export const supabase={
 from:table,
 auth:{getSession:async()=>({data:{session:liveSession}}),signOut,
  onAuthStateChange(cb){
   let closed=false;
   queueMicrotask(()=>{if(!closed)cb("INITIAL_SESSION",liveSession)});
   return {data:{subscription:{unsubscribe:()=>{closed=true}}}};
  }
 },
 rpc:(name,args,opts)=>notifyVersusMutation(soloRuns.rpc(name,args,opts),name,args,invalidateGame),
 removeChannel(){return Promise.resolve("ok")}
};
