import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Village} from '../src/village.js'
import {track,trainAngle,railX,railZ} from '../src/railway.js'
import {Software} from '../src/software.js'

const gradient={addColorStop(){}}
const context=new Proxy({
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 createRadialGradient:()=>gradient,createLinearGradient:()=>gradient
},{get:(o,k)=>o[k]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>context})}
const v=new Village(),all=new Set(v.models.keys()),forward={side:0,down:0}
const train=v.models.get('train'),stage={renderer:{render(scene,cam){
 scene.updateMatrixWorld()
 if(cam.isPerspectiveCamera){
  assert.equal(train.visible,false)
  assert.equal(v.landscape.visible,true)
  assert.equal(v.points.length,0)
 }else assert.ok(!v.landscape?.visible)
}}}
const tau=Math.PI*2,period=tau/.175
const point=new Vector3()
v.enter(all,'train')
for(const [w,h] of [[1920,1080],[1360,930],[768,1024],[390,844],[844,390]]){
 let prev
 for(let i=0;i<=360;i++){
  const t=i*period/360
  v.update(stage,context,context,w,h,t,false,false,forward)
  const cam=v.engineCamera,eye=cam.position
  assert.ok(Math.abs(Math.hypot(eye.x/railX,eye.z/railZ)-1)<1e-6)
  assert.equal(eye.y,3.16)
  const angle=Math.atan2(eye.x/railX,eye.z/railZ)
  const [ex,ez]=track(trainAngle(t))
  assert.ok(Math.abs(Math.hypot(ex-eye.x,ez-eye.z)-4.58)<.05)
  if(prev)assert.ok(prev.distanceTo(eye)<.56,'smooth motion through the lap seam')
  prev=eye.clone()
  // Both rails should be visible on a narrow phone as well as a projector.
  for(const delta of [.27,.41])for(const offset of [-1.265,1.265]){
   const [x,z]=track(angle+delta,offset)
   point.set(x,.49,z).project(cam)
   assert.ok(Math.abs(point.x)<1&&Math.abs(point.y)<1&&point.z<1,'rails ahead in frame '+[w,h,i,point.x,point.y])
  }
 }
 v.update(stage,context,context,w,h,period,false,false)
 assert.ok(train.visible&&v.points.some(p=>p.id==='train'&&p.station>0))
 assert.ok(v.models.get('train').matrix.elements.every(Number.isFinite))
}
v.enter(new Set(['train']),'train')
v.update(stage,context,context,960,540,0,false,true,forward,1)
const from=v.engineCamera.position.clone()
v.update(stage,context,context,960,540,2,false,true,forward,3)
assert.ok(v.engineCamera.position.distanceTo(from)>6)
assert.equal(v.models.get('tree').visible,false)
v.update(stage,context,context,960,540,2,false,true,null,3)
assert.ok(train.visible)
assert.ok(Math.abs(train.matrix.elements[12]-track(trainAngle(3))[0])<1e-6)
v.enter(new Set(['tree']),'tree')
v.update(stage,context,context,960,540,0,false,false,forward)
assert.ok(!train.visible&&!v.landscape.visible)
v.enter(all,'santa')
const cpu=new Software(document.createElement('canvas'))
cpu.setPixelRatio(1)
const w=480,h=288
cpu.setSize(w,h)
stage.renderer=cpu;stage.k={r:12}
for(let i=0;i<48;i++){
 const t=i*period/48
 v.update(stage,context,context,w,h,t,false,false,forward)
 assert.ok(!train.visible)
 const depths=cpu.depth
 // A surface belonging to a backwards-facing or unclipped object would
 // cover the sky or register as being almost at the camera.
 assert.ok(depths.every(d=>d===1e6||Number.isFinite(d)&&d<0&&d>-.65),'no near-plane debris at '+i)
 for(let x=0;x<w;x++)assert.ok(depths[(h-2)*w+x]<0,'snow and rails must reach the screen edge')
 assert.equal(depths[w/2],1e6,'open sky above the track')
 const worldPoint=new Vector3()
 const eye=v.engineCamera.position
 const angle=Math.atan2(eye.x/railX,eye.z/railZ)
 for(const direction of [-1,1])for(const distance of [.16,.25,.34,.45]){
  const [x,z]=track(angle+distance,direction*1.265)
  worldPoint.set(x,.493,z).applyMatrix4(v.engineCamera.matrixWorldInverse)
  const d=-worldPoint.z
  worldPoint.applyMatrix4(v.engineCamera.projectionMatrix)
  const ix=Math.round((worldPoint.x+1)*w*.5),iy=Math.round((1-worldPoint.y)*h*.5)
  if(iy<h-1){
   const visible=-1/depths[iy*w+ix]
   assert.ok(visible>d-.76&&visible<d+1.5,'clear line of sight to rail at '+[i,d,visible])
  }
 }
}
for(const side of [-1.02,1.36])for(const down of [-.42,.25]){
 v.update(stage,context,context,w,h,period,false,false,{side,down})
 assert.ok(cpu.depth.every(Number.isFinite))
 assert.equal(train.visible,false)
}
v.update(stage,context,context,w,h,0,true,false)
assert.ok(train.visible&&!v.landscape.visible)
console.log('Full lap across 5 layouts, 48 software-rendered positions, side views, reduced motion and view restoration passed.')
