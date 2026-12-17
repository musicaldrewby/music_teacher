import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {prepare,performance as perform,lightAt,ease as smooth} from './perform.js'
import {Software} from './software.js'
import {letters} from './glyphs.js'
import {placement} from './assembly.js'
import {P,plinth} from './models.js'
const pi=Math.PI,tau=pi*2,V=T.Vector3,M=T.Matrix4,Q=T.Quaternion
const up=new V(0,1,0),one=new V(1,1,1)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export function shape(type,args){
 let [a,b,c,d]=args, g
 if(type==='box')g=new RoundedBoxGeometry(a,b,c,1,d)
 if(type==='ball')g=new T.SphereGeometry(a,20,12).scale(1,b,1)
 if(type==='stud'&&b<.2&&a<.31){
  // Bases meet the attached brick, so no hidden lower cap is necessary.
  let h=b*.5
  g=new T.LatheGeometry([[a,-h],[a,h-.032],[a-.027,h],[0,h]].map(v=>new T.Vector2(...v)),12)
  let normal=g.attributes.normal
  for(let j=0;j<normal.count;j++)if(j%4>=2)normal.setXYZ(j,0,1,0)
 }else if(type==='stud'||type==='cyl'){
  let t=type==='stud'?a:c, f=Math.min(.048,b*.245,Math.min(a,t)*.14),h=b*.5
  const p=[[0,-h],[a-f,-h],[a-.25*f,-h+.25*f],[a,-h+f],[t,h-f],[t-.28*f,h-.25*f],[t-f,h],[0,h]]
  g=new T.LatheGeometry(p.map(x=>new T.Vector2(...x)),d||14)
  // Pull the highlights into the fillet and keep the top surface flat.
  const n=g.attributes.normal
  for(let j=0;j<n.count;j++){
   const m=j%p.length
   if(m<2||m>=6)n.setXYZ(j,0,m<2?-1:1,0)
  }
 }
 if(type==='glyph'){
  const arr=letters[a].map(points=>new T.Shape(points.map(([x,y])=>new T.Vector2(x*b,y*b))))
  g=new T.ExtrudeGeometry(arr,{depth:.115,bevelSegments:2,bevelSize:.024,bevelThickness:.027})
 }
 if(type==='star'){
  const s=new T.Shape()
  for(let i=0;i<10;i++){
   let q=(i/5+.5)*pi, r=i%2?a*.51:a
   s[i?'lineTo':'moveTo'](r*Math.cos(q),r*Math.sin(q))
  }
  s.closePath()
  g=new T.ExtrudeGeometry(s,{depth:b,bevelSegments:3,bevelSize:.058,bevelThickness:.068}).translate(0,0,-b*.5)
 }
 return g
}
export function createTexture(glow=false){
 const cv=document.createElement('canvas');cv.width=cv.height=128
 const c=cv.getContext('2d'),f=c.createRadialGradient(64,64,0,64,64,64)
 for(let [x,a] of (glow?[[0,1],[.14,.8],[.33,.28],[.64,.08],[1,0]]:[[0,1],[.44,.86],[.72,.46],[.93,.065],[1,0]]))
  f.addColorStop(x,'rgba(255,255,255,'+a+')')
 c.fillStyle=f;c.fillRect(0,0,128,128)
 return new T.CanvasTexture(cv)
}
const shade=new T.Color(),frost=new T.Color('#f8fcff'),sunlit=new T.Color('#fff6a3'),warm=new T.Color('#ffdc7a'),unlit=new T.Color('#344468')
const pos=new V(),rot=new Q(),temp=new Q(),mx=new M(),mat=new M(),sv=new V(),xyz=new V()
export class Stage{
 constructor(canvas){
  this.canvas=canvas
  this.world=new T.Scene()
  this.camera=new T.PerspectiveCamera(24,1,.5,200)
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
  const renderer=this.renderer=gl?new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true}):new Software(canvas)
  renderer.setClearColor(0,0)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const sun=this.sun=new T.DirectionalLight(0xffeed3,2.18)
  sun.position.set(-13,24,14);sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024)
  Object.assign(sun.shadow.camera,{left:-16,right:16,top:19,bottom:-15,near:.1,far:68})
  sun.shadow.normalBias=.037;sun.shadow.bias=-.00022
  sun.target.position.y=4
  const fill=this.fill=new T.DirectionalLight(0x90bbff,.92)
  fill.position.set(8,6,7)
  const back=this.back=new T.DirectionalLight(0xc4eeff,1.37)
  back.position.set(5,11,-9)
  this.world.add(sun,sun.target,fill,back,new T.HemisphereLight(0xe1f3ff,0xb9c3ef,.99))
  this.mats={
   plastic:new T.MeshPhongMaterial({shininess:58,specular:0x353e4f}),
   metal:new T.MeshPhongMaterial({shininess:39,specular:0x948057}),
   light:new T.MeshBasicMaterial()
  }
  for(const m of [this.mats.plastic,this.mats.metal])m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
   vec3 halfVector = normalize(normalize(vViewPosition) + vec3(-.78,.52,.19));
   float spec = pow(max(dot(normal,halfVector),0.), 48.);
   float edge = pow(1.-max(0.,dot(normal,normalize(vViewPosition))), 4.0);
   outgoingLight *= 1.19;
   outgoingLight += .14*spec + vec3(.09,.13,.18)*edge;
   float peak = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
   float excess = max(0.,peak-.74);
   outgoingLight *= (peak-excess+excess/(1.+3.85*excess))/max(.0001,peak);
   #include <opaque_fragment>`)
  }
  this.radial=createTexture()
  this.glow=createTexture(true)
  this.root=new T.Group()
  this.world.add(this.root)
  this.fixed=new T.Group()
  this.world.add(this.fixed)
  this.geometry=new Map()
  this.w=0;this.h=0;this.lastView=null;this.slow=0
  if(gl)canvas.addEventListener('webglcontextlost',event=>{
   event.preventDefault()
   this.useSoftware()
  })
 }
 // On some devices the browser exposes WebGL but renders every frame
 // in software. Switch only after a sustained slowdown during play.
 useSoftware(){
  if(this.renderer.software)return
  const overlay=document.createElement('canvas')
  overlay.setAttribute('aria-hidden','true')
  this.canvas.after(overlay)
  this.renderer.dispose()
  this.renderer=new Software(overlay)
  this.canvas.style.opacity='0'
  this.renderer.radius=this.k.r
  this.resize()
 }
 mount(k){
  if(this.k){
   for(const a of this.batches)a.mesh.dispose()
   for(const obj of [...this.root.children,...this.fixed.children])if(!obj.isInstancedMesh){
    obj.material?.dispose()
    if(!obj.isSprite)obj.geometry?.dispose()
   }
   this.root.clear();this.fixed.clear()
   for(const g of this.geometry.values())g.dispose()
   this.geometry.clear()
  }
  this.renderer.radius=k.r
  prepare(k)
  k.face=Math.floor(Math.random()*4)
  this.lastTint=null
  this.k=plinth(k);this.yaw=0;this.tip=0;this.spin=0;this.dragging=false;this.lastTouch=-5
  this.home=k.id==='home'
  this.sun.color.set(k.key);this.fill.color.set(k.fill);this.back.color.set(k.back)
  const batches=new Map()
  this.bulbs=[];this.parts=[];this.count=0;this.figure=[];this.seated=0
  const get=(key,type,args)=>{
   if(!this.geometry.has(key))this.geometry.set(key,shape(type,args))
   return this.geometry.get(key)
  }
  for(const p of k.parts){
   let q=p.dir?new Q().setFromUnitVectors(up,new V(...p.dir)):new Q().setFromEuler(new T.Euler(...p.rot,p.order||'XYZ'))
   const pt={p,q,at:new V(...p.at),items:[],world:new M(),index:p.group==='figure'&&!p.flame?this.count++:-1}
   for(const geo of p.geo){
    let {type,c,args,xyz,rot,finish}=geo
    if(p.bulb)finish='light'
    const key=type+args.join('/'),bid=key+finish+p.group
    if(!batches.has(bid))batches.set(bid,{geometry:get(key,type,args),finish,items:[],floating:p.group==='float'})
    const local=new M().compose(new V(...xyz),new Q().setFromEuler(new T.Euler(...rot)),one)
    const item={pt,local,color:new T.Color(P[c]||c)}
    pt.items.push(item);batches.get(bid).items.push(item)
    if(finish==='light'&&!(p.flame&&pt.items.length>1)){
     const glow=new T.Sprite(new T.SpriteMaterial({map:this.glow,color:0xffad39,opacity:.62,depthWrite:false,blending:T.AdditiveBlending}))
     glow.scale.setScalar(p.glow||3.46)
     this.bulbs.push({glow,pt,local})
     this.root.add(glow)
    }
   }
   if(pt.index>=0)this.figure.push(p)
   this.parts.push(pt)
  }
  this.batches=[...batches.values()]
  for(const a of this.batches){
   const m=a.mesh=new T.InstancedMesh(a.geometry,this.mats[a.finish],a.items.length)
   m.frustumCulled=false;m.castShadow=!a.floating;m.receiveShadow=true
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   a.items.forEach((item,i)=>m.setColorAt(i,item.color))
   ;(a.floating?this.fixed:this.root).add(m)
  }
  const shadow=(x,z,y,w,d,alpha,group=this.root)=>{
   const s=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:0x071534,map:this.radial,opacity:alpha,transparent:true,depthWrite:false}))
   s.rotation.x=-pi/2;s.position.set(x,y,z);group.add(s)
  }
  shadow(0,0,-1.415,k.r*2.95,k.r*2.8,.55)
  shadow(0,0,-1.39,k.r*2.32,k.r*2.32,.70)
  shadow(0,0,.009,k.r*1.56,k.r*1.2,.23)
  this.resize()
 }
 resize(){
  if(!this.k)return
  const w=this.w=this.canvas.clientWidth,h=this.h=this.canvas.clientHeight,a=w/h
  const dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(2500000/(w*h)))
  this.renderer.setPixelRatio(dpr)
  this.renderer.setSize(w,h,false)
  this.camera.aspect=a
  this.frac=this.home?.439:(a<=1.30&&h>560?.433:.497)
  const k=this.k
  this.span=Math.max(k.h/this.frac,k.r*2.28/a,k.r*(this.home?2.72:2.90))
  const base=this.home?.696:.68
  this.focus=k.h*.5
  this.offset=(base-.5)-k.h*.5/this.span
  if(a<.86)this.offset-=Math.min(.069,(this.frac-k.h/this.span)*.40)
  if(this.listening){
   const short=h<=560&&a>1
   const height=short?.391:.487
   this.span=Math.max(k.h/height,k.r*2.35/a,k.r*3)
   this.offset=(short?.67:.718)-.5-k.h*.5/this.span
  }else if(this.singing){
   const short=h<=570&&a>1
   const height=short?.296:.342
   this.span=Math.max(k.h/height,k.r*2.57/a,k.r*3.97)
   this.offset=(short?.659:.727)-.5-k.h*.5/this.span
  }
  this.camera.updateProjectionMatrix()
  this.lastView=null
 }
 update(time,display,dt,still=false){
  const {k,root,camera,home}=this
  if(!k)return
  if(!this.renderer.software&&(display.table||display.active==='play'||display.active==='song')&&!still&&dt>0){
   this.slow=dt>.16?this.slow+1:0
   if(this.slow>=6)this.useSoftware()
  }
  const view=[display.table,display.mystery,display.active,still&&!display.table?0:time,display.progress,display.travel,this.yaw,this.tip,still,this.dragging]
  if(this.lastView&&this.lastView.every((v,i)=>view[i]===v))return
  this.lastView=view
  const growth=clamp(display.progress*1.3,0,1)
  const ease=growth*growth*(3-2*growth)
  const zoom=home?1:1-(1-ease)*Math.min(.22,Math.max(0,1-k.r*2.48/this.span),Math.max(0,1-k.r*2.27*this.h/this.w/this.span))
  const landing=(!still||display.table)&&display.active==='done'&&k.id==='dreidel'?.365*smooth((display.reveal-2.35)/1.35):0
  const aspect=this.w/this.h
  const portrait=aspect<=.85
  const tableSpan=display.teams?Math.max(44.5,43/aspect):portrait?Math.max(49.8,k.r*2.4/aspect):Math.max(aspect<=1.2?41:35.5,k.r*3.61/aspect)
  const span=display.table?tableSpan:this.span
  const offset=display.teams?(portrait?-.115:aspect<=1.2?-.106:-.151)-landing*.052:display.table?(portrait?-.148:aspect<=1.2?-.073:-.096)-landing*.079:this.offset
  const dist=zoom*span/(2*Math.tan(camera.fov*pi/360)),focus=this.focus*zoom,angle=k.pitch+this.tip+landing
  // On tall phones the whole board can be more than 200 units from the camera.
  camera.far=Math.max(200,dist+k.h+k.r*2)
  camera.position.set(0,focus+Math.sin(angle)*dist,Math.cos(angle)*dist)
  camera.lookAt(0,focus,0)
  camera.setViewOffset(this.w,this.h,0,-(offset-(1-zoom)*.18-Math.max(this.tip,0)*.157)*this.h,this.w,this.h)
  camera.updateMatrixWorld()
  const {progress:progress,reveal,active}=display
  const performing=(!still||display.table)&&active==='done'&&reveal>=0
  const clock=performing?reveal:active==='done'||active==='song'?12:-1
  // A wave moves in model space, so it follows the model during rotation.
  const wipe=display.mystery&&active!=='song'?(reveal<0?-1:still?2:Math.min(2,reveal*1.24)):2
  const fresh=this.lastTint!==wipe||this.lastTint===null||clock>=0&&clock<4||this.lastClock!==clock&&this.lastClock<4
  this.lastTint=wipe;this.lastClock=clock
  let motion=display.table||still||this.dragging?0:clamp((time-this.lastTouch-1)/1.5,0,1)
  root.rotation.y=k.angle+this.yaw+motion*Math.sin(time*(home?.49:.42))*(home?.115:.145)+this.spin
  for(const a of this.parts){
   const {p,q,at,world,index}=a
   pos.copy(at);rot.copy(q);let scale=1
   if(p.group==='float'){
    const portrait=this.w/this.h<1.02
    const phase=time*.86+p.row*2+p.side*1.3
    const side=clamp(this.span*this.w/this.h*.34,10.7,p.row?16.1:13.1)
    const y=portrait?(p.row?6.5:15.3):(p.row?5.7:12.95)
    pos.set(p.side*(side+(still?0:.23*Math.cos(phase))),y+(still?0:.38*Math.sin(phase)),-2.15)
    if(!still)rot.multiply(temp.setFromEuler(new T.Euler(.08*Math.sin(phase),.15*Math.cos(phase),.13*Math.sin(phase))))
    scale=portrait?.72:1.23
    if(this.singing||this.w/this.h<.66&&p.row===1)scale=0
   }else if(index>=0&&!home){
    let u=placement(index,this.count,display,this.seated)
    if(u>=1-1e-9){
     u=1
     if(index>=this.seated)this.seated=index+1
    }
    if(u<=0){a.hide=true;continue}
    a.hide=false
    if(u<1){
     const d=1-u,sign=index%2?1:-1
     const f=still?0:d*d
     const bump=Math.sin(u*pi)*Math.max(0,(u-.72)*3)
     const rise=f*Math.min(k.h*.46,Math.max(k.h*.09,(k.h-at.y)*.83))
     if(p.entry==='face'){
      const offset=Math.atan2(at.x,at.z)
      pos.x+=f*(Math.sin(offset)*4.9+sign*1.08);pos.z+=f*Math.cos(offset)*4.9;pos.y+=f*2.3
     }else{
      pos.y+=rise+bump*.34;pos.x+=sign*f*(2.7+.65*(index%4));pos.z+=f*((index%3)-1)*1.53
     }
     rot.premultiply(temp.setFromEuler(new T.Euler(.33*f,sign*.75*f,-sign*.52*f)))
     scale=clamp(u*4.4,0,1)
    }
   }
   if(p.group==='extra'||(index>=0||p.flame)&&!home&&clock>=0){
    scale=perform(k,a,performing?reveal:p.group==='extra'?-1:active==='song'&&!still&&p.flame?time+12:-1,pos,rot)
    if(still&&p.group!=='extra')scale=1
   }
   a.hide=scale<=.001||p.flame&&clock<0
   if(scale>.001)world.compose(pos,rot,sv.setScalar(scale))
  }
  for(const a of this.batches){
   let num=0,updated=false
   for(const {pt,local,color} of a.items){
    if(pt.hide)continue
    mat.multiplyMatrices(pt.world,local)
    a.mesh.setMatrixAt(num,mat)
    const p=pt.p
    if((fresh||wipe<2||a.changed)&&pt.index>=0||p.group==='extra'){
     const factor=wipe>=2?1:clamp((wipe-p.at[1]/k.h+.09)*7,0,1)
     shade.copy(color)
     if(p.bulb){
      const f=lightAt(p,clock)
      if(p.bulb==='pane')shade.copy(unlit).lerp(warm,f)
      else shade.multiplyScalar(.66+.34*f).lerp(sunlit,p.bulb==='star'?f*.36:f*.14)
     }
     if(factor<1)shade.lerp(frost,1-factor)
     a.mesh.setColorAt(num,shade);updated=true
    }
    num++
   }
   a.changed=num!==a.items.length
   if(updated)a.mesh.instanceColor.needsUpdate=true
   a.mesh.count=num;a.mesh.instanceMatrix.needsUpdate=true
  }
  for(const {glow,pt,local} of this.bulbs){
   const f=lightAt(pt.p,clock)
   glow.visible=!pt.hide&&f>0
   if(glow.visible){
    glow.position.setFromMatrixPosition(mx.multiplyMatrices(pt.world,local))
    glow.material.opacity=f*(still?.59:.64+.135*Math.sin(time*3+pt.index))
    if(pt.p.bulb)glow.material.opacity*=pt.p.bulb==='orb'?.64:1.1
   }
  }
  this.renderer.render(this.world,camera)
 }
}
