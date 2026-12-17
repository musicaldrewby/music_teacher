import assert from 'node:assert/strict'
import {recipes} from '../src/models.js'
import {Village,railX,railZ} from '../src/village.js'
import {performance as pose,prepare,lightAt} from '../src/perform.js'
import {Vector3,Quaternion,Euler,Matrix4} from 'three'
import {suggested} from '../src/verses.js'
import {existsSync} from 'node:fs'
// Exercise scene math and projected song targets for every combination of
// build order and layout without requiring a GPU in the test runner.
const gradient={addColorStop(){}}
const ctx=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{
 get:(o,k)=>o[k]??(()=>{})
})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const v=new Village(),ids=recipes.map(fn=>fn().id)
const stage={renderer:{render(scene,camera){
 scene.updateMatrixWorld()
 for(const child of scene.children)if(child.visible){
  assert.ok(child.matrixWorld.elements.every(Number.isFinite))
 }
 assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
}}}
assert.equal(v.models.size,10)
// Check actual geometry, including the lowest corners of each roof.
// A 1.86-unit train half-width needs space on the inside of every turn.
const vertex=new Vector3(),model=new Matrix4(),roofs=[]
for(const mesh of v.ground.children.filter(m=>m.isInstancedMesh)){
 const geom=mesh.geometry,verts=geom.attributes.position
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,model)
  if(['hall/snow','cabin/snow'].some(key=>v.geos.get(key)===geom)){
   geom.computeBoundingBox()
   const box=geom.boundingBox.clone().applyMatrix4(model)
   assert.ok(roofs.every(other=>!box.intersectsBox(other)),'roofs have separate footprints')
   roofs.push(box)
  }
  for(let n=0;n<verts.count;n++){
   vertex.fromBufferAttribute(verts,n).applyMatrix4(model)
   if(vertex.y<.51||vertex.y>6.35)continue
   const clearance=(1-Math.hypot(vertex.x/railX,vertex.z/railZ))*Math.min(railX,railZ)
   assert.ok(clearance>=2.1,'keep the entire train route clear')
  }
 }
}
assert.equal(roofs.length,5)
const plan=[0,2,7,8,1,3,6,4,5,9].map(i=>ids[i])
for(let i=0;i<10;i++){
 const done=new Set(plan.slice(0,i+1))
 v.enter(done,plan[i])
 for(const [w,h] of [[390,844],[1363,936],[1920,1080],[768,1024],[844,390]]){
  for(const calm of [false,true]){
   for(const t of [0,.11,.53,2.33,6,11.45,14,17,19.1,20.5]){
    v.update(stage,ctx,ctx,w,h,t,false,calm)
    assert.equal(v.points.length,i+1)
    for(const p of v.points){
     assert.ok(done.has(p.id));assert.ok(suggested(p.id)?.slug)
     assert.ok(p.x>0&&p.x<w&&p.y>0&&p.y<h)
     if(p.id==='train')assert.ok(p.station>h*.5&&p.station<h)
    }
   }
   if(i===9)for(let t=0;t<=20.65;t+=.18){
    v.update(stage,ctx,ctx,w,h,t,true,calm)
    assert.equal(v.points.length,0)
   }
  }
 }
}
for(const make of recipes){
 const k=make()
 prepare(k);k.face=3
 let changes=0
 for(const p of k.parts){
  const pt={p,index:p.group==='figure'?1:-1}
  const at=new Vector3(...p.at)
  const q=new Quaternion().setFromEuler(new Euler(...p.rot))
  for(let i=-1;i<164;i++){
   const t=i*.036,pos=at.clone(),rot=q.clone()
   const s=pose(k,pt,t,pos,rot)
   assert.ok([s,...pos.toArray(),...rot.toArray()].every(Number.isFinite))
   assert.ok(s>=0&&s<=1.5)
   if(p.group==='extra'&&t<0)assert.equal(s,0)
   if(p.flame&&t>3.3)assert.ok(s>.9)
   if(s!==1||pos.distanceTo(at)>0||lightAt(p,t)!==1)changes++
  }
 }
 assert.ok(changes>0,k.id+' has its own routine')
}
for(const a of ['finale','toot'])assert.ok(existsSync('dist/music/'+a+'.mp3'))
console.log('Ten individual routines, five viewport sizes, shuffled village, full finale and reduced motion passed')
