// Exercise actual stage transforms, skipping only the final rasterization.
import {Group,PerspectiveCamera,Vector3,Quaternion,Matrix4} from 'three'
import assert from 'node:assert/strict'
import {recipes} from '../src/models.js'
import {Stage} from '../src/renderer.js'
import {createBricks,sizeOf} from '../src/brick-sounds.js'

const calls=[],bank=[],output={}
const node=fields=>({...fields,connect(to){this.to=to;return to}})
const ctx={
 currentTime:0,
 createBuffer(c,len,rate){
  const wave=new Float32Array(len)
  const buf={rate,wave,getChannelData:()=>wave}
  bank.push(buf);return buf
 },
 createGain(){return node({gain:{value:1,setTargetAtTime(value,at){this.target=value;this.fadeAt=at}}})},
 createStereoPanner(){return node({pan:{value:0}})},
 createBufferSource(){
  return node({playbackRate:{value:1},stop(t){this.stoppedAt=t},start(t){
   const id=bank.indexOf(this.buffer)
   const gain=this.to.gain.value
   assert.ok(id>=0&&gain>0&&gain<=1&&this.playbackRate.value>.92)
   calls.push({t,id,gain,src:this})
  }})
 }
}
const prefs={sound:true,brickVolume:75}
const bricks=createBricks(ctx,output,prefs,()=>.38)
assert.equal(bank.length,15)
for(const buf of bank.slice(0,13)){
 assert.equal(buf.rate,32000)
 assert.ok(buf.wave.length<.13*buf.rate)
 assert.ok(Math.max(...buf.wave.map(Math.abs))<1)
 assert.ok(buf.wave.slice(0,160).some(x=>Math.abs(x)>.01))
}
const dummyStage=(k,figure)=>Object.assign(Object.create(Stage.prototype),{
 k,figure,count:figure.length,seated:0,root:new Group(),camera:new PerspectiveCamera(24,1,.5,200),
 renderer:{software:true,render(){}},batches:[],bulbs:[],w:1024,h:768,span:42,focus:k.h/2,
 tip:0,yaw:0,spin:0,offset:0,lastTouch:-5,
 parts:figure.map((p,index)=>({p,index,at:new Vector3(...p.at),q:new Quaternion(),world:new Matrix4()}))
})
let total=0
for(const make of recipes){
 const k=make(),figure=k.parts.filter(p=>p.group==='figure'),n=figure.length
 for(const pace of [25,45,70]){
  const travel=Math.max(1,.62*n/pace)
  const st=dummyStage(k,figure)
  calls.length=0;bricks.reset()
  function advance(stage,progress,fast=null){
   const prev=stage.seated
   stage.update(ctx.currentTime,{progress,fast,travel:fast?1:travel,reveal:-1,active:'play'},.016)
   bricks.land(figure,prev,stage.seated,!!fast,k.angle,k.r)
  }
  for(let i=0;i<n;i++){
   const due=(i+travel)/(n-1+travel)
   ctx.currentTime=pace*due-.001
   advance(st,due-.001/pace)
   assert.equal(calls.length,i,'no sound in flight')
   ctx.currentTime+=.001
   advance(st,due)
   assert.equal(calls.length,i+1)
   assert.equal(st.seated,i+1)
   assert.equal(new Vector3().setFromMatrixPosition(st.parts[i].world).distanceTo(st.parts[i].at),0)
   const id=calls.at(-1).id
   if(i===n-1)assert.equal(id,12)
   else assert.equal(Math.floor(id/4),sizeOf(figure[i]))
   if(i)assert.notEqual(calls[i-1].id,id)
   advance(st,due)
   assert.equal(calls.length,i+1,'a stationary piece never retriggers')
  }
  total+=n
  for(const start of [0,.39,.98]){
   const quick=dummyStage(k,figure)
   ctx.currentTime=0;bricks.reset();advance(quick,start);calls.length=0
   const length=.33+1.16*(1-start)
   for(let i=0;i<=90;i++){
    const done=i/90
    ctx.currentTime=length*done
    advance(quick,start+(1-start)*done,{start,travel,done})
    if(done<.19)assert.equal(calls.length,0,'no fast sound during launch')
   }
   assert.equal(quick.seated,n)
   assert.equal(calls.filter(c=>c.id===12).length,1)
   assert.equal(calls.at(-1).id,12)
   assert.ok(calls.length>=1&&calls.length<=38)
  }
 }
}
calls.length=0;prefs.sound=false;bricks.preview();bricks.land([{}],0,1,false,0,1)
prefs.sound=true;prefs.brickVolume=0;bricks.preview()
assert.equal(calls.length,0)
prefs.brickVolume=75;bricks.preview()
assert.equal(calls.length,1)
const bell=bank[13]
assert.equal(bell.rate,32000)
assert.ok(bell.wave.length/bell.rate>1 && bell.wave.length/bell.rate+.065<2.1)
const peak=Math.max(...bell.wave.map(Math.abs))
assert.ok(peak>.2 && peak<.8)
assert.ok(bell.wave.slice(-150).every(x=>Math.abs(x)<.001))
calls.length=0;ctx.currentTime=4
prefs.sound=false;bricks.complete();assert.equal(calls.length,0)
prefs.sound=true;bricks.complete();bricks.complete()
assert.equal(calls.length,1)
const hit=calls[0]
assert.equal(hit.id,13)
assert.equal(hit.t,4.065)
assert.equal(hit.src.to.to,output)
bricks.stopCue()
assert.equal(hit.src.to.gain.target,0)
assert.equal(hit.src.stoppedAt,4.04)
bricks.complete()
hit.src.onended()
bricks.complete()
assert.equal(calls.length,2,'an old sound cannot clear a new one')
calls[1].src.onended()
bricks.complete()
bricks.reset()
assert.equal(calls[2].src.stoppedAt,4.04)
const pour=bank[14]
assert.equal(pour.rate,32000)
assert.equal(pour.wave.length/pour.rate,1.25)
assert.ok(pour.wave.some(x=>Math.abs(x)>.2))
assert.ok(pour.wave.every(x=>Math.abs(x)<.8))
assert.ok(pour.wave.slice(-160).every(x=>Math.abs(x)<.001))
calls.length=0
prefs.sound=false;bricks.start()
prefs.sound=true;prefs.brickVolume=0;bricks.start()
assert.equal(calls.length,0)
prefs.brickVolume=75;bricks.start();bricks.start()
assert.equal(calls.length,1)
const opening=calls[0]
assert.equal(opening.id,14)
assert.equal(opening.gain,.75)
assert.equal(opening.t,ctx.currentTime)
assert.equal(opening.src.to.to,output)
bricks.complete()
assert.equal(opening.src.stoppedAt,4.04)
assert.equal(calls[1].id,13)
bricks.reset()
bricks.start()
assert.equal(calls[2].id,14)
console.log('Checked',total,'normal landings, 90 fast reveals, muting, preview, zero volume and recorded opening and completion sounds')
