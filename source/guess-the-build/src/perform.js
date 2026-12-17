// Short routines use rigid joints and the same brick geometry as the build.
import {Quaternion,Vector3,Euler} from 'three'
import {gift} from './models.js'
const PI=Math.PI,turn=PI*2
export const clamp=x=>Math.max(0,Math.min(1,x))
export const ease=x=>{const f=clamp(x);return f*f*(3-2*f)}
const gate=(t,a,b,d=.32)=>ease((t-a)/d)*ease((b-t)/d)
const v=new Vector3(),q=new Quaternion(),e=new Euler()
function pivot(pos,rot,x,y,z,rx,ry,rz){
 v.set(x,y,z);q.setFromEuler(e.set(rx,ry,rz,'YXZ'))
 pos.sub(v).applyQuaternion(q).add(v);rot.premultiply(q)
}
export function prepare(kit){
 const k=kit
 for(const p of k.parts){
  if(p.group!=='figure')continue
  const [x,y,z]=p.at,g=p.geo[0]
  if(k.id==='tree'&&(g.type==='star'||g.type==='ball')){
   p.bulb=g.type==='star'?'star':'orb'
   p.litAt=p.bulb==='star'?2.55:.18+(y-3)*.164
   p.glow=p.bulb==='star'?8.4:2.1
  }
  if(k.id==='house'&&g.c==='gold'&&g.type==='box'){
   p.litAt=x<0?.32:1.02;p.bulb='pane';p.glow=4.6
  }
  if(p.flame)p.litAt=x===0?.08:.46+Math.round(x/2.22+4-(x>0?1:0))*.31
  if(k.id==='nutcracker'){
   if(Math.abs(x)===4&&y>5&&y<11.15)p.arm=Math.sign(x)
   if(y>1&&y<5.75)p.boot=Math.sign(x)
  }
  if(k.id==='deer'){
   if(y<3.58)p.leg=Math.sign(x*z)
   if(y>8.77)p.head=true
  }
  if(k.id==='santa'&&x>4&&y<12)p.arm=true
  if(k.id==='train'&&y<2.3&&Math.abs(z)>=3.6)p.bar=true
 }
 k.group='extra'
 function prop(id,fn){
  const n=k.parts.length;fn()
  for(let i=n;i<k.parts.length;i++)k.parts[i].prop=id
 }
 if(k.id==='stocking'){
  prop(1,()=>{
   k.brick(0,0,0,2.7,.73,1.45,'blue')
   k.tile(-.14,.73,0,1.5,.83,1.32,'sky')
   for(const s of [-1,1])for(const d of [-1,1])k.dot(s*.84,.03,d*.7,.44,'ink',.38,'plastic',d===1?0:PI)
  })
  prop(2,()=>{k.ball(0,0,0,1.11,'red');k.cylinder(0,-.23,0,1.14,.47,'lemon')})
  prop(3,()=>{k.star(0,0,0,1.45,'gold',.72)})
 }
 if(k.id==='santa'){
  prop('sack',()=>{
   for(let i=0;i<4;i++)k.tier(0,i*1.15,0,[3,4,4,3][i],1.15,[3,4,4,3][i],'wine',1,false)
   k.cylinder(0,4.6,0,1.46,.44,'gold',1.45)
  })
  for(let d of [-1,1])prop(d>0?'rimR':'rimL',()=>k.tile(d*.92,0,0,2,1,3.49,'red',[0,0,-d*.34]))
  for(let i=0;i<3;i++)prop(i+1,()=>gift(k,0,0,1.72,['blue','leaf','red'][i],['lemon','white','gold'][i]))
 }
 if(k.id==='train'){
  // Round temporary track. At the end the engine returns to its display rails.
  for(let i=0;i<42;i++){
   const a=i*turn/42
   prop('rail',()=>{
    k.tile(Math.sin(a)*9,.15,Math.cos(a)*9,.62,.24,3.45,'wood',[0,a,0])
    for(const r of [8.05,9.95])k.tile(Math.sin(a)*r,.39,Math.cos(a)*r,r*.152,.21,.23,'silver',[0,a,0])
   })
  }
 }
 k.group='figure'
}
export function lightAt(p,t){
 return p.litAt===undefined?1:ease((t-p.litAt)/.21)
}
export function trainPath(t){
 const f=gate(t,.45,5.16,.85)
 return {a:turn*ease((t-.55)/4.44),f,scale:1-.645*f}
}
export function performance(k,pt,t,pos,rot){
 const {p,index}=pt,[x,y,z]=p.at
 const extra=p.group==='extra'
 if(t<0)return extra?0:1
 if(p.prop==='rail')return gate(t,.51,5.1,.42)
 if(p.flame)return lightAt(p,t)*(1+.057*Math.sin(t*7+x*1.1))
 if(index<0&&!extra)return 1
 switch(k.id){
 case 'tree':
  if(p.bulb==='star')return 1+.31*Math.sin(PI*clamp((t-2.55)/.68))
  break
 case 'nutcracker':{
  const salute=gate(t,.08,1.77,.41),march=gate(t,1.62,4.32,.28),step=Math.sin((t-1.62)*PI*2/.86)*march
  if(p.arm){
   if(p.arm<0){
    // Raise the upper arm outwards, then fold the forearm to the brim.
    if(y<7.44)pivot(pos,rot,-4,7.43,0,0,0,-1.98*salute)
    pivot(pos,rot,-4,10,0,.36*salute+.53*step,0,-2.03*salute)
    pos.z+=salute*Math.min(2.4,(10.6-y)*.65)
   }else pivot(pos,rot,4,10,0,-.53*step,0,.12*march)
  }
  if(p.boot)pivot(pos,rot,x,5.75,0,-.64*Math.max(0,p.boot*step),0,0)
  if(y>=1)pos.y+=.13*Math.abs(step)
  break
 }
 case 'dreidel':{
  const roll=ease((t-2.52)/1.13),spin=1-Math.pow(1-clamp(t/3.37),2)
  const wobble=(.018+.16*ease((t-1.2)/1.57))*Math.sin(15*t)*gate(t,.14,3.35)
  const tilt=-roll*PI/2+wobble+.09*Math.sin(23*(t-3.65))*gate(t,3.65,4.27,.08)
  // Keep the leading rim in contact with the platter as the top falls.
  const y0=6.92, lift=Math.max(y0*Math.cos(tilt),4.15*Math.abs(Math.sin(tilt))+3.38*Math.abs(Math.cos(tilt)))
  pivot(pos,rot,0,y0,0,0,spin*(turn*3+k.face*PI/2),0)
  pivot(pos,rot,0,y0,0,tilt,0,0)
  pos.y+=lift-y0;pos.z+=1.66*roll
  break
 }
 case 'sleigh':{
  const f=gate(t,.14,4.8,.86),a=turn*ease((t-.12)/4.65)
  const s=1-.38*f
  pivot(pos,rot,0,0,0,.19*f,a,.23*f*Math.cos(a))
  pos.multiplyScalar(s)
  pos.add(v.set(8.66*Math.sin(a),f*(5.8+1.35*Math.sin(2*a)),f*(5.9*Math.cos(a)-1)))
  return s
 }
 case 'deer':{
  const start=1.28,prance=gate(t,start,4.24,.24),s=Math.sin((t-start)*turn/.89)*prance
  const stamp=Math.max(0,Math.sin((t-.1)*turn/.56))*gate(t,.1,1.22,.15)
  if(p.head)pivot(pos,rot,0,8.77,2,.12*Math.abs(s),.32*Math.sin(t*10.1)*gate(t,.11,1.42),.08*s)
  if(p.leg)pivot(pos,rot,x,3.58,z>0?1.53:-3.53,-.64*p.leg*s-(x>0&&z>0?.65*stamp:0),0,0)
  pos.y+=.66*Math.abs(s)
  break
 }
 case 'stocking':{
  if(extra){
   const n=p.prop-1,u=clamp((t-.38-.46*n)/1.74),lift=ease(u*9)*ease((1-u)*9)
   if(!lift)return 0
   pivot(pos,rot,0,0,0,0,u*turn,Math.sin(6*u+n)*.42)
   pos.multiplyScalar(lift).add(v.set(-1.24+(n-1)*5.5*u,13+5.4*4*u*(1-u)-11.14*u*u*u,4.47*u))
   return lift
  }
  pivot(pos,rot,-5,15,0,0,0,.128*Math.sin(11*t)*gate(t,.02,3.43,.45))
  pos.y+=.48*gate(t,.02,3.43,.45)
  break
 }
 case 'santa':{
  const f=gate(t,.05,4.9,.45)
  if(extra){
   if(!f)return 0
   const s=p.prop
   if(typeof s==='number'){
    const n=s-1,u=clamp((t-.79-n*.48)/1.68),m=ease(u*7)*f
    if(!m)return 0
    pivot(pos,rot,0,0,0,0,turn*u,-turn*ease(u))
    pos.multiplyScalar(m).add(v.set(-6.3+(2.2+n*3.3)*u,4.87*(1-u)+9.9*4*u*(1-u),2.61+3.11*u))
    return m
   }
   const d=s==='rimL'?-1:s==='rimR'?1:0
   if(d){const a=gate(t,.44,4.41,.41);pos.x+=d*.78*a;pos.y+=5.06-.46*a;pivot(pos,rot,pos.x,pos.y,0,0,0,-d*a*.77)}
   pos.multiplyScalar(f).add(v.set(-6.3,0,2.61));return f
  }
  if(p.arm)pivot(pos,rot,4.05,8.23,0,0,0,(.31+.41*Math.sin(8.1*t))*gate(t,0,4,.3))
  break
 }
 case 'train':{
  const {a,f,scale}=trainPath(t)
  if(p.bar){pos.x+=.47*Math.sin(10*a);pos.y+=.48*(1-Math.cos(10*a))}
  pivot(pos,rot,0,0,0,0,a,0)
  pos.multiplyScalar(scale)
  pos.add(v.set(9*Math.sin(a)*f,.37*f,9*Math.cos(a)*f))
  return scale
 }
 }
 return 1
}
