// A single 90-second performance. Always land on the recorded cadence.
// The two-minute option reprises twelve bars, from one F downbeat to the next.
export function writingPlan(duration,remainingMs) {
 const left=Math.max(0,Math.min(duration,remainingMs/1000));
 if(!left)return [];
 if(duration===120 && left>85)return [
  {offset:120-left,length:left-85},{offset:5,length:85}
 ];
 return [{offset:90-left,length:left}];
}

export function createWritingMusic({load,notify,now=Date.now}) {
 let pending=null,buffer=null,live=null,request=null,failed=false;
 function prepare(ctx) {
  if(!ctx||pending||buffer)return;
  pending=load().then(bytes=>ctx.decodeAudioData(bytes)).then(track=>{
   buffer=track;
   update();
  }).catch(()=>{
   pending=null;
   if(request&&!failed){notify();failed=true;}
  });
 }
 function stop() {
  if(!live)return;
  const {gain,ctx,nodes}=live;
  live=null;
  const t=ctx.currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setTargetAtTime(0,t,.008);
  for(const node of nodes)node.stop(t+.038);
 }
 function update() {
  if(!request)return;
  const {ctx,deadline,duration,volume}=request;
  const remaining=deadline-now();
  if(remaining<=0){stop();request=null;return;}
  if(!ctx){if(!failed){notify();failed=true;}return;}
  if(!buffer){prepare(ctx);return;}
  if(ctx.state!=='running')return;
  const t=ctx.currentTime;
  if(live&&live.deadline===deadline&&Math.abs(live.end-t-remaining/1000)<.12){
   live.gain.gain.setTargetAtTime(volume,t,.025);
   return;
  }
  stop();
  const gain=ctx.createGain(),nodes=[];
  gain.gain.value=volume;
  gain.connect(ctx.destination);
  const rate=buffer.duration/90;
  const end=t+remaining/1000;
  let when=t;
  const plan=writingPlan(duration,remaining);
  for(const [index,{offset,length}] of plan.entries()){
   const src=ctx.createBufferSource(),gate=ctx.createGain();
   src.buffer=buffer;
   src.playbackRate.value=rate;
   src.connect(gate);
   gate.connect(gain);
   const until=when+length,edge=Math.min(.022,length/3);
   gate.gain.setValueAtTime(0,when);
   gate.gain.linearRampToValueAtTime(1,when+edge);
   gate.gain.setValueAtTime(1,until-edge);
   gate.gain.linearRampToValueAtTime(0,until);
   src.onended=()=>{
    src.disconnect();gate.disconnect();
    if(index===plan.length-1){
     gain.disconnect();
     if(live?.nodes===nodes)live=null;
    }
   };
   src.start(when,offset*rate);
   src.stop(until);
   nodes.push(src);
   when=until;
  }
  live={nodes,deadline,end,gain,ctx};
 }
 return {
  prepare,
  sync(ctx,fast,volume){
   if(!fast||fast.status!=='running'||!volume){
    request=null;stop();return;
   }
   request={ctx,deadline:fast.endAt,duration:fast.duration,volume};
   update();
  },
  cancel(){request=null;stop();},
  resync(){if(request&&request.ctx?.state!=='running')stop();else update();}
 };
}
