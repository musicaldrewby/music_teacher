import * as T from 'three'

const tau=Math.PI*2
export const railX=29,railZ=22.15
export const trainAngle=(time,show=false)=>(time*(show?.34:.175)-.58)%tau
export function trackTangent(a){return Math.atan2(railZ*Math.sin(a),railX*Math.cos(a))}
export function track(a,offset=0){
 const yaw=trackTangent(a)
 return [railX*Math.sin(a)+offset*Math.sin(yaw),railZ*Math.cos(a)+offset*Math.cos(yaw)]
}

// Advance along the ellipse by the length of the engine. A chord instead
// of a rigid extension of the boiler keeps the lens between the two rails.
function ahead(a,distance){
 const speed=b=>Math.hypot(railX*Math.cos(b),railZ*Math.sin(b))
 let da=distance/speed(a)
 for(let i=0;i<2;i++)da=distance/speed(a+da*.5)
 return a+da
}
export function placeCamera(camera,a,aspect,look){
 const at=ahead(a,4.58)
 const [x,z]=track(at),[tx,tz]=track(ahead(at,9.7))
 const yaw=Math.atan2(z-tz,tx-x)+look.side
 const tilt=.182+look.down
 camera.aspect=aspect
 camera.fov=T.MathUtils.clamp(69+Math.max(0,1.15-aspect)*33-Math.max(0,aspect-1.6)*15,54,94)
 camera.position.set(x,3.16,z)
 camera.lookAt(x+Math.cos(yaw),3.16-Math.tan(tilt),z-Math.sin(yaw))
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld()
}

