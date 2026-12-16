import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import { openPlayer, recheck, onAccessChange, signIn, connect, captureSoloRun } from "./player.js";
import Skyway from "../app/page.tsx";

const screens = {
  checking: ["Opening Skyway Sprint", "Checking your Pixel Pulse sign-in…"],
  connect: ["Bring your runner with you", "Connect your existing Skyway player once to keep your scores and locker. New players can start with Pixel Pulse."],
  denied: ["Player access restricted", "This player or device cannot enter Skyway Sprint right now."],
  logout: ["Check your sign-out", "The sign-out request did not finish. Open your Pixel Pulse account and try again."],
  changed: ["Your sign-in changed", "Reopen the game to load the current player's data."],
  signin: ["Sign in again", "Sign in with Pixel Pulse to continue your saved game."],
  unavailable: ["Couldn’t load your runner", "Check your connection and try again. Your existing progress stays on your account."]
};
function Launcher(){
  const [mode,setMode]=useState("checking");
  const [guest,setGuest]=useState(false);
  useEffect(()=>{
    let live=true;
    const update=next=>{if(live){setGuest(false);setMode(next in screens?next:"changed")}};
    onAccessChange(update);
    openPlayer().then(state=>{
      if(!live)return;
      if(state==="signin")setGuest(true);
      setMode(state);
    });
    const check=()=>{if(!document.hidden)void recheck()};
    const restore=e=>{if(e.persisted)window.location.reload();else check()};
    const save=()=>{try{captureSoloRun()}catch{}};
    window.addEventListener("focus",check);
    window.addEventListener("pageshow",restore);
    window.addEventListener("pagehide",save);
    document.addEventListener("visibilitychange",check);
    const interval=setInterval(check,60000);
    const channel=typeof BroadcastChannel==="function"?new BroadcastChannel("pixel-pulse-account"):null;
    if(channel)channel.onmessage=()=>{void recheck()};
    return ()=>{
      live=false;
      clearInterval(interval);
      channel?.close();
      window.removeEventListener("focus",check);
      window.removeEventListener("pageshow",restore);
      window.removeEventListener("pagehide",save);
      document.removeEventListener("visibilitychange",check);
    };
  },[]);
  if(mode==="ready" || guest) return <Skyway/>;
  const [title,body]=screens[mode]||screens.unavailable;
  return <main className="portal-gate">
    <section aria-live="polite"><div className="portal-label">SKYWAY SPRINT</div>
    <h1>{title}</h1><p role={["denied","unavailable","logout"].includes(mode)?"alert":"status"}>{body}</p>
    {mode==="connect" ? <>
      <a className="portal-action" href={connect+"?step=link"}>Connect my existing player</a>
      <a className="portal-alt" href={connect+"?step=create"}>Start a new player</a>
      <button type="button" className="portal-alt" onClick={()=>setGuest(true)}>Play as guest</button>
    </> : mode==="checking"?<span className="portal-progress" aria-hidden="true"/>:<>
      {mode==="signin"?<a className="portal-action" href={signIn}>Sign in with Pixel Pulse</a>:
        mode!=="denied"&&mode!=="logout"?<button className="portal-action" onClick={()=>location.reload()}>Reopen game</button>:null}
      {mode==="denied"&&<a className="portal-alt" href="/report?site=skyway-sprint">Contact Pixel Pulse about access</a>}
      <a className="portal-alt" href="https://pixel-pulse-websites.vercel.app/?account=1">Manage Pixel Pulse account</a>
    </>}
    </section>
  </main>;
}
createRoot(document.getElementById("skyway")).render(<Launcher/>);
