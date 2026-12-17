import * as T from 'three'
import {P,recipes} from './models.js'
import {shape,createTexture} from './renderer.js'
import {ease,clamp} from './perform.js'
import {drawSky,drawShow} from './winter.js'
import {trainAngle,track,trackTangent,buildTrack,buildLandscape,placeCamera,drawRideSky} from './railway.js'
export {railX,railZ} from './railway.js'

const pi=Math.PI,tau=2*pi,up=new T.Vector3(0,1,0)
const V=(...a)=>new T.Vector3(...a)
const quat=(...r)=>new T.Quaternion().setFromEuler(new T.Euler(...r))
const matrix=(xyz,q,scale=[1,1,1])=>new T.Matrix4().compose(V(...xyz),q,V(...scale))
const pose=(x,y,z,s=1,yaw=0)=>matrix([x,y,z],quat(0,yaw,0),[s,s,s])
const point=V(),color=new T.Color()
const positions={
 tree:[0,0,-3.4,.88,-.19], house:[-14.74,0,-10.1,.665,.19],
 menorah:[13.89,1.37,-5.3,.41,-.06], nutcracker:[-11.7,0,5.4,.54,.18],
 deer:[-20.9,0,3.54,.51,.70], stocking:[-5.05,0,11.37,.48,-.12],
 dreidel:[4.55,.14,11.51,.55,-.21], santa:[12.2,0,5.48,.52,-.23],
 sleigh:[21.69,1.1,3.41,.456,-.28], train:[0,0,0,.465,0]
}
const glass=['#ffbc57','#ffed9a','#ffecc3']
const glowOff=new T.Color('#27395e')
// Bake repeated building details into shared instanced batches. The moving
// train and the sleigh each have a transform independent of the landscape.
export class Village{
 constructor(){
  this.scene=new T.Scene()
  this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,245)
  this.engineCamera=new T.PerspectiveCamera(69,1,.16,175)
  this.engineCamera.userData.railway=true
  this.haze=new T.Fog(0x87b3eb,19,75)
  const sun=new T.DirectionalLight(0xffebca,2.17)
  sun.position.set(-22,34,19)
  const rim=new T.DirectionalLight(0x97caff,1.37)
  rim.position.set(6,17,-12)
  this.scene.add(sun,rim,new T.HemisphereLight(0xf4f5ff,0x819bd6,1.57))
  this.solid=new T.MeshPhongMaterial({shininess:34,specular:0x263451})
  this.light=new T.MeshBasicMaterial()
  this.radial=createTexture(true)
  this.shadowTex=createTexture()
  this.geos=new Map()
  this.layers=new Map()
  this.models=new Map()
  this.yaw=0;this.pitch=.54
  this.ground=this.layer('town')
  this.buildTown()
  this.seal(this.ground)
  for(const make of recipes){
   const k=make(),g=this.layer(k.id)
   this.models.set(k.id,g)
   g.k=k;g.base=pose(...positions[k.id]);g.visible=false
   this.miniature(g,k)
   this.seal(g)
  }
 }
 layer(id){
  const g=new T.Group()
  g.matrixAutoUpdate=false;g.bins=new Map();g.idName=id;g.halos=[]
  this.layers.set(id,g);this.scene.add(g);return g
 }
 add(g,geo,key,mat,c,lit=false,beat=-1){
  const tag=key+(lit?'/emission':'')
  if(!this.geos.has(key))this.geos.set(key,geo())
  if(!g.bins.has(tag))g.bins.set(tag,{geo:this.geos.get(key),lit,items:[]})
  g.bins.get(tag).items.push({mat,c:new T.Color(P[c]||c),beat})
 }
 seal(g){
  g.windows=[]
  for(const {geo,lit,items} of g.bins.values()){
   const mesh=new T.InstancedMesh(geo,lit?this.light:this.solid,items.length)
   mesh.frustumCulled=false
   items.forEach(({mat,c,beat},i)=>{
    mesh.setMatrixAt(i,mat);mesh.setColorAt(i,c)
    if(beat>=0)g.windows.push({mesh,i,c,beat})
   })
   g.add(mesh)
  }
  g.bins.clear()
 }
 box(g,x,y,z,w,h,d,c,ry=0,rz=0,lit=false,beat=-1){
  this.add(g,()=>new T.BoxGeometry(),'block',matrix([x,y,z],quat(0,ry,rz),[w,h,d]),c,lit,beat)
 }
 round(g,x,y,z,w,h,d,c,top=1,edges=24,lit=false){
  this.add(g,()=>new T.CylinderGeometry(top,1,1,edges),'round'+top+'/'+edges,matrix([x,y,z],quat(0,0,0),[w,h,d]),c,lit)
 }
 halo(g,x,y,z,s,base=.63,beat=-1){
  const glow=new T.Sprite(new T.SpriteMaterial({map:this.radial,color:0xffcb6a,opacity:base,depthWrite:false,blending:T.AdditiveBlending}))
  glow.position.set(x,y,z);glow.scale.setScalar(s);g.add(glow);g.halos.push({glow,base,beat})
 }
 shade(g,x,z,w,d,y=.05){
  const shadow=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:0x142d5d,opacity:.62,map:this.shadowTex,transparent:true,depthWrite:false}))
  shadow.rotation.x=-pi/2;shadow.position.set(x,y,z);g.add(shadow)
  shadow.userData.footprint=[w,d]
  return shadow
 }
 miniature(g,k){
  for(const p of k.parts){
   if(p.group!=='figure')continue
   const pm=matrix(p.at,p.dir?new T.Quaternion().setFromUnitVectors(up,V(...p.dir)):quat(...p.rot,p.order||'XYZ'))
   for(const geo of p.geo){
    const {type,args,xyz,rot,finish}=geo
    const [a,b,c]=args
    if(type==='stud'&&b<.2&&a<.31)continue
    const light=finish==='light'||k.id==='tree'&&['star','ball'].includes(type)||k.id==='house'&&type==='box'&&geo.c==='gold'||
     k.id==='train'&&geo.c==='gold'&&type==='box'&&p.at[1]>8.5&&p.at[1]<11
    let key=type,sz=[1,1,1],make
    if(type==='box'){key='block';sz=[a,b,c];make=()=>new T.BoxGeometry()}
    else if(type==='ball'){sz=[a,a*b,a];make=()=>new T.SphereGeometry(1,10,7)}
    else if(type==='cyl'||type==='stud'){
     const ratio=type==='stud'?1:c/a
     key='rod'+ratio.toFixed(2);sz=[a,b,a];make=()=>new T.CylinderGeometry(ratio,1,1,12)
    }else{key+=args.join(':');make=()=>shape(type,args)}
    const beat=!light?-1:k.id==='tree'?5.1+p.at[1]*.17:k.id==='menorah'?(p.at[0]===0?2.3:2.67+(p.at[0]+9)*.112):1.55
    this.add(g,make,key,pm.clone().multiply(matrix(xyz,quat(...rot),sz)),light&&geo.c==='gold'?'#ffdd82':geo.c,light,beat)
    if(light&&(type==='star'||type==='ball'||k.id==='house')){
     this.halo(g,...p.at,type==='star'?7.7:k.id==='house'?4.65:2.56,k.id==='tree'&&type==='ball'?.35:.62,beat)
    }
   }
  }
  if(k.id!=='menorah'&&k.id!=='sleigh')g.shadow=this.shade(g,0,0,k.r*1.74,k.r*1.02,k.id==='train'?.78:.08)
 }
 buildTown(){
  const g=this.ground
  const block=(...a)=>this.box(g,...a),cyl=(...a)=>this.round(g,...a)
  // The base lies entirely beneath the extended snow in the ride. Exclude
  // it there to avoid rasterizing overlapping full-screen disks.
  const base=this.platform=this.layer('platform')
  // Enameled, gold-edged base of the winter music box.
  for(const [y,r,h,c] of [[-2.52,31.62,.53,'navy'],[-2.14,32,.3,'gold'],[-1.39,31.98,1.24,'#13549e'],[-.76,32.19,.25,'#edaf40'],[-.32,32.3,.68,'snow']]){
   this.round(base,0,y,0,r,h,r*.79,c,1,96)
  }
  for(let i=0;i<98;i++){
   const a=i*tau/98
   this.box(base,32*Math.sin(a),-1.4,25.26*Math.cos(a),.36,.36,.26,i%2?'ice':'lemon',a,pi/4,true)
   cyl(31.3*Math.sin(a),.13,24.65*Math.cos(a),.37,.24,.37,'snow',1,9)
  }
  this.seal(base)
  // Railway and sleepers surround the square.
  buildTrack(this,g)
  // Frosted town square, footpaths and footprints.
  cyl(0,.043,-3.4,7.58,.106,7.58,'#aacaed',1,48)
  cyl(0,.099,-3.4,6.4,.12,6.4,'#dfedfc',1,48)
  for(let i=0;i<18;i++){
   let a=tau*i/18
   block(Math.sin(a)*6.98,.127,-3.4+Math.cos(a)*6.98,1.93,.08,.78,'#eaf8ff',a)
  }
  for(let j=0;j<12;j++)for(let i of [-1,1]){
   const r=.48*i+Math.sin(j*.55)*.26
   block(r,.06,4+j*1.21,.89,.1,1.06,'#b5d2ed',.15*Math.cos(j))
   block((7+j*.71)*i,.07,-3.28-j*.2,.64,.11,1.44,'#c3d9fc',-.21*i)
  }
  const cabin=(x,z,s,face,roof,number,window=false)=>{
   const w=window?12.7:7.8,h=window?8.7:5.4,d=window?6.3:6.1
   const put=(a,b,c,u,v,t,col,tilt=0,light=false,beat=-1)=>block(x+a*s,b*s,z+c*s,u*s,v*s,t*s,col,0,tilt,light,beat)
   this.shade(g,x,z,w*s*1.82,d*s*1.8)
   // One closed gable and two fitted shells. Each colored face has its
   // own plane, even at the ridge and the thin strip over the lights.
   const slope=Math.tan(window?.48:.59),half=w/2,span=half+.62
   const high=h-.13+half*slope
   const solid=(name,outline,depth,finish)=>{
    const key=(window?'hall/':'cabin/')+name
    this.add(g,()=>{
     const path=new T.Shape(outline.map(([a,b])=>new T.Vector2(a,b)))
     return new T.ExtrudeGeometry(path,{depth,bevelEnabled:false}).translate(0,0,-depth/2)
    },key,pose(x,0,z,s),finish)
   }
   solid('wall',[[-half,0],[half,0],[half,h-.13],[0,high],[-half,h-.13]],d,face)
   const cap=(name,reach,bottom,thickness,depth,finish)=>{
    const edge=bottom-reach*slope
    solid(name,[[-reach,edge],[0,bottom],[reach,edge],[reach,edge+thickness],
     [0,bottom+thickness],[-reach,edge+thickness]],depth,finish)
   }
   cap('fascia',span,high,.58,d+1.12,roof)
   cap('snow',span+.09,high+.58,.7,d+1.32,'snow')
   put(0,.39,0,w+.26,.74,d+.27,roof)
   for(const side of [-1,1])put(side*(half-.22),(h-.22)/2,d/2,.56,h-.22,.4,roof)
   // The back walls face the track. Recessed warm windows sit just
   // proud of the wall, under the roof overhang.
   for(const u of [-w*.235,w*.235]){
    const y=h*.54
    put(u,y,-d/2-.07,1.99,2.48,.19,roof)
    put(u,y,-d/2-.19,1.63,2.12,.128,glass[number%3],0,true,number)
    put(u,y,-d/2-.28,.15,2.23,.11,roof)
    put(u,y,-d/2-.28,1.72,.15,.11,roof)
    put(u,y-1.22,-d/2-.24,2.13,.2,.43,'snow')
    this.halo(g,x+u*s,y*s,z-(d/2+.29)*s,3.15*s,.39,number)
   }
   const front=d/2+.16
   put(0,h+.85,front,1.19,1.28,.28,'#ffdb75',pi/4,true,number)
   put(-w*.28,high-.83,-1.21,1.37,4.43,1.39,'#a04d40')
   put(-w*.28,high+1.59,-1.21,1.72,.47,1.67,'snow')
   if(!window){
    put(0,1.62,front,1.65,3.21,.35,roof)
    put(0,2.12,front+.23,.95,1.03,.14,'#ffb54d',0,true,number)
    for(const u of [-2.43,2.43]){
     put(u,2.79,front,1.94,2.42,.36,roof)
     put(u,2.79,front+.21,1.56,2.05,.17,glass[number%3],0,true,number)
     put(u,2.79,front+.34,.15,2.13,.16,roof)
     put(u,2.84,front+.34,1.6,.15,.16,roof)
     put(u,1.55,front+.31,2.16,.3,.61,'snow')
     this.halo(g,x+u*s,2.8*s,z+(front+.37)*s,3.5*s,.45,number)
    }
   }else{
    put(0,4.8,front,11.26,7.15,.34,'#11265f')
    put(0,4.72,front+.23,10.58,6.58,.24,'#364584',0,true,2)
    for(const side of [-1,1]){
     put(side*5.49,4.8,front+.29,.46,7.2,.42,'ice')
     put(side*5.08,4.8,front+.42,.23,6.78,.18,'#ffcd72',0,true,number)
     put(side*3.43,4.77,front+.36,.13,6.58,.14,'#202e56')
     put(side*4.3,7.69,front+.52,.47,.47,.22,'#ffdd82',pi/4,true,number)
    }
    put(0,6.97,front+.39,9.94,.15,.15,'#202e56')
    put(0,1.04,front+1.47,11.91,.91,3.78,'ice')
    put(0,8.42,front+.45,12.02,.39,.92,'snow')
   }
   for(let i=0;i<9;i++){
    const u=(i-4)*(span-.34)/4
    put(u,high-Math.abs(u)*slope+.215,front+.48,.29,.32,.18,glass[i%3],0,true,number)
   }
  }
  cabin(0,-15.36,.84,'#ac363d','wine',3)
  cabin(-7.35,-15.36,.69,'#3d849a','navy',2)
  cabin(7,-16.1,.615,'#c2793a','bark',4)
  cabin(13.89,-10.02,.90,'#2961a6','navy',1,true)
  cabin(-21.92,-3.17,.665,'#d45b43','wine',2)
  // Snow-laden stepped spruces. Heights and tiers vary around the island.
  const spruce=(x,z,s)=>{
   this.shade(g,x,z,6.7*s,5*s)
   block(x,.85*s,z,s,1.7*s,s,'wood')
   for(let j=0;j<4;j++){
    const r=(2.59-.46*j)*s,y=(1.74+1.36*j)*s
    cyl(x,y,z,r,1.72*s,r,j%2?'#09635f':'#0c4e59',.49,7)
    cyl(x,y+s*.54,z,r*.92,1.75*s,r*.92,'snow',.38,7)
   }
   cyl(x,7.15*s,z,.72*s,1.43*s,.72*s,'snow',.11,7)
  }
  for(const args of [[-24.36,.87,.66],[24,-1.5,.8],[22,-6.7,.91],[-21.2,-8.67,.756],[-4.6,-10.93,.71],[4.9,-10.9,.82],[-7.75,-7.46,.78],[6.52,-6.12,.68],[-16.48,.17,.58],[18.21,-2.71,.57],[-16.5,10,.45],[16.9,10.21,.41],[-8.68,14.25,.36],[8.19,14,.39]])spruce(...args)
  for(const sign of [-1,1])for(let i=0;i<3;i++){
   let x=[8.18,17.21,2.33][i]*sign,z=[1.5,6.57,16][i]
   cyl(x,1.56,z,.16,3.1,.16,'navy')
   cyl(x,.5,z,.37,.88,.37,'navy',.61)
   block(x,3.25,z,.85,1.14,.85,'#ffe299',0,0,true,1+i)
   block(x,2.67,z,1.04,.18,1.04,'navy')
   cyl(x,4.03,z,.86,.59,.86,'navy',.21,4)
   this.halo(g,x,3.36,z+.22,3.86,.64,i+1)
  }
 }
 reset(){
  this.yaw=0;this.pitch=.54
 }
 enter(ids,latest){
  this.ids=ids;this.latest=latest
  this.clock=0;this.lastDraw=-1;this.points=[]
  for(const [id,g] of this.models)g.visible=ids.has(id)
 }
 update(stage,flakes,burst,w,h,t,show,calm,look=null,railTime=calm?0:t){
  const riding=!!look&&!show&&this.ids.has('train')
  const renderer=stage.renderer,cam=riding?this.engineCamera:this.camera,ar=w/h
  const view=riding?'ride:'+look.side+':'+look.down: this.yaw+':'+this.pitch
  if(this.lastDraw>=0&&this.w===w&&this.h===h&&this.lastCalm===calm&&this.lastShow===show&&this.oldView===view&&t>=this.lastDraw&&t-this.lastDraw<(calm&&!show&&!riding?1:renderer.software?(riding?.034:.07):riding?.011:.026))return
  this.lastDraw=t;this.w=w;this.h=h;this.lastCalm=calm;this.lastShow=show
  this.oldView=view
  const trainAt=trainAngle(railTime,show)
  // Removing the entire locomotive group also excludes its shadow,
  // windows, and trim on both graphics paths. The train clock keeps running.
  this.models.get('train').visible=this.ids.has('train')&&!riding
  if(riding&&!this.landscape)this.landscape=buildLandscape(this)
  if(this.landscape)this.landscape.visible=riding
  this.platform.visible=!riding
  this.scene.fog=riding?this.haze:null
  const r=calm?0:t,walk=show&&!calm?ease(r/5.5):1
  const pitch=show?.58-.25*(1-walk):this.pitch
  const yaw=show?-.34*(1-walk)+.13*Math.sin(r*.32):this.yaw
  const frame=Math.max(70/ar,50.5+Math.max(0,pitch-.53)*37)
  const H=frame*(.53+.47*walk),W=H*ar
  const center=show?4.85-.59*(1-walk):2.45
  if(riding){
   placeCamera(cam,trainAt,ar,look)
   drawRideSky(flakes,w,h,cam)
  }else{
   Object.assign(cam,{left:-W/2,right:W/2,top:H/2,bottom:-H/2})
   cam.position.set(99*Math.cos(pitch)*Math.sin(yaw),99*Math.sin(pitch)+center,99*Math.cos(pitch)*Math.cos(yaw))
   cam.lookAt(0,center,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
   drawSky(flakes,w,h,r,show)
  }
  const cue=show&&!calm?t:40
  const fly=show&&!calm?ease((t-4.35)/1.78)*ease((16.76-t)/1.95):0
  // Keep Santa above the roofline, then make room for the sign.
  const angle=show?ease((r-4.35)/12.41)*tau:0
  const dx=21.69*Math.cos(angle),dz=3.41-11*Math.sin(angle)
  const target=18.4+1.2*Math.sin(angle*2)-5.65*ease((r-9.85)/1.85)
  const arc=(target+Math.sin(pitch)*(dz*Math.cos(yaw)+dx*Math.sin(yaw)))/Math.cos(pitch)
  const altitude=(1.25+.51*Math.sin(r*1.7))*(1-fly)+fly*arc
  this.points=[]
  for(const [id,g] of this.layers){
   if(!g.visible)continue
   if(g.k){
    const [x,y,z,s,a]=positions[id]
    let scale=!calm&&!show&&!riding&&id===this.latest?(.06+.94*ease(t/.58)+.08*Math.sin(clamp((t-.56)/.38)*pi)):1
    g.matrix.copy(g.base)
    if(id==='train'){
     const angle=trainAt
     const [xx,zz]=track(angle)
     g.matrix.copy(pose(xx,.072,zz,s,trackTangent(angle)))
    }
    if(id==='sleigh'){
     g.matrix.copy(pose(dx,altitude,dz,s*(1+.09*fly),a+(angle+pi*.52)*fly))
    }
    if(id==='santa'){
     // One figure boards the sleigh and jumps back down as it lands.
     const ride=ease((r-3.55)/.96)*ease((17.53-r)/.96)*(show&&!calm?1:0)
     g.shadow.visible=ride<.01
     if(ride>0){
      const y1=altitude+2.36*(1+.09*fly)
      g.matrix.copy(pose(x+(dx-x)*ride,y1*ride+2.57*Math.sin(ride*pi),z+(dz-z)*ride,
       s*(1-ride)+.257*(1+.09*fly)*ride,a-(.73*Math.sin(angle)+.11)*ride))
     }
    }
    if(id==='dreidel')g.matrix.copy(pose(x,y,z,s,a+2*tau*ease((r%11)/4.53)))
    if(scale!==1)g.matrix.scale(point.setScalar(scale))
    g.matrixWorldNeedsUpdate=true
    if(id==='train'){
     // Suppress the overlay behind the row of houses. Keep the song
     // control on the front of the train table throughout the lap.
     const depth=g.matrix.elements[12]*Math.sin(yaw)+g.matrix.elements[14]*Math.cos(yaw)
     g.steam=ease((depth+5)/6)
    }
    if(!show&&!riding){
     const base=point.set(0,g.k.h*.43,0).applyMatrix4(g.matrix).project(cam)
     const X=(1+base.x)*w/2,Y=(1-base.y)*h/2
     const wide={sleigh:18.4,house:14,menorah:20,train:19,nutcracker:9,tree:13}[id]||11
     const p={id,x:X,y:Y,w:Math.max(42,wide*s*h/H),h:Math.max(42,g.k.h*s*h/H),title:g.k.title}
     if(id==='train'){
      const radius=1/Math.hypot(Math.sin(yaw)/32,Math.cos(yaw)/25.45)
      p.station=(.5+(radius*Math.sin(pitch)+(center+1.25)*Math.cos(pitch))/H)*h
      p.canTap=g.steam>.04
     }
     this.points.push(p)
    }
   }
   for(const {mesh,i,c,beat} of g.windows){
    color.copy(glowOff).lerp(c,ease((cue-beat)/.48))
    mesh.setColorAt(i,color);mesh.instanceColor.needsUpdate=true
   }
   for(const {glow,base,beat} of g.halos){
    glow.material.opacity=base*(.91+.09*Math.sin(r*4+glow.position.x))*ease((cue-beat)/.42)
   }
  }
  if(renderer.software)renderer.radius=32
  renderer.render(this.scene,cam)
  if(renderer.software)renderer.radius=stage.k.r
  if(riding)burst.clearRect(0,0,w,h)
  else drawShow(burst,w,h,t,show,calm,cam,this.models)
  this.lastDraw=t
 }
}
