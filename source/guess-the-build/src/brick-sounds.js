import {samples,sampleRate} from './brick-audio.js'
import {finishBell} from './finish-audio.js'
import {brickPour} from './start-audio.js'

// The first primitive is the body. Don't count the studs or face printing
// as separate pieces. Plates get some extra weight from their footprint.
export function sizeOf(part){
 const {type,args:[a,b,c]}=part.geo[0]
 let weight
 if(type==='box')weight=a*c*Math.max(.62,b)
 else if(type==='cyl')weight=Math.PI*a*a*b
 else if(type==='star')weight=2*a*a*b
 else if(type==='ball')weight=4.19*a*a*a*b
 else weight=.25
 return weight<1.6?0:weight<6.25?1:2
}
function unpack(ctx,text){
 const data=atob(text),count=data.length/2
 const buf=ctx.createBuffer(1,count,sampleRate)
 const wave=buf.getChannelData(0)
 for(let i=0;i<count;i++){
  const n=data.charCodeAt(2*i)|(data.charCodeAt(2*i+1)<<8)
  wave[i]=(n>=32768?n-65536:n)/32768
 }
 return buf
}
export function createBricks(ctx,output,prefs,random=Math.random){
 // Eager PCM decoding on the first gesture also works from an offline file.
 const bank=samples.map(sample=>unpack(ctx,sample))
 const bell=unpack(ctx,finishBell)
 const pour=unpack(ctx,brickPour)
 let cue=null
 const flourishes=new Set()
 function playCue(buffer,delay,volume){
  if(!prefs.sound||!volume||cue?.src.buffer===buffer)return
  stopCue()
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=buffer
  gain.gain.value=volume
  src.connect(gain).connect(output)
  cue={src,gain}
  src.onended=()=>{if(cue?.src===src)cue=null}
  src.start(ctx.currentTime+delay)
 }
 // Fade a recording quickly if the teacher starts music or changes builds.
 function stopCue(){
  for(const {src,gain} of flourishes){
   gain.gain.setTargetAtTime(0,ctx.currentTime,.012)
   src.stop(ctx.currentTime+.047)
  }
  flourishes.clear()
  if(!cue)return
  const {src,gain}=cue
  cue=null
  gain.gain.setTargetAtTime(0,ctx.currentTime,.006)
  src.stop(ctx.currentTime+.04)
 }
 const previous=[-1,-1,-1]
 let nextHit=0,previewIndex=0
 function hit(size,level,pan=0,final=false,offset=0){
  if(!prefs.sound||!prefs.brickVolume)return
  let variant=Math.floor(random()*4)
  if(variant===previous[size])variant=(variant+1+Math.floor(random()*3))%4
  previous[size]=variant
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=bank[final?12:4*size+variant]
  src.playbackRate.value=final?1:.962+.078*random()
  gain.gain.value=(prefs.brickVolume/100)*level*(final?1:.90+.10*random())
  src.connect(gain)
  if(pan&&ctx.createStereoPanner){
   const position=ctx.createStereoPanner()
   position.pan.value=pan
   gain.connect(position).connect(output)
  }else gain.connect(output)
  src.start(ctx.currentTime+offset)
 }
 function land(pieces,from,to,rapid,yaw,radius){
  if(!prefs.sound||!prefs.brickVolume||to<=from)return
  const final=to===pieces.length
  const time=ctx.currentTime
  // Many bricks land almost simultaneously in a fast reveal. Let each
  // cluster speak once, reserving the last, more emphatic snap every time.
  if(rapid&&!final&&time<nextHit)return
  const part=pieces[to-1]
  const x=part.at[0]*Math.cos(yaw)+part.at[2]*Math.sin(yaw)
  const pan=Math.max(-.33,Math.min(.33,x/radius*.37))
  const size=sizeOf(part)
  const crowded=rapid&&to-from>1
  hit(size,final?.94:rapid?.55:.81,pan,final)
  if(crowded&&!final&&to-from>=5){
   hit(sizeOf(pieces[from]),.31,-pan*.55,false,.023)
  }
  nextHit=time+(rapid?.028+random()*.021:0)
 }
 return {
  land,stopCue,
  // Choreograph the recorded contacts and jingles on the audio clock.
  celebrate(id,still,speed=1){
   stopCue()
   if(!prefs.sound)return
   if(still){playCue(bell,.05,.77);return}
   const play=(buf,at,volume,rate=1)=>{
    const src=ctx.createBufferSource(),gain=ctx.createGain()
    src.buffer=buf;src.playbackRate.value=rate
    gain.gain.value=volume;src.connect(gain).connect(output)
    const event={src,gain};flourishes.add(event)
    src.onended=()=>flourishes.delete(event)
    src.start(ctx.currentTime+at/speed)
   }
   const click=(t,i,speed=.9,amp=.58)=>play(bank[i],t,amp*prefs.brickVolume/100,speed)
   if(id==='tree'||id==='house'||id==='menorah'){
    const times=id==='tree'?[.2,.8,1.35,1.92,2.58]:id==='house'?[.32,1.02]:[.09,.46,.77,1.08,1.39,1.7,2.01,2.32,2.63]
    times.forEach((t,i)=>click(t,i%4,.9+i*.056,.29))
    play(bell,times.at(-1),.84,id==='house'?.97:1.06)
   }else if(id==='dreidel'){
    for(let i=0;i<23;i++)click(.1+.038*i+.005*i*i,i%4,1.17-i*.021,.14+i*.012)
    click(3.6,12,.71,.87);play(bell,3.75,.52)
   }else if(id==='nutcracker'||id==='deer'){
    const beats=id==='nutcracker'?[.41,1.77,2.06,2.48,2.91,3.35,3.77,4.2]:[.34,.92,1.69,2.14,2.59,3.05,3.48,3.96]
    beats.forEach((t,i)=>{click(t,8+i%4,.69,.7);click(t+.072,i%4,.85,.43)})
    play(bell,id==='deer'?1.37:.09,.63)
   }else if(id==='train'){
    for(let i=0;i<14;i++){const t=.66+i*.272;click(t,6,.74,.43);click(t+.087,3,.91,.31)}
   }else if(id==='sleigh'){
    play(bell,.12,.83);play(bell,1.43,.68,1.09);play(bell,2.78,.78,.94)
    click(4.65,12)
   }else{
    play(bell,.17,.76)
    for(let i=0;i<3;i++){const t=.38+.46*i+(id==='santa'?.41:0);click(t,i,1.14);click(t+1.65,i+4,.83)}
   }
  },
  start(){playCue(pour,0,prefs.brickVolume/100)},
  complete(delay=.065){playCue(bell,delay,1)},
  reset(){nextHit=0;stopCue()},
  preview(){hit([1,0,2][previewIndex++%3],.81)}
 }
}
