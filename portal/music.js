// Keep remote playback inside its own first-party player frame. Pixel Pulse
// accepts only player state from that exact window and never loads external JS.
class EmbeddedMusic {
  constructor(mount, options) {
    const origin="https://www.youtube-nocookie.com";
    const {events}=options;
    const frame=document.createElement("iframe");
    frame.title="Skyway music challenge";
    frame.referrerPolicy="strict-origin-when-cross-origin";
    frame.width="100%";frame.height="220";
    frame.allow="autoplay; encrypted-media";
    const send=obj=>frame.contentWindow?.postMessage(JSON.stringify(obj),origin);
    const command=(func,args=[])=>send({event:"command",func,args});
    let time=-1,state=-1,loaded=false,timer,fallback,dead=false,volume=45;
    const listen=()=>{if(!dead)send({event:"listening",id:1})};
    const fail=()=>{if(!dead&&!loaded)events.onError()};
    const show=event=>{
      if(dead||event.origin!==origin||event.source!==frame.contentWindow||typeof event.data!=="string")return;
      let message;
      try{message=JSON.parse(event.data)}catch{return}
      if(!message||typeof message!=="object")return;
      if(message.event==="onError"){events.onError();return}
      if(message.event==="onAutoplayBlocked"){events.onAutoplayBlocked();return}
      if(!["onReady","initialDelivery","infoDelivery","onStateChange"].includes(message.event))return;
      if(!loaded){
        loaded=true;clearInterval(timer);clearTimeout(fallback);
        for(const name of ["onError","onStateChange","onAutoplayBlocked"])command("addEventListener",[name]);
        command("setVolume",[volume]);
      }
      const info=message.info;
      const next=message.event==="onStateChange"?info:info?.playerState;
      if(Number.isFinite(info?.currentTime))time=info.currentTime;
      if(Number.isFinite(next)&&next!==state){state=next;events.onStateChange({data:state,target:this})}
    };
    window.addEventListener("message",show);
    frame.addEventListener("load",listen);
    this.getCurrentTime=()=>time;
    this.getPlayerState=()=>state;
    this.playVideo=()=>command("playVideo");
    this.pauseVideo=()=>command("pauseVideo");
    this.setVolume=value=>{volume=value;command("setVolume",[volume])};
    this.cueVideoById=clip=>{
      if(!/^[A-Za-z0-9_-]{11}$/.test(clip.videoId)){events.onError();return}
      if(loaded){command("cueVideoById",[clip]);return}
      const url=new URL("/embed/"+clip.videoId,origin);
      url.search=new URLSearchParams({...options.playerVars,start:Math.floor(clip.startSeconds),end:Math.ceil(clip.endSeconds),enablejsapi:"1"});
      frame.src=url.href;
      mount.replaceChildren(frame);
      timer=setInterval(listen,450);
      fallback=setTimeout(()=>{clearInterval(timer);fail()},17500);
    };
    this.destroy=()=>{
      dead=true;clearInterval(timer);clearTimeout(fallback);
      window.removeEventListener("message",show);
      frame.removeEventListener("load",listen);frame.remove()
    };
    events.onReady({target:this});
  }
}
export function youtube(){return Promise.resolve({Player:EmbeddedMusic})}
