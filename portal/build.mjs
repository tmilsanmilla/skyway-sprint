// Produce a first-party browser build from the reviewed native game source.
// No Next server files, login SDK or production settings enter this bundle.
import fs from "node:fs/promises";
import {createHash} from "node:crypto";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {build,transform} from "esbuild";
const root=fileURLToPath(new URL("../",import.meta.url));
const out=path.resolve(process.argv[2]||path.join(root,".next","portal"));
const read=f=>fs.readFile(path.join(root,f),"utf8");
const hash=s=>createHash("sha256").update(s).digest("hex");
const source=await read("app/page.tsx");
if(hash(source)!=="114750264660bad38d9e932e7f8123b207dd6fe258a2fd0a57b6afebb0a03549")
  throw Error("Recheck the Skyway launcher changes against this source.");
const lines=source.split("\n");
const place=(start,end,code="")=>{lines.fill("",start-1,end);lines[start-1]=code};
place(12,12,'import {needsLink} from "./skyway-client";');
place(30,30,'import {OverhaulChallengePanel} from "./overhaul-challenge-panel";');
place(89,89,'const realtimeMode="cloudflare";');
for(const n of [95,97,102])place(n,n);
place(986,997,'const getOrCreateDeviceToken=()=>"portal";');
place(2111,2138);
// Snapshot refresh tracks the same player and match and serializes queries.
// This page has no native room credential. Use the original database path.
place(7095,7343,`      if(actorId)setRealtimeMutationListener((name,args)=>{
  if(args?.p_match_id===matchId && userIdRef.current===actorId &&
    versusMatchRef.current===matchId && name!=="update_1v1_position")snapshotRefresh.request();
});
}`);
place(7976,7976,'    const timer = window.setInterval(() => {if(!document.hidden) void sync()}, 850);');
place(12113,12140);
place(12330,12412);
place(12558,12670);
place(13995,14041,'<a className="portal-action" href="/report?site=skyway-sprint">Contact Pixel Pulse about access</a>');
place(17086,17172,'<div className="settings-report"><a className="settings-action" href="/report?site=skyway-sprint">Report a problem</a></div>');
for(const n of [13954,14053,17177])lines[n-1]=lines[n-1].replace("SIGN OUT","SIGN OUT OF PIXEL PULSE");
place(14068,14272,`  if(!userEmail && authPanelOpen)
  return <main className="auth-shell"><section className="auth-card">
  <div className="auth-logo">S</div><p>FIVE LANES. NO BRAKES.</p>
  <h1>Skyway Sprint</h1>
  <button type="button" className="portal-action" onClick={continueWithPixelPulse}>
    {needsLink()?"Connect your Skyway player":"Sign in with Pixel Pulse"}
  </button>
  <button type="button" className="guest-button" onClick={playGuest}>{guest?"BACK TO LOBBY":"PLAY AS GUEST"}</button>
  <small className="guest-note">Guest gems disappear after every run.</small>
  {authMessage&&<p role={authMessage.startsWith("Checking")?"status":"alert"}>{authMessage}</p>}
  </section></main>;`);
place(16959,17016,`<div className="pixel-linked-settings"><b>PIXEL PULSE · {username}</b>
  <a className="settings-action pixel-link-note" href="/?account=1">Manage Pixel Pulse account</a>
  </div>`);
place(17019,17085);
const game=lines.join("\n");
const music=await read("app/overhaul-song-player.tsx");
if(!music.includes("let api:")||!music.includes("/** The visible"))throw Error("Check the music adapter");
const embedded=music.slice(0,music.indexOf("let api:"))+await read("portal/music.js")+music.slice(music.indexOf("/** The visible"));
const compiled=await build({
  absWorkingDir:root,entryPoints:["portal/entry.jsx"],outdir:out,bundle:true,minify:true,write:false,
  format:"iife",jsx:"automatic",platform:"browser",target:"es2022",metafile:true,
  define:{"process.env.NODE_ENV":'"production"',"process.env.NEXT_PUBLIC_MIGRATION_MAINTENANCE":"undefined"},
  plugins:[{name:"skyway-portal",setup(b){
    b.onResolve({filter:/\/skyway-client$/},()=>({path:path.join(root,"portal/player.js")}));
    b.onLoad({filter:/\/app\/page\.tsx$/},()=>({contents:game,loader:"tsx"}));
    b.onLoad({filter:/\/app\/overhaul-song-player\.tsx$/},()=>({contents:embedded,loader:"tsx"}));
    b.onLoad({filter:/\/app\/audio-engine\.ts$/},async()=>({contents:(await read("app/audio-engine.ts")).replaceAll("/audio/kenney/","/games/skyway-sprint/audio/kenney/"),loader:"ts"}));
  }}]
});
const js=compiled.outputFiles.find(f=>f.path.endsWith(".js")).text;
if(Object.keys(compiled.metafile.inputs).some(f=>/live-auth|skyway-client|cloudflare-realtime|server-only|node_modules\/(?:next|@neondatabase|@supabase)\//.test(f))||
  /skyway-sprint\.vercel|\/api\/auth|iframe_api|supabase\.co|\/connect\/pixel-pulse|https?:\/\/[^ "'`]*workers\.dev|\.neon\.tech/.test(js))throw Error("Game has a standalone dependency");
const cssInput=await Promise.all(["node_modules/tailwindcss/preflight.css","app/globals.css","app/photon-refresh.css","app/map-refresh.css","app/track-field.css"].map(read));
cssInput.push(compiled.outputFiles.find(f=>f.path.endsWith('.css')).text);
const css=(await transform(cssInput.join("\n").replace('@import "tailwindcss";','').replace(/\b100([sd]?vh)\b/g,"calc(100$1 - 48px)")+"\n"+await read("portal/skyway.css"),{loader:"css",minify:true,target:"es2022"})).code;
await fs.mkdir(out,{recursive:true});
await fs.cp(path.join(root,"public/audio"),path.join(out,"audio"),{recursive:true});
for(const [name,content] of Object.entries({"skyway.js":js,"skyway.css":css,"launch.html":await read("portal/launch.html")})){
  await fs.writeFile(path.join(out,name),content);
  console.log(name,Buffer.byteLength(content),hash(content));
}
