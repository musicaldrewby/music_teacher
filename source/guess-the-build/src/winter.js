import {Vector3,Matrix4} from 'three'
import {clamp,ease} from './perform.js'
const point=new Vector3(),tau=2*Math.PI
const frac=x=>x-Math.floor(x)
const rand=i=>frac(Math.sin(i*154.461+39.05)*8539.79)
function radial(ctx,x,y,r,rgb,a){
 if(r<=.01)return
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'rgba('+rgb+','+a+')');g.addColorStop(1,'rgba('+rgb+',0)')
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
}
let landscape
function backdrop(w,h){
 const cv=document.createElement('canvas')
 cv.width=w;cv.height=h
 const c=cv.getContext('2d'),s=Math.min(w,h)
 const fill=c.createLinearGradient(0,0,0,h)
 for(const [at,rgb] of [[0,'#07143e'],[.24,'#153871'],[.44,'#517eb8'],[.56,'#82afdb'],[.57,'#42629f'],[1,'#06183e']])fill.addColorStop(at,rgb)
 c.fillStyle=fill;c.fillRect(0,0,w,h)
 radial(c,w*.33,h*.37,s*.47,'57,241,220',.31)
 radial(c,w*.65,h*.37,s*.35,'157,114,248',.39)
 // Moon and the stepped, snow-covered ridges across the lake.
 const x=w*.858,y=h*.204
 radial(c,x,y,s*.161,'144,217,255',.48)
 c.beginPath();c.arc(x,y,s*.043,0,tau);c.fillStyle='#fffae0';c.fill()
 for(let n=0;n<3;n++){
  const base=h*(.42+n*.072),step=s*(.213-.028*n)
  for(let i=-2;i<w/step+3;i++){
   const px=i*step,py=base-(.057+.17*rand(i+50*n))*s
   c.beginPath();c.moveTo(px-step*1.27,base);c.lineTo(px,py);c.lineTo(px+step*1.52,base);c.closePath()
   c.fillStyle=['#557cb4','#365b95','#1d427a'][n];c.fill()
   c.beginPath();c.moveTo(px,py);c.lineTo(px+step*1.52,base);c.lineTo(px+step*.11,base);c.closePath()
   c.fillStyle=['#4568a1','#2b5088','#163461'][n];c.fill()
   c.beginPath();c.moveTo(px,py);c.lineTo(px+.42*step,py+.29*(base-py));c.lineTo(px+.07*step,py+.185*(base-py));c.lineTo(px-.09*step,py+.26*(base-py));c.lineTo(px-.51*step,py+.4*(base-py));c.closePath()
   c.fillStyle=['#99bef0','#83a6d2','#5476b5'][n];c.fill()
  }
  c.fillStyle=['#5176af','#365b95','#102953'][n];c.fillRect(0,base-1,w,h-base)
 }
 for(let i=0;i<128;i++){
  const x=w*rand(2*i),y=h*(.50+.085*rand(2*i+210)),a=s*(.031+.126*rand(604+i))
  for(let k=0;k<3;k++){
   c.beginPath();c.moveTo(x,y-a+k*a*.215);c.lineTo(x-a*(.141+.06*k),y-a*(.46-.23*k));c.lineTo(x+a*(.141+.06*k),y-a*(.46-.23*k));c.closePath()
   c.fillStyle='#0d244b';c.fill()
  }
 }
 const lake=c.createLinearGradient(0,h*.575,0,h)
 lake.addColorStop(0,'#253f78');lake.addColorStop(1,'#07173e')
 c.fillStyle=lake;c.fillRect(0,h*.575,w,h*.425)
 for(let n=0;n<230;n++){
  const x=rand(n*2)*w
  c.fillStyle=rand(n+323)>.7?'#90c6ff20':'#09143240'
  c.fillRect(x,h*(.58+.41*rand(n*3.22)),s*(.02+.16*rand(n+2)),rand(n+1)*2.62)
  if(n%3===1){
   radial(c,x,h*.563,s*.013,'255,198,99',.52)
   c.fillStyle='#ffd98b';c.fillRect(x,h*.563,2,1.64)
  }
 }
 return cv
}
export function drawSky(c,w,h,t,show){
 if(!landscape||landscape.width!==w||landscape.height!==h)landscape=backdrop(w,h)
 c.drawImage(landscape,0,0)
 for(let n=0;n<132;n++){
  const x=rand(n)*w,y=rand(2*n+77)*h*.34,r=.56+1.26*rand(n+66)
  c.fillStyle='rgba(234,252,255,'+(.64+.33*Math.sin(t*1.8+n))+')'
  c.fillRect(x,y,r,r)
 }
 if(show){
  c.fillStyle='rgba(2,8,38,'+(.25*ease((t-4)/3))+')'
  c.fillRect(0,0,w,h)
 }
}
function puff(c,x,y,r,a){
 const grad=c.createRadialGradient(x-r*.12,y-r*.27,0,x,y,r)
 grad.addColorStop(0,'rgba(244,250,255,'+a+')')
 grad.addColorStop(.58,'rgba(228,238,254,'+a*.66+')')
 grad.addColorStop(1,'rgba(221,237,252,0)')
 c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r)
}
function steam(c,w,h,time,camera,group,train,s,age){
 const [x,y,z]=train?[4.93,13.34,0]:[2.45,13.85,-2.5]
 point.set(x,y,z).applyMatrix4(group.matrixWorld).project(camera)
 const X=(point.x+1)*w/2,Y=(1-point.y)*h/2
 for(let i=0;i<14;i++){
  const u=frac(time*.61+i/14)
  if(age<u*1.64)continue
  puff(c,X+s*(.42*Math.sin(i*2+u*7)*u-(train?3.2:-1.45)*u*u),Y-s*(.21+u*5.7),s*(.41+u*1.37),(.46-u*.44)*ease(u*15)*ease((1-u)*4)*(group.steam??1))
 }
}
export function stageSteam(c,w,h,t,stage){
 const train=stage.k.id==='train'
 if(!train&&stage.k.id!=='house')return
 const part=stage.parts.find(p=>p.index>=0)
 tmpGroup.matrixWorld.multiplyMatrices(stage.root.matrixWorld,part.world)
 point.set(...part.p.at)
 // The first brick only translates on the cottage. The locomotive rotates
 // as a unit, so remove its local wheel transform with an inverse matrix.
 basis.compose(point,part.q,unit).invert()
 tmpGroup.matrixWorld.multiply(basis)
 steam(c,w,h,t,stage.camera,tmpGroup,train,h/stage.span*tmpGroup.matrixWorld.getMaxScaleOnAxis(),t)
}
const tmpGroup={matrixWorld:new Matrix4()},basis=new Matrix4(),unit=new Vector3(1,1,1)
const letters={
 H:'h h h v h h h',A:'e h h v h h h',P:'u h h u g g g',Y:'h h a 4 4 4 4',
 O:'e h h h h h e',L:'g g g g g g v',I:'e 4 4 4 4 4 e',D:'u h h h h h u',
 S:'f g g e 1 1 u','!':'4 4 4 4 4 0 4'
}
const sign=[]
let width=0
for(const ch of 'HAPPY HOLIDAYS!'){
 if(ch===' '){width+=3;continue}
 for(const [y,line] of letters[ch].split(' ').entries())for(let j=0;j<5;j++){
  if(parseInt(line,32)&(16>>j))sign.push([width+j,y,width<30])
 }
 width+=ch==='!'?3:6
}
function marquee(c,w,h,t,still){
 const a=Math.min(w*.91/width,h*.0148),offset=(w-width*a)/2
 c.save()
 c.lineJoin='round'
 for(let layer=0;layer<2;layer++)for(const [i,j,white] of sign){
  const u=still?1:clamp((t-11.16-i*.039-(6-j)*.054)/.39)
  if(!u)continue
  const x=offset+i*a,y=h*.085+j*a-Math.pow(1-u,2)*h*.36
  if(!layer){
   c.strokeStyle='#05204b';c.lineWidth=a*.82
   c.strokeRect(x,y,a,a*1.34);c.fillStyle=white?'#5487bf':'#c05807'
   c.fillRect(x,y,a,a*1.43)
  }else{
   c.fillStyle=white?'#dfedff':j<3?'#ffe863':'#ffc51b'
   c.fillRect(x,y,a*.975,a*.941)
   c.fillStyle=white?'white':'#fff9a0';c.fillRect(x,y,a*.975,a*.173)
   if(a>=6){
    c.beginPath();c.arc(x+a*.5,y+a*.55,a*.242,0,tau);c.fillStyle=white?'#bdd7f1':'#ef970b';c.fill()
    c.beginPath();c.arc(x+a*.5,y+a*.466,a*.228,0,tau);c.fillStyle=white?'#f7ffff':'#ffea61';c.fill()
   }
  }
 }
 c.restore()
}
function fireworks(c,w,h,t){
 const palette=['#ffc334','#92deff','#ff759f','#fff3a3','#52fbd1']
 c.save();c.globalCompositeOperation='lighter'
 for(let i=0;i<18;i++){
  const start=i<10?5.7+i*.96:15.94+(i-10)*.265
  const age=t-start
  if(age<0||age>2.5)continue
  const X=(i%2?1:-1)*(.22+.20*rand(i+5))*w+w*.5,Y=(.09+.19*rand(i+8))*h
  const s=Math.min(w,h)*(.095+.087*rand(i+1))
  c.strokeStyle=palette[i%5];c.lineCap='round'
  if(age<.54){
   const y=Y+Math.pow(1-age/.54,1.48)*.34*h
   c.globalAlpha=.84;c.lineWidth=2;c.beginPath();c.moveTo(X,y);c.lineTo(X,y+h*.023);c.stroke()
   continue
  }
  const u=(age-.54)/1.96
  for(let j=0;j<58;j++){
   let a=tau*j/58+.21*i,r=s*(.49+.57*rand(i*67+j))
   c.lineWidth=.97+1.75*(1-u);c.globalAlpha=(1-u)*(.55+.43*rand(j*7))
   c.beginPath()
   for(let k=0;k<2;k++){
    const b=Math.max(0,u-k*(.014+.043*(1-u))),d=r*(1-Math.exp(-b*4.53))
    c[k?'lineTo':'moveTo'](X+Math.cos(a)*d,Y+Math.sin(a)*d+s*.84*b*b)
   }
   c.stroke()
  }
 }
 c.restore()
}
export function drawShow(c,w,h,t,show,calm,camera,models){
 c.clearRect(0,0,w,h)
 if(!calm){
  for(const id of ['train','house']){
   const g=models.get(id)
   if(g.visible)steam(c,w,h,t,camera,g,id==='train',h/(camera.top-camera.bottom)*g.matrixWorld.getMaxScaleOnAxis(),t)
  }
  for(let i=0;i<138;i++){
   const x=frac(rand(i)+.032*Math.cos(t*.45+i))*w,y=frac(rand(42+i)+(.028+.058*rand(4*i))*t)*h
   c.fillStyle='rgba(244,253,255,'+(.33+.36*rand(i*7))+')'
   c.beginPath();c.arc(x,y,.61+rand(i*2.7)*1.84,0,tau);c.fill()
  }
  if(show)fireworks(c,w,h,t)
 }
 if(show)marquee(c,w,h,t,calm)
}
