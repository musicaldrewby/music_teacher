// A brick is placed by its footprint center and its bottom height. One part
// (including studs, printing, or a built-in lens) moves as a rigid assembly.
export const P = {
  snow:'#eef7ff', white:'#fffcf0', ice:'#b7e4ff', sky:'#42c6ff', blue:'#0464c8', navy:'#102851',
  ink:'#151a29', black:'#0e1220', gold:'#ffb31a', lemon:'#ffda27', orange:'#ff690a', red:'#ed1824',
  wine:'#ad0723', berry:'#e72758', rose:'#ff8772', maple:'#a95422', wood:'#834120', bark:'#50291e',
  ginger:'#ce6926', caramel:'#ed9347', tan:'#ffbc76', sand:'#ffe0a2', skin:'#ffbb86',
  pine:'#035d44', leaf:'#009c53', lime:'#65bf2b', mint:'#0ac89b', teal:'#00a8ad', spruce:'#007f78',
  purple:'#7747cf', brass:'#ed9021', lilac:'#b08eff', silver:'#b3cada', pink:'#fb5186', glow:'#fff097'
}
const pi=Math.PI,tau=2*Math.PI, Q=Math.PI/2, sides=[-1,1], both=(fn)=>sides.forEach(fn)
export class Kit {
 constructor(opts) {
  Object.assign(this,{r:10,h:15,angle:-.31,pitch:.24,rim:'blue',plate:'ice',key:'#fff1d5',fill:'#aacfff',back:'#a2e9ff',snow:true},opts)
  this.parts=[];this.group='figure'
 }
 part(x,y,z,rot=[0,0,0],entry='top'){
  const p={at:[x,y,z],rot,geo:[],group:this.group,entry}
  this.parts.push(p);return p
 }
 geo(p,type,c,args,xyz,rot=[0,0,0],finish='plastic'){
  p.geo.push({type,c,args,xyz,rot,finish});return p
 }
 brick(x,y,z,w,h,d,c,studs=true,rot=[0,0,0],rad=.058,entry='top'){
  let p=this.part(x,y+h*.5,z,rot,entry)
  this.geo(p,'box',c,[w-.025,h-.018,d-.025,rad],[0,0,0])
  if(studs){
   let nx=Math.round(w),nz=Math.round(d)
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    this.geo(p,'stud',c,[.298,.185],[i-(nx-1)*.5,h*.5+.075,j-(nz-1)*.5])
   }
  }
  return p
 }
 tile(x,y,z,w,h,d,c,rot,rad=.06,entry){return this.brick(x,y,z,w,h,d,c,false,rot,rad,entry)}
 // A horizontal course split into individual interlocking pieces.
 course(x,y,z,w,h,d,c,studs=true,parts=2){
  let v=-w/2, span=w
  for(let i=parts;i>=1;i--){
   const size=i===1?span:Math.max(1,Math.round(span/i+(Math.round(y*2)%2?-.42:.37)))
   this.brick(x+v+size/2,y,z,size,h,d,c,studs)
   v+=size;span-=size
  }
 }
 // A layer with recessed corners and a broad front face.
 tier(x,y,z,w,h,d,c,cut=1,studs=true){
  if(w<=2*cut||d<=2*cut||!cut){this.course(x,y,z,w,h,d,c,studs,w<=3?1:2);return}
  if(Math.round(y*2)%2){
   this.course(x,y,z,w-2*cut,h,d,c,studs,w>6?2:1)
   both(i=>this.brick(x+(w-cut)*.5*i,y,z,cut,h,d-2*cut,c,studs))
  }else{
   this.course(x,y,z,w,h,d-2*cut,c,studs,2)
   both(i=>this.brick(x,y,z+(d-cut)*.5*i,w-2*cut,h,cut,c,studs))
  }
 }
 cylinder(x,y,z,r,h,c,rt=r,rot=[0,0,0],finish='plastic',n=32){
  const p=this.part(x,y+.5*h,z,rot)
  return this.geo(p,'cyl',c,[r,h,rt,n],[0,0,0],[0,0,0],finish)
 }
 ball(x,y,z,r,c,finish='plastic',stretch=1){
  return this.geo(this.part(x,y,z),'ball',c,[r,stretch],[0,0,0],[0,0,0],finish)
 }
 // The face of a round pin points along +z, with its back at z.
 dot(x,y,z,r,c,len=.24,finish='plastic',yaw=0){
  const p=this.part(x+Math.sin(yaw)*len/2,y,z+Math.cos(yaw)*len/2,[Q,yaw,0],'face')
  p.order='YXZ'
  return this.geo(p,'stud',c,[r,len],[0,0,0],[0,0,0],finish)
 }
 eye(x,y,z,r=.38){
  const p=this.dot(x,y,z,r,'black',.23)
  this.geo(p,'stud','white',[r*.285,.042],[-r*.27,.125,-r*.31])
  return p
 }
 rod(from,to,r,c,rt=r,n=16){
  let [x,y,z]=from,[u,v,w]=to,dx=u-x,dy=v-y,dz=w-z,l=Math.hypot(dx,dy,dz)
  const p=this.part(x+dx/2,y+dy/2,z+dz/2)
  p.dir=[dx/l,dy/l,dz/l]
  return this.geo(p,'cyl',c,[r,l,rt,n],[0,0,0])
 }
 star(x,y,z,r,c='gold',depth=.36,finish='plastic'){
  return this.geo(this.part(x,y,z),'star',c,[r,depth],[0,0,0],[0,0,0],finish)
 }
 set(fn){this.group='scenery';fn();this.group='figure'}
}
export function gift(k,x,z,w,c,ribbon,y=0){
 const h=w*.72
 k.brick(x,y,z,w,h,w,c,false)
 k.brick(x,y+h,z,w+.12,.45,w+.12,c,true)
 k.tile(x,y,z,w*.23,h+.54,w+.18,ribbon)
 k.tile(x,y,z,w+.18,h+.55,w*.23,ribbon)
 both(i=>k.tile(x+i*w*.17,y+h+.59,z,w*.37,.46,w*.29,ribbon,[0,0,i*.4],.13))
 k.brick(x,y+h+.55,z,.69,.57,.69,ribbon,false)
}
function spruce(k,x,z,s=1){
 k.brick(x,0,z,1,1.2,1,'wood')
 for(let n=0;n<3;n++){
  let y=(.7+n*1.44)*s,w=(4-n)*s
  k.tier(x,y,z,w,.7*s,w,n===0?'pine':'leaf',s,false)
  k.tier(x,y+.7*s,z,w-.66*s,.53*s,w-.66*s,'snow',s,false)
  k.brick(x,y+1.23*s,z,w-1.5*s,.44*s,w-1.5*s,'snow',true)
 }
 k.brick(x,5.22*s,z,1,.59*s,1,'snow')
}
function snowbank(k,x,z,d=1){
 k.brick(x,0,z,3,.42,2,'snow')
 k.brick(x+.5*d,.42,z,2,.42,2,'snow')
 k.brick(x+.5*d,.84,z-.5,2,.39,1,'snow')
}
function post(k,x,z,h=6){
 k.brick(x,0,z,2,.5,2,'navy',false)
 k.cylinder(x,.5,z,.59,.7,'navy',.42)
 k.cylinder(x,1,z,.24,h-2.45,'navy')
 k.cylinder(x,h-1.78,z,.32,.35,'gold')
 k.tile(x,h-1.45,z,1.55,.27,1.55,'navy')
 k.cylinder(x,h-1.18,z,.76,1.25,'glow',.87,[0,Math.PI/4,0],'light',4)
 both(a=>both(d=>k.tile(x+a*.62,h-1.19,z+d*.62,.13,1.32,.13,'navy')))
 k.tile(x,h+.08,z,1.88,.27,1.88,'navy')
 k.tile(x,h+.35,z,1.5,.44,1.5,'snow')
 k.brick(x,h+.79,z,1,.38,1,'snow')
}
function fence(k,x,z,c='wood'){
 both(i=>{
  k.brick(x+1.5*i,0,z,1,1.95,1,c)
  k.brick(x+1.5*i,1.95,z,1,.47,1,'snow')
 })
 for(let y of [.45,1.46])k.tile(x,y,z+.6,4.25,.52,.37,c)
 k.tile(x,1.98,z+.6,4.38,.26,.52,'snow')
}
function holly(k,x,y,z){
 both(i=>k.tile(x+i*.49,y,z,1.23,.49,.28,'leaf',[0,0,i*.49],.2,'face'))
 k.ball(x,y+.14,z+.23,.32,'red')
 k.ball(x+.28,y-.13,z+.25,.245,'red')
}
function snowman(){
 const k=new Kit({id:'home',title:'Guess the Build!',setName:'village',h:15.3,r:11,angle:-.22,pitch:.21,rim:'blue',back:'#9cdfff'})
 k.set(()=>{
  spruce(k,-6.65,-2.2,1.29)
  gift(k,-6.75,1.6,2,'sky','lemon')
  gift(k,6.45,-.45,3,'red','gold')
  gift(k,5.48,2,2,'leaf','lemon')
  snowbank(k,-4.3,-5)
  snowbank(k,3.75,-4)
 })
 const rows=[[5,5],[7,6],[8,7],[8,7],[7,6],[6,5]]
 rows.forEach(([w,d],i)=>k.tier(0,i*1.04,0,w,1.04,d,'snow',1,i<5))
 for(let [y,z] of [[1.7,3],[3.25,3.5],[4.75,3]])k.dot(0,y,z,.415,'ink',.34)
 // A striped scarf, a rounded head and a coal smile
 k.tier(0,6.24,0,7,1.04,6,'red',1,false)
 k.tile(1.82,4.02,3.59,1.47,3.15,.65,'red',[0,0,.12],.12)
 k.tile(2,3.51,3.75,1.47,.55,.57,'lemon',[0,0,.12])
 k.tile(2.08,2.84,3.77,1.47,.75,.57,'red',[0,0,.12])
 k.tile(1.64,5.97,3.32,1.73,1.45,1.21,'red',[0,0,-.18],.24)
 for(let i=0;i<5;i++)k.tier(0,7.28+i*.93,0,i===0||i===4?6:7,.93,i===0||i===4?5:6,'snow',1,false)
 both(i=>{
  k.eye(i*1.37,10.19,3,.485)
  k.dot(i*2.11,9.27,3,.35,'rose',.094)
  k.dot(i*1.05,8.68,3,.17,'ink',.19)
  k.dot(i*.57,8.46,3,.17,'ink',.19)
  const b=[i*5.25,6.4,0]
  k.rod([i*3.07,4.79,0],b,.29,'bark',.267)
  k.ball(...b,.304,'bark')
  k.rod(b,[i*6.51,7.65,0],.265,'wood',.205)
  k.rod([i*5.34,6.45,0],[i*5.11,7.83,0],.225,'wood',.19)
  k.rod([i*5.62,6.72,0],[i*6.87,6.57,0],.22,'wood',.17)
 })
 k.dot(0,8.38,3,.17,'ink',.19)
 k.rod([0,9.46,2.94],[-.14,9.39,4.91],.53,'orange',.085,18)
 k.tier(0,11.93,0,8,.57,7,'ink',1,true)
 k.tier(0,12.5,0,6,.97,5,'red',1,false)
 k.tier(0,13.47,0,6,.94,5,'ink',1,false)
 k.tier(0,14.41,0,6,.94,5,'ink',1,true)
 holly(k,1.68,13.24,2.66)
 k.group='float'
 ;[[-1,0,3,1.16,2,'red',[.37,-.48,.28]],[1,0,2,1.24,2,'lemon',[.42,.53,-.28]],[-1,1,2,1.12,2,'leaf',[.32,.65,-.43]],[1,1,3,1.19,2,'sky',[.28,-.45,.26]]].forEach(([s,row,w,h,d,c,rot])=>{
  let p=k.brick(0,0,0,w,h,d,c,true,rot);p.side=s;p.row=row
 })
 return k
}
export const home=snowman
// The turntable is part of the scene and never part of the answer.
export function plinth(k){
 const r=k.r
 k.group='base'
 k.cylinder(0,-1.36,0,r-.41,.23,'navy',r-.23,undefined,'plastic',96)
 k.cylinder(0,-1.19,0,r-.16,.94,k.rim,r-.12,undefined,'plastic',96)
 k.cylinder(0,-.64,0,r-.067,.13,'gold',r-.067,undefined,'metal',96)
 k.cylinder(0,-.41,0,r,.41,k.plate==='ice'?'snow':k.plate,r-.014,undefined,'plastic',96)
 const n=Math.floor(r-.62)
 for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
  let len=Math.hypot(i,j)
  if(len>r-.59)continue
  if(len<r*.68 && Math.abs(j)<r*.52)continue
  k.geo(k.part(i,.078,j),'stud',k.plate==='ice'?'snow':k.plate,[.288,.175],[0,0,0])
 }
 k.group='figure'
 return k
}
function tree(){
 const k=new Kit({id:'tree',title:'Christmas tree',setName:'pine',h:17.4,r:10.5,pitch:.245,angle:-.29,rim:'spruce',key:'#fff1cf'})
 k.set(()=>{
  fence(k,-6.75,-1.78,'red');fence(k,6.75,-1.78,'red')
  snowbank(k,-6.87,.1);snowbank(k,6.5,.18,-1)
 })
 k.tier(0,0,0,5,.72,5,'wood');k.tier(0,.72,0,4,.94,4,'maple')
 k.tier(0,1.66,0,5,.53,5,'brass')
 const sets=[[11,9,7,6],[9,7,5,4],[7,5,4],[5,3,2]]
 let y=2.19
 const jewels=['red','gold','sky','pink','lemon','red']
 for(let n=0;n<sets.length;n++){
  const row=sets[n],base=y
  for(const [j,w] of row.entries()){
   k.tier(0,y,0,w,.835,w,j===0?'pine':j%2?'leaf':'#00894b',w>=7?2:1)
   y+=.835
  }
  const radius=row[0]/2
  const count=12-n*2
  for(let i=0;i<count;i++){
   const a=tau*i/count+.16*n
   const f=radius/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)))
   let len=Math.min(f,radius*1.09)-.64
   if(n===3)len=1.87
   let x=Math.sin(a)*len,z=Math.cos(a)*len
   k.ball(x,base+1.305,z,.51,jewels[(i+n*2)%jewels.length])
   k.cylinder(x,base+1.76,z,.17,.21,'gold')
  }
 }
 k.cylinder(0,y,0,.34,.74,'gold')
 k.star(0,y+1.52,0,1.82,'lemon',.68)
 return k
}
export const recipes=[tree,nutcracker,dreidel,sleigh,cottage,deer,stocking,menorah,train,santa]
function drum(k,x,z,scale=1){
 let s=scale
 k.cylinder(x,0,z,1.4*s,.33*s,'gold')
 k.cylinder(x,.33*s,z,1.31*s,1.51*s,'red')
 for(let i=0;i<12;i++){
  let a=i*tau/12,b=(i+1)*tau/12
  k.rod([x+Math.sin(a)*1.32*s,(i%2?.33:1.83)*s,z+Math.cos(a)*1.32*s],[x+Math.sin(b)*1.32*s,(i%2?1.83:.33)*s,z+Math.cos(b)*1.32*s],.055*s,'lemon')
 }
 k.cylinder(x,1.84*s,z,1.4*s,.28*s,'gold')
 k.cylinder(x,2.12*s,z,1.21*s,.12*s,'white')
 both(i=>k.rod([x+i*s,2.31*s,z-.7*s],[x-i*s,2.39*s,z+.7*s],.079,'wood',.14))
}
function nutcracker(){
 const k=new Kit({id:'nutcracker',title:'Nutcracker',setName:'square',h:20.45,r:11.2,angle:-.21,rim:'wine',plate:'wood',key:'#ffe2b9',back:'#ff86a2',snow:false})
 k.set(()=>{
  drum(k,-7.3,.54,1.22);drum(k,7.3,.54,.98)
  for(let i of [-3,-2,-1,0,1,2,3]){
   let theta=i*.36
   k.cylinder(10*Math.sin(theta),0,10*Math.cos(theta),.37,.23,'brass')
   k.ball(10*Math.sin(theta),.29,10*Math.cos(theta),.32,'glow','light',.72)
  }
 })
 k.tier(0,0,0,8,.66,6,'navy')
 k.tier(0,.66,0,8,.34,6,'gold')
 both(i=>k.brick(i*1.55,1,.5,3,.62,4,'ink'))
 both(i=>k.brick(i*1.55,1.62,.5,3,.87,4,'black'))
 for(let n=0;n<2;n++)both(i=>k.brick(i*1.55,2.49+n*.89,0,3,.89,3,'navy'))
 both(i=>k.brick(i*1.55,4.27,0,3,.36,3,'gold'))
 both(i=>k.brick(i*1.55,4.63,0,3,1.12,3,'blue'))
 k.course(0,5.75,0,6,.97,4,'red')
 k.course(0,6.72,0,6,.78,4,'ink',false)
 k.tile(0,6.63,2.16,1.5,.96,.37,'gold')
 k.tile(0,6.82,2.38,.92,.58,.19,'navy')
 for(let j=0;j<3;j++){
  k.brick(0,7.5+j*1.01,0,6,1.01,4,'red')
  k.tile(0,7.88+j*1.01,2.09,3.72,.25,.23,'lemon',undefined,.08,'face')
  both(i=>k.dot(i*1.81,8+j*1.01,2.19,.28,'gold'))
 }
 both(i=>{
  k.brick(i*4,9.64,0,2,.95,3,'red')
  k.brick(i*4,8.55,0,2,1.09,3,'red')
  k.brick(i*4,7.43,0,2,1.12,3,'red')
  k.brick(i*4,6.76,0,2,.67,3,'navy')
  k.brick(i*4,6.37,0,2,.39,3,'gold')
  k.brick(i*4,5.17,0,2,1.2,2,'skin',false,undefined,.26)
  k.brick(i*4,10.59,0,2,.57,3,'gold',true)
 })
 k.tier(0,10.53,0,5,.54,4,'navy')
 k.brick(0,11.07,0,6,1.26,4,'skin',false)
 k.brick(0,12.33,0,6,1.28,4,'skin',false)
 k.brick(0,13.61,0,6,1.16,4,'skin',false)
 both(i=>{
  k.brick(i*3.5,11.06,-.5,1,1.81,3,'white')
  k.brick(i*3.5,12.87,-.5,1,1.86,3,'white')
  k.eye(1.37*i,13.57,2,.36)
  k.tile(i*1.37,14.02,2.12,1.43,.22,.29,'ink',[0,0,.12*i])
  k.dot(2.25*i,12.86,2,.41,'rose',.105)
 })
 k.tile(0,10.15,2.16,2.21,1.78,.46,'white')
 k.tile(0,11.07,2.26,3.18,1.17,.45,'black')
 for(let j=0;j<5;j++)k.tile((j-2)*.538,11.26,2.55,.49,.72,.19,'white')
 both(i=>k.tile(i*.97,12.05,2.54,2.32,.61,.68,'ink',[0,0,-.24*i],.19))
 k.brick(0,12.56,2.3,1,.97,1,'tan',false,undefined,.18)
 k.tier(0,14.77,0,8,.54,6,'ink')
 k.brick(0,14.78,3.45,6,.34,1,'ink',false)
 k.tier(0,15.31,0,7,.48,5,'gold')
 k.tier(0,15.79,0,7,1.14,5,'navy')
 k.tier(0,16.93,0,7,1.14,5,'navy')
 k.tier(0,18.07,0,7,.41,5,'gold')
 k.tier(0,18.48,0,7,.5,5,'red')
 k.star(0,16.96,2.71,1.06,'lemon')
 k.cylinder(0,18.98,0,.47,.39,'gold');k.ball(0,19.48,0,.77,'red')
 return k
}
function coin(k,x,z,y=0,r=.92){
 k.cylinder(x,y,z,r,.21,'brass',r,undefined,'metal',24)
 k.cylinder(x,y+.19,z,r*.85,.053,'lemon',r*.85,undefined,'metal',24)
 k.cylinder(x,y+.23,z,r*.57,.048,'gold',r*.57,undefined,'metal',6)
}
export function dreidel(table=false){
 const k=new Kit({id:'dreidel',title:'Dreidel',setName:'blue',h:14.1,r:9.2,pitch:.205,angle:-.49,rim:'navy',plate:'blue',key:'#fff0d9',back:'#a1ebff',fill:'#99cdff',snow:false})
 k.set(()=>{
  if(!table)for(const [x,z,n] of [[-5.38,3.14,4],[5.5,.75,5],[4.97,3.01,1],[-3.67,4.68,1],[6.2,-1.53,2],[-6,.92,1]]){
   for(let j=0;j<n;j++)coin(k,x+Math.sin(j)*.075,z,j*.27,1)
  }
  for(let j=0;j<12;j++)k.cylinder(Math.sin(tau*j/12)*7.32,0,Math.cos(tau*j/12)*7.32,.21,.22,'ice')
 })
 k.cylinder(0,0,0,.31,.67,'gold',.79)
 k.brick(0,.67,0,2,.72,2,'blue')
 k.tier(0,1.39,0,4,.72,4,'sky')
 k.tier(0,2.11,0,6,.71,6,'blue')
 k.tier(0,2.82,0,7,.73,7,'blue')
 k.course(0,3.55,0,8,.49,8,'gold',true,3)
 for(let i=0;i<6;i++){
  const y=4.04+i*.96
  k.brick(0,y,0,6,.96,6,'blue')
  for(let j=0;j<4;j++){
   const a=j*Q
   k.brick(3.5*Math.sin(a),y,3.5*Math.cos(a),6,.96,1,i===0||i===5?'#0b60bb':'blue',true,[0,a,0])
  }
  both(i=>both(j=>k.brick(i*3.5,y,j*3.5,1,.96,1,'sky')))
 }
 k.course(0,9.8,0,8,.49,8,'gold',true,3)
 k.tier(0,10.29,0,7,.48,7,'blue')
 k.tier(0,10.77,0,4,.47,4,'sky')
 for(const [i,letter] of [...'נגהש'].entries()){
  let yaw=Q*i
  const p=k.part(Math.sin(yaw)*4,6.92,Math.cos(yaw)*4,[0,yaw,0],'face')
  k.geo(p,'glyph','white',[letter,3.65],[0,0,0])
 }
 k.brick(0,11.24,0,2,.66,2,'lemon')
 k.brick(0,11.9,0,2,1.05,2,'gold')
 k.brick(0,12.95,0,2,.88,2,'lemon')
 return k
}
function menorah(){
 const k=new Kit({id:'menorah',title:'Hanukkah menorah',setName:'town',h:15.8,r:11.6,angle:-.17,pitch:.178,rim:'blue',plate:'navy',snow:false,key:'#fff1cc',fill:'#a9ceff',back:'#92ccff'})
 k.set(()=>{
  for(let a of [-1,1]){
   for(let j=0;j<3;j++)coin(k,6.4*a,-1,.27*j,1.12)
   coin(k,5.93*a,1.22,0,.98)
   coin(k,4.39*a,2.6,0,.73)
  }
 })
 k.tier(0,0,0,7,.67,5,'blue')
 k.tier(0,.67,0,7,.37,5,'gold')
 k.tier(0,1.04,0,5,.73,4,'blue')
 k.brick(0,1.77,0,4,.52,3,'gold')
 k.brick(0,2.29,0,2,.96,2,'brass')
 k.brick(0,3.25,0,2,.57,2,'gold')
 // Eight aligned candle cups, joined in stepped pairs to a raised shamash.
 for(let j=4;j>=1;j--){
  let y=3.82+(4-j)*1.19,x=j*2.22
  k.brick(0,y,0,2,1.19,2,'gold',false)
  both(a=>{
   k.tile(a*(x+.64)/2,y,0,x-1.28,.91,1.14,'gold')
   k.brick(a*(x-.31),y,0,1.59,.91,1.15,'gold',false)
   k.brick(a*x,y+.91,0,1,1.06,1,'gold')
   k.brick(a*x,y+1.97,0,1,9.95-y-1.97,1,'gold')
  })
 }
 k.brick(0,8.58,0,2,.84,2,'brass')
 k.brick(0,9.42,0,1,1.89,1,'gold')
 k.dot(0,5.91,1,.63,'blue')
 k.dot(0,5.91,1.19,.32,'sky')
 const candles=[-4,-3,-2,-1,1,2,3,4,0]
 for(let j of candles){
  const x=j*2.22,y=j?9.95:11.31
  k.cylinder(x,y,0,.64,.32,'brass',.82)
  k.cylinder(x,y+.32,0,.81,.32,'lemon')
 }
 for(let j of candles){
  const x=j*2.22,y=(j?9.95:11.31)+.64
  k.cylinder(x,y,0,.43,1.1,j?'blue':'white')
  k.cylinder(x,y+1.1,0,.43,.13,'ice')
  k.cylinder(x,y+1.23,0,.43,.96,j?'sky':'white')
  k.cylinder(x,y+2.19,0,.074,.23,'ink')
 }
 for(let j of [0,-4,-3,-2,-1,1,2,3,4]){
  const x=j*2.22,y=(j?9.95:11.31)+.64+2.39
  let p=k.ball(x,y+.41,0,.349,'glow','light',1.43)
  p.flame=true;p.glow=2.3
  k.geo(p,'cyl','glow',[.334,.91,.021,16],[.03,.49,0],[0,0,-.087],'light')
 }
 return k
}
function sleigh(){
 const k=new Kit({id:'sleigh',title:'Santa’s sleigh',setName:'moon',h:12.32,r:12.1,angle:-.39,pitch:.257,rim:'purple',fill:'#b5bdfb',back:'#e0baff'})
 k.set(()=>{
  spruce(k,-8,-4.72,1.46)
  snowbank(k,6,-5,-1);snowbank(k,4.1,-6.75)
 })
 // Twin runners and their turned-up tips.
 both(z=>{
  z*=2.48
  k.brick(-4.7,0,z,7,.64,1,'gold',false)
  k.brick(2.3,0,z,7,.64,1,'gold',false)
  k.tile(6.62,.29,z,2.22,.64,1,'gold',[0,0,.44])
  k.tile(8,1.27,z,1.82,.64,1,'gold',[0,0,.95])
  k.tile(8.52,2.26,z,1,.64,1,'gold',[0,0,1.48])
  k.dot(8.31,2.92,z-.51,.62,'gold',1.02)
  k.dot(8.31,2.92,z+.51,.32,'red',.18)
  k.tile(-8.6,.36,z,1.55,.61,1,'gold',[0,0,-.57])
  for(let x of [-5,3.9]){
   k.brick(x,.64,z,1,1.44,1,'brass')
   k.brick(x,2.08,z,2,.43,1,'gold')
  }
 })
 k.course(-.5,2.51,0,13,.71,6,'wine',true,3)
 k.course(-.5,3.22,0,13,.38,6,'gold',true,3)
 k.course(-.5,3.6,0,13,.85,6,'red',true,3)
 k.brick(-6.5,4.45,0,1,2.09,4,'red')
 k.brick(5.5,4.45,0,1,1.41,4,'red')
 both(s=>{
  const z=s*2.5
  k.course(-.5,4.45,z,13,.88,1,'red',true,3)
  k.brick(-4.5,5.33,z,5,.85,1,'red')
  k.brick(-5.5,6.18,z,3,.85,1,'red')
  k.brick(-6.5,7.03,z,1,.79,1,'red')
  k.tile(-.5,5.33,z,3,.37,1,'lemon')
  k.brick(3.5,5.33,z,5,.69,1,'red')
  k.brick(4.5,6.02,z,3,.72,1,'red')
  k.tile(4.5,6.74,z,3,.41,1,'lemon')
  k.tile(2,6.02,z,2,.41,1,'lemon',[0,0,.26])
  k.tile(-4.09,6.34,z,6.42,.42,1.15,'lemon',[0,0,-.411])
  for(let j of [-4.83,-.6,3.72]){
   const p=k.star(j,4.5,3.14*s,.79,'lemon',.22)
   p.entry='face'
  }
 })
 k.brick(-6.5,6.54,0,1,1.33,4,'red')
 k.brick(-6.5,7.83,0,1,.44,6,'gold')
 k.brick(5.5,5.86,0,1,1,4,'red')
 k.brick(5.5,6.86,0,1,.36,4,'gold')
 k.brick(2.45,4.45,0,2,1.9,4,'pine')
 k.brick(2.45,6.35,0,2,.63,4,'leaf')
 k.brick(1.43,6.96,0,1,1.95,4,'leaf')
 k.brick(1.43,8.91,0,1,.43,4,'gold')
 gift(k,-4.37,0,3,'leaf','lemon',4.45)
 gift(k,-1.5,-1,2,'red','lemon',4.45)
 gift(k,-1.5,1,2,'sky','white',4.45)
 gift(k,-4.37,0,2,'purple','gold',7.76)
 return k
}
function sweet(k,x,y,z,r,c){
 k.dot(x,y,z,r,'white',.28)
 k.dot(x,y,z+.276,r*.81,c,.16)
 k.dot(x,y,z+.433,r*.48,'white',.11)
 k.dot(x,y,z+.54,r*.21,c,.11)
}
function cottage(){
 const k=new Kit({id:'house',title:'Gingerbread house',setName:'gumdrop',h:14.38,r:11.1,pitch:.234,angle:-.4,rim:'berry',key:'#ffe9ca',back:'#ff9aba'})
 const sweets=['pink','lime','red','lemon','sky','purple']
 k.set(()=>{
  for(let i of [-1,1])for(let j=0;j<5;j++){
   let x=i*(7.66-.16*j),z=(j-2)*2.12
   k.cylinder(x,0,z,.95,.48,'white')
   k.ball(x,.62,z,.69,sweets[(j+(i===1?2:0))%6],'plastic',1.33)
  }
  for(let j=0;j<4;j++)k.tile(0,0,4.95+j*1.34,2.44,.26,1.05,'rose',[0,(j%2-.5)*.25,0],.17)
 })
 k.tier(0,0,0,12,.61,9,'ginger')
 k.tier(0,.61,0,12,.47,9,'white')
 for(let j=0;j<6;j++){
  let y=1.08+j
  k.course(0,y,0,10,1,8,j%2?'ginger':'#d57536',true,3)
  both(i=>{
   k.brick(i*5.5,y,3.5,1,1,1,j%2?'white':'red')
   k.brick(i*5.5,y,-3.5,1,1,1,j%2?'white':'red')
  })
 }
 k.tile(0,1.08,4.14,2.74,3.49,.39,'wood',undefined,.15,'face')
 k.dot(0,4.52,4.01,1.37,'wood',.32)
 k.dot(.84,2.66,4.36,.21,'lemon')
 sweet(k,0,4.49,4.32,.91,'red')
 both(i=>{
  k.tile(i*1.52,1.03,4.28,.32,3.66,.46,'white',undefined,.14,'face')
  const x=i*3.48
  k.tile(x,2.38,4.19,2.28,2.48,.47,'maple',undefined,.21,'face')
  k.tile(x,2.55,4.45,1.93,2.12,.17,'gold',undefined,.06,'face')
  k.tile(x,2.54,4.57,.21,2.19,.18,'white',undefined,.075,'face')
  k.tile(x,3.5,4.59,2.03,.21,.21,'white',undefined,.074,'face')
  k.brick(x,2.23,4.5,3,.39,1,'white',false)
  k.tile(i*5.11,2.52,0,.35,2.61,3.27,'maple')
  k.tile(i*5.35,2.72,0,.19,2.23,2.87,'gold')
  k.tile(i*5.46,3.67,0,.21,.21,2.89,'white')
  k.tile(i*5.46,2.72,0,.22,2.19,.22,'white')
 })
 k.course(0,7.08,0,14,.51,10,'white',true,3)
 for(let j=0;j<5;j++){
  const w=12-j*2,y=7.59+j*1.01
  k.course(0,y,0,w-2,1.01,8,'ginger',true,2)
  both(i=>{
   k.brick(i*(w-1)/2,y,0,1,1.01,10,'maple')
   k.brick(i*(w-1)/2,y+1.01,0,1,.44,10,'white')
   k.dot(i*(w-1)/2,y+.58,5,.55,'white',.49)
   for(let t of [-3,0,3])k.ball(i*(w-1)/2,y+1.64,t,.41,sweets[(j+t+6)%6])
  })
 }
 k.brick(0,12.64,0,2,.61,10,'white')
 for(let z=-4;z<=4;z+=2)k.ball(0,13.51,z,.53,sweets[(z+4)/2])
 for(let j=0;j<11;j++)k.dot(j-5,7.24,5.01,.34,sweets[j%6],.28)
 sweet(k,0,9.49,4.03,1.49,'red')
 // Brick flue at the back of the roof.
 k.brick(2.45,10.27,-2.5,1.72,3.05,1.8,'ginger',false)
 k.tile(2.45,13.32,-2.5,2.12,.44,2.12,'white')
 k.tile(2.45,13.76,-2.5,1.41,.08,1.41,'bark')
 return k
}
function deer(){
 const k=new Kit({id:'deer',title:'Reindeer',setName:'orchard',h:16.9,r:10.9,angle:-.62,pitch:.197,rim:'spruce',key:'#ffdfbb',fill:'#afbdff',back:'#ffd4a2'})
 k.set(()=>{
  spruce(k,-6.6,-3.8,1.38);spruce(k,5.86,-4.4,.89)
  snowbank(k,6.5,.52);snowbank(k,-6.82,1.07)
 })
 for(let j=0;j<4;j++)both(z=>both(x=>{
  const h=[.81,.86,.98,.93],y=[0,.81,1.67,2.65]
  k.brick(x*1.54,y[j],z*2.53-1+(j===0?.2:0),2,h[j],2,j===0?'bark':j===1?'maple':'ginger')
 }))
 k.tier(0,3.58,-1,6,1.08,8,'maple')
 k.tier(0,4.66,-1,6,1.12,8,'ginger')
 k.tier(0,5.78,-1,6,1.04,8,'ginger')
 k.tier(0,6.82,-2,5,.69,5,'caramel')
 k.tile(0,5.83,-5.23,1.49,2.09,1.24,'white',[-.72,0,0],.25)
 k.tier(0,6.82,2,4,1.19,3,'ginger')
 k.tile(0,4.67,3.09,2.42,2.68,.38,'sand',undefined,.19,'face')
 k.tier(0,7.9,2,5,.87,4,'red')
 k.dot(0,8.11,4.01,.53,'gold',.48)
 k.dot(0,8.06,4.47,.23,'bark',.075)
 k.tier(0,8.77,2.2,6,1.07,5,'caramel')
 k.tier(0,9.84,2.2,7,1.25,6,'ginger')
 k.tier(0,11.09,2.2,7,1.26,6,'ginger')
 k.tier(0,12.35,2.2,6,.96,5,'caramel')
 k.tier(0,9.02,5.13,4,1.06,3,'sand',1,false)
 k.tier(0,10.08,5.13,4,.73,3,'tan',1,false)
 both(i=>{
  k.eye(i*1.68,11.42,5.17,.474)
  k.tile(i*3.74,11.72,2.29,2.66,1.44,1.51,'ginger',[0,.12*i,.51*i],.38)
  k.tile(i*3.93,12.14,3.14,1.54,.65,.19,'rose',[0,.11*i,.54*i],.26)
 })
 k.tile(0,10.07,6.52,2.04,1.33,1.14,'bark',undefined,.42,'face')
 k.dot(-.39,10.96,7.09,.132,'white',.031)
 both(i=>{
  k.brick(i*1.52,13.31,2.1,1,1.36,1,'wood')
  k.brick(i*2.52,14.67,2.1,3,.82,1,'wood')
  k.brick(i*1.52,15.49,2.1,1,1.06,1,'wood')
  k.brick(i*3.52,15.49,2.1,1,1.46,1,'wood')
  k.brick(i*4.52,15.49,2.1,1,.75,1,'wood')
  k.brick(i*5.52,15.49,2.1,1,1.1,1,'wood')
 })
 return k
}
function stocking(){
 let k=new Kit({id:'stocking',title:'Christmas stocking',setName:'lantern',h:16.3,r:10.4,angle:-.33,pitch:.194,rim:'wine',plate:'wood',key:'#ffdaa5',fill:'#ffb99e',back:'#ff9646',snow:false})
 k.set(()=>{
  gift(k,-6.37,.19,3,'spruce','gold');gift(k,-5.7,2.97,2,'red','lemon')
  gift(k,6.05,-2.55,2,'leaf','red')
  for(let j of [-1,1]){
   k.cylinder(j*6.6,0,4.11,.69,.29,'brass')
   k.cylinder(j*6.6,.29,4.11,.49,.95,'white')
   k.ball(j*6.6,1.57,4.11,.22,'glow','light',1.7)
  }
 })
 k.tier(.92,0,0,9,.94,3,'red')
 for(let j=0;j<4;j++){
  let y=.94+j*.95
  const toe=6
  k.brick(-3.5,y,0,2,.95,4,j<3?'white':'red')
  k.brick(-1,y,0,3,.95,4,'red')
  k.brick(2,y,0,3,.95,4,'red')
  k.brick(toe-1.5,y,0,2,.95,4,'white')
  if(j<3)k.brick(6,y,0,1,.95,3,'white')
 }
 k.brick(.5,4.74,0,4,1,4,'red')
 k.brick(-3,4.74,0,3,1,4,'red')
 for(let j=0;j<5;j++){
  const y=5.74+j*1.17
  k.course(-1.5,y,0,6,1.17,4,'red')
 }
 // Knitted eight-point snowflake on both sides.
 for(let j of [-1,1])for(let a of [0,1,2,3]){
  let phi=pi*a/4
  k.tile(-1.5,7.28,2.09*j,4.14,.34,.23,'white',[0,0,phi],.1,'face')
  if(a%2===0)both(s=>{
   const x=-1.5+Math.cos(phi)*1.49*s,y=7.45+Math.sin(phi)*1.49*s
   k.tile(x,y-.17,j*2.08,1.15,.34,.21,'white',[0,0,phi+Q],.09,'face')
  })
 }
 k.course(-1.5,11.59,0,7,.99,5,'white',true,3)
 k.course(-1.5,12.58,0,7,.99,5,'white',true,2)
 holly(k,.24,12.62,2.67)
 k.brick(-4.19,13.57,0,1,1.64,1,'leaf')
 k.brick(-5.19,15.21,0,3,.79,1,'leaf')
 k.brick(-6.19,13.84,0,1,1.37,1,'leaf')
 k.brick(-5.19,13.57,0,1,.66,1,'leaf')
 k.brick(-6.19,13.57,0,1,.28,1,'leaf')
 return k
}
function train(){
 const k=new Kit({id:'train',title:'Christmas train',setName:'aurora',h:13.97,r:12.4,angle:-.54,pitch:.234,rim:'navy',key:'#ffeaca',fill:'#aedbff',back:'#7cf8e4'})
 k.set(()=>{
  post(k,-8.2,-5.1,7.97)
  snowbank(k,6.78,-5.3)
  for(let x=-9;x<=9;x+=2)k.tile(x,0,0,1.11,.37,8,'wood')
  both(i=>k.tile(0,.37,i*2.72,21,.39,.55,'silver'))
 })
 const wheels=[[-5.34,1.78],[-1.34,1.78],[2.48,1.35],[5.69,1.35]]
 both(i=>{
  for(let [x,r] of wheels){
   let y=.76+r
   k.dot(x,y,2.3*i,r,'ink',.81,'plastic',i===1?0:pi)
   k.dot(x,y,3.09*i,r*.81,'red',.23,'plastic',i===1?0:pi)
   k.dot(x,y,3.32*i,r*.52,'wine',.13,'plastic',i===1?0:pi)
   k.dot(x,y,3.45*i,r*.21,'gold',.15,'plastic',i===1?0:pi)
  }
  k.tile(-3.34,1.74,3.68*i,4.58,.37,.23,'silver')
  for(let x of [-5.34,-1.34])k.dot(x,1.93,i*3.81,.23,'gold',.17,'plastic',i===1?0:pi)
 })
 k.course(0,2.72,0,16,.91,4,'navy',true,4)
 k.course(0,3.63,0,16,.84,4,'red',true,4)
 k.course(0,4.47,0,16,.38,6,'gold',true,4)
 k.brick(-4.69,4.85,0,6,1.09,6,'leaf')
 k.brick(-4.69,5.94,0,6,.88,6,'leaf')
 k.brick(-4.69,6.82,0,6,.5,6,'red')
 k.brick(-4.69,7.32,0,6,1.17,6,'leaf')
 both(i=>both(z=>k.brick(-4.69+2.5*i,8.49,z*2.5,1,2.61,1,'leaf')))
 both(i=>{
  k.brick(-4.69,8.49,i*2.5,4,2.61,1,'gold',false)
  k.tile(-4.69,8.49,i*3.08,.37,2.61,.21,'leaf')
  k.brick(-4.69+i*2.5,8.49,0,1,2.61,4,'gold',false)
  k.star(-4.69,6.61,i*3.15,1.23,'lemon',.24)
 })
 k.tier(-4.69,11.1,0,8,.45,8,'gold')
 k.tier(-4.69,11.55,0,8,.88,8,'red')
 k.tier(-4.69,12.43,0,6,.55,6,'red')
 // Boiler sections, steam dome, bell, and flared stack.
 let boiler=(x,len,r,c)=>k.rod([x,7.03,0],[x+len,7.03,0],r,c,r,32)
 for(const [x,len,c] of [[-1.69,2.68,'red'],[.99,.41,'gold'],[1.4,2.78,'red'],[4.18,.44,'gold'],[4.62,2.34,'red'],[6.96,.63,'navy']])boiler(x,len,c==='gold'?2.36:2.25,c)
 boiler(7.59,.36,1.79,'gold');boiler(7.95,.33,1.51,'ink');boiler(8.28,.35,.91,'lemon')
 k.cylinder(.36,9.01,0,.85,.96,'gold');k.ball(.36,10,0,.84,'gold','plastic',.42)
 k.cylinder(4.93,8.93,0,1.33,.62,'gold')
 k.cylinder(4.93,9.55,0,1.07,1.68,'navy')
 k.cylinder(4.93,11.23,0,1.07,1.14,'navy',1.64)
 k.cylinder(4.93,12.37,0,1.76,.52,'red')
 k.cylinder(4.93,12.89,0,1.59,.26,'gold')
 k.cylinder(4.93,13.15,0,1.16,.09,'ink')
 k.brick(8.44,2.23,0,1,.94,6,'red')
 both(i=>k.rod([8.9,2.71,1.8*i],[9.57,2.71,1.8*i],.55,'ink'))
 return k
}
function santa(){
 const k=new Kit({id:'santa',title:'Santa Claus',setName:'eve',h:18.43,r:11.5,angle:-.235,pitch:.18,rim:'wine',key:'#ffeed8',back:'#ffc79e'})
 k.set(()=>{
  post(k,-8.12,-2.16,9.15)
  gift(k,7.43,.2,3,'leaf','lemon')
  gift(k,6.6,3.1,2,'red','gold')
  snowbank(k,-6.7,1.36,1)
 })
 both(i=>k.brick(i*1.87,0,.48,3,1.17,5,'ink'))
 both(i=>k.brick(i*1.87,1.17,0,3,.75,4,'ink'))
 both(i=>k.brick(i*1.87,1.92,0,3,1.03,4,'red'))
 k.tier(0,2.95,0,8,.74,6,'white')
 k.tier(0,3.69,0,8,1.17,6,'red')
 k.tier(0,4.86,0,8,1,6,'ink')
 k.tile(0,4.59,3.22,2.34,1.52,.51,'gold',undefined,.12,'face')
 k.tile(0,4.92,3.51,1.44,.87,.23,'black',undefined,.08,'face')
 k.tier(0,5.86,0,8,1.16,6,'red')
 k.tier(0,7.02,0,7,1.07,6,'red')
 k.tier(0,8.09,0,7,1.07,5,'red')
 k.tile(0,5.86,3.04,1.21,2.51,.47,'white')
 k.dot(0,6.58,3.28,.21,'gold')
 k.brick(-4.42,7.06,0,2,1.92,3,'red')
 k.brick(-4.93,5.83,0,2,1.23,3,'red')
 k.brick(-4.93,5.11,0,2,.72,3,'white')
 k.brick(-4.93,3.72,0,2,1.39,2,'pine',false,undefined,.27)
 k.tile(4.51,7.16,0,2.8,2.27,3,'red',[0,0,.32],.18)
 k.tile(5.9,8.14,0,2.31,2.08,3,'red',[0,0,.58],.18)
 k.tile(6.77,9.53,0,2.45,.95,3,'white',[0,0,-.46],.14)
 k.tile(7.41,10.28,0,2.06,2.38,2.29,'pine',[0,0,-.39],.39)
 k.tile(6.23,10.78,.29,.93,1.14,1.37,'pine',[0,0,.4],.24)
 k.tier(0,9.16,0,7,.91,6,'white')
 k.tier(0,10.07,0,8,1.13,6,'skin')
 k.tier(0,11.2,0,8,1.28,6,'skin')
 k.tier(0,12.48,0,8,.82,6,'skin')
 both(i=>{
  k.brick(i*3.39,10.06,2.49,1,2.94,1,'white')
  k.eye(i*1.58,11.98,3,.42)
  k.tile(i*1.57,12.51,3.19,1.58,.32,.46,'white',[0,0,-.102*i],.117)
  k.dot(i*2.42,11.22,3,.38,'rose',.17)
 })
 for(let i=0;i<4;i++)k.brick(0,7.52+i*.8,3.25,2+i*2,.8,1,'white',false)
 k.dot(0,9.71,3.77,.57,'bark',.26)
 k.dot(0,9.58,4.03,.33,'red',.09)
 both(i=>k.tile(i*1.34,10.01,3.79,2.98,.95,1.09,'snow',[0,0,-.25*i],.34))
 k.tile(0,10.75,3.61,1.57,1.02,1.46,'skin',undefined,.38,'face')
 k.tier(0,13.3,0,9,1.19,7,'white')
 k.tier(0,14.49,0,8,1.17,6,'red')
 k.tier(-.54,15.66,0,7,1.08,5,'red')
 k.tier(-1.54,16.74,0,6,1,4,'red')
 k.brick(-2.14,17.74,0,4,.64,3,'red')
 k.brick(-4.44,16.17,0,2,1.11,3,'red')
 k.brick(-5.21,15.23,0,2,1.19,2,'red')
 k.ball(-5.41,14.45,0,1.33,'white')
 return k
}