// Watertight rail profiles prevent the shingled ends of adjacent segments
// from fighting for the same pixels when seen from track height.
function railGeometry(side){
 const edge=side*1.265,vertices=[],indices=[]
 const section=[[-.124,.235],[.124,.235],[.124,.293],[.063,.31],[.063,.404],[.115,.413],[.115,.47],[.087,.493],[-.087,.493],[-.115,.47],[-.115,.413],[-.063,.404],[-.063,.31],[-.124,.293]]
 const steps=224,n=section.length
 for(let i=0;i<steps;i++){
  const a=tau*i/steps
  for(let j=0;j<n;j++){
   for(const [u,y] of [section[j],section[(j+1)%n]]){
    const [x,z]=track(a,edge+u)
    vertices.push(x,y,z)
   }
   const k=(i*n+j)*2,l=(((i+1)%steps)*n+j)*2
   indices.push(k,l,k+1,l,l+1,k+1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setIndex(indices)
 geo.computeVertexNormals()
 return geo
}
export function buildTrack(v,g){
 for(const side of [-1,1]){
  v.add(g,()=>railGeometry(side),'rail/'+side,new T.Matrix4(),'#6e86a4')
 }
 for(let i=0;i<112;i++){
  const a=tau*i/112,[x,z]=track(a),yaw=trackTangent(a)
  v.box(g,x,.13,z,.63,.24,3.6,['#824832','#905339','#7b402a','#92553d'][i%4],yaw)
 }
}

const rand=n=>{const f=Math.sin(n*128.391+28.762)*3271.56;return f-Math.floor(f)}
export function buildLandscape(v){
 const g=v.layer('beyondTrack')
 const box=(...p)=>v.box(g,...p),round=(...p)=>v.round(g,...p)
 // Extend the snowfield beyond the edge of the music box for the ride.
 box(0,-.068,0,194,.2,194,'#bfd8f6')
 for(let i=0;i<112;i++){
  const a=tau*i/112
  for(const s of [-1,1]){
   const [x,z]=track(a,1.55*s)
   round(x,.27,z,.086,.065,.086,'#445373',.94,6)
  }
 }
 // Cold blue pines behind the warmer, closer trees give the track depth.
 for(let row=0;row<3;row++){
  const count=[39,56,83][row]
  for(let j=0;j<count;j++){
   const id=j+count*row,a=(j+.37*rand(id))*tau/count
   const [x,z]=track(a,8+row*10+rand(7+id)*(row?8:3.7))
   const s=(.68+rand(274+id)*1.13)*(row===1?1.32:1)
   const col=['#0e5458','#0b4852','#103968','#124874'][id%4]
   if(row===0){
    if(j%7===2)continue
    v.shade(g,x,z,6*s,5*s,.048)
    box(x,.64*s,z,s*.75,1.29*s,s*.75,'bark')
   }
   for(let tier=0;tier<(row?2:3);tier++){
    const r=(2.07-.44*tier)*s,y=(1.95+tier*1.59)*s
    round(x,y,z,r,2.14*s,r,col,.28,7)
    round(x,y+.66*s,z,r*.92,2.38*s,r*.92,row?'#90b2db':'#daedff',.13,7)
   }
   if(!row){
    round(x,7.04*s,z,.69*s,1.85*s,.69*s,'snow',.055,7)
    if(id%3===0){
     for(let j=0;j<12;j++){
      const b=tau*j/6+.13*id+Math.floor(j/6)*.42,h=j<6?1.1:2.7,r=(j<6?1.95:1.55)*s
      round(x+Math.cos(b)*r,h*s,z+Math.sin(b)*r,.12*s,.22*s,.12*s,['#ffd84f','#ff695b','#77eaff'][j%3],.85,6,true)
     }
    }
   }
  }
 }
 // Snow-capped fence panels and lanterns all sit outside the clearance envelope.
 const count=48
 for(let i=0;i<count;i++){
  const a=i*tau/count,[x,z]=track(a,3.85)
  const [xx,zz]=track(a+tau/count,3.85),yaw=Math.atan2(z-zz,xx-x)
  const length=Math.hypot(xx-x,zz-z)
  for(const h of [.51,1.16])box((x+xx)/2,h,(z+zz)/2,length,.23,.18,'#823e30',yaw)
  box((x+xx)/2,1.335,(z+zz)/2,length,.13,.23,'snow',yaw)
  box(x,.81,z,.43,1.62,.43,'#682b25',yaw)
  box(x,1.66,z,.53,.19,.53,'snow',yaw)
  if(i%4!==0)continue
  round(x,2.34,z,.126,1.7,.126,'navy',1,10)
  round(x,2.92,z,.2,.14,.2,'gold',1,10)
  box(x,3.22,z,.92,.19,.92,'navy',yaw)
  box(x,3.77,z,.63,.98,.63,'#ffda7a',yaw,0,true)
  for(const u of [-.34,.34])for(const d of [-.34,.34]){
   box(x+u*Math.cos(yaw)+d*Math.sin(yaw),3.77,z+d*Math.cos(yaw)-u*Math.sin(yaw),.062,1,.062,'navy',yaw)
  }
  round(x,4.47,z,.8,.55,.8,'navy',.22,4)
  round(x,4.6,z,.73,.52,.73,'snow',.17,4)
  v.halo(g,x,3.8,z,3.52,.77)
 }
 v.seal(g)
 return g
}

const ray=new T.Vector3()
function glow(c,x,y,r,rgb,alpha){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(1,'rgba('+rgb+',0)')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function poly(c,col,...xy){
 c.fillStyle=col;c.beginPath();c.moveTo(xy[0],xy[1])
 for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
 c.closePath();c.fill()
}
// Project very distant objects as directions. Their bearings stay fixed
// as the train rounds the bends and when a passenger looks to the side.
export function drawRideSky(c,w,h,cam){
 const view=cam.matrixWorldInverse,fy=cam.projectionMatrix.elements[5]*h*.5
 const tilt=-view.elements[6]/view.elements[5],horizon=h*.5+tilt*fy
 const sky=c.createLinearGradient(0,Math.min(0,horizon-fy*.58),0,Math.max(1,horizon))
 for(const [at,col] of [[0,'#061540'],[.36,'#0c3274'],[.68,'#23599c'],[.9,'#819edd'],[1,'#ffe1c4']])sky.addColorStop(at,col)
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 function project(a,y){
  ray.set(Math.cos(a),y,-Math.sin(a)).transformDirection(view)
  if(ray.z>-.12)return false
  ray.set(w*.5-fy*ray.x/ray.z,h*.5+fy*ray.y/ray.z,-1/ray.z)
  return ray.x>=-fy*.6&&ray.x<=w+fy*.6
 }
 for(let i=0;i<8;i++){
  if(project(tau*i/8,.27))glow(c,ray.x,ray.y,.48*fy,i%2?'50,237,227':'141,97,255',.29)
 }
 c.fillStyle='#e4faff'
 for(let i=0;i<620;i++){
  if(!project(rand(i)*tau,rand(i+85)*.93+.044))continue
  const size=Math.max(.85,fy*(.001+rand(i+41)*.0023))
  c.fillRect(ray.x,ray.y,size,size)
 }
 if(project(.47,.325)){
  const {x,y,z}=ray,r=fy*.053*z
  glow(c,x,y,4*r,'160,243,255',.58)
  c.fillStyle='#fff6ce';c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 for(let row=0;row<2;row++){
  const n=25+row*11
  for(let i=0;i<n;i++){
   const k=i+row*98
   if(!project(tau*(i+.2*rand(k))/n,.085+rand(k+220)*.126-row*.063))continue
   const {x,y,z}=ray,step=fy*z*8/n,dy=horizon-y
   poly(c,row?'#3b6294':'#6188bd',x-step,y+dy+5,x,y,x+step,y+dy+5)
   poly(c,row?'#23477b':'#426aa8',x-.1*step,horizon+5,x,y,x+step,horizon+5)
   poly(c,row?'#98b9e2':'#c5dfff',x-.44*step,y+.44*(dy+5),x,y,x+.37*step,y+.37*(dy+5),x+.05*step,y+dy*.19,x-.11*step,y+.29*dy,x-.14*step,y+.21*dy)
  }
 }
 c.fillStyle='#91b8df';c.fillRect(0,horizon,w,h)
}
