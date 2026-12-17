import {createClassroom} from './classroom.js'
import {createTour} from './tour.js'
import {stageSteam} from './winter.js'
import {createBricks} from './brick-sounds.js'
import {createSinger} from './sing.js'
import {movements} from './verses.js'
import {Stage} from './renderer.js'
import {home,recipes,dreidel} from './models.js'
const $=id=>document.getElementById(id)
const app=$('app'), settings=$('options')
const svg=(btn,name)=>$(btn).querySelector('use').setAttribute('href','#i-'+name)
function title(){
 const layers=[[0,12,'#061a42',19],[0,7,'#092a57',17],[0,6,'#4ba5e2',4],[0,0,'#0f2d52',4],[0,-1,'url(#titleWhite)',0]]
 $('titleLayers').innerHTML=layers.map(([x,y,color,stroke],i)=>{
  const mult=i===4||i===2
  return '<text transform="translate('+x+' '+y+')" stroke="'+color+'" stroke-width="'+stroke+'" fill="'+color+'"><textPath href="#arc" startOffset="50%" text-anchor="middle" textLength="826" lengthAdjust="spacingAndGlyphs">Guess the <tspan fill="'+(mult?i===2?'#ee7804':'url(#titleGold)':color)+'">Build!</tspan></textPath></text>'
 }).join('')
}
title()
const calmQuery=matchMedia('(prefers-reduced-motion:reduce)')
let prefs={mix:'ensemble',songSpeed:1,autoSong:false,showIntros:true,pace:45,sound:true,brickVolume:75,shuffle:false,mystery:false,calm:calmQuery.matches}
try{Object.assign(prefs,JSON.parse(localStorage.getItem('holiday-mysteries-v1'))||{})}catch{}
if(!Number.isFinite(prefs.brickVolume)||prefs.brickVolume<0||prefs.brickVolume>100)prefs.brickVolume=75
function updateBrickControls(){
 const volume=prefs.brickVolume
 $('brickVolume').value=volume
 $('brickVolume').setAttribute('aria-valuetext',volume+' percent')
 $('brickLevel').textContent=prefs.sound?volume+'%':'Muted'
 $('testBrick').disabled=!prefs.sound||!volume
 $('testBrick').title=!prefs.sound?'Turn on game effects to hear bricks':!volume?'Raise brick volume to hear a sample':'Test brick sound'
}
function sync(){
 updateBrickControls()
 document.documentElement.classList.toggle('calm',prefs.calm)
 for(const b of $('speeds').children)b.setAttribute('aria-pressed',+b.dataset.pace===prefs.pace)
 $('autoSong').checked=prefs.autoSong
 $('showIntros').checked=prefs.showIntros
 $('shuffle').checked=prefs.shuffle
 $('mystery').checked=prefs.mystery
 $('calm').checked=prefs.calm
 svg('sound',prefs.sound?'volume':'mute')
 $('sound').title=prefs.sound?'Mute game effects':'Turn game effects on'
 $('sound').setAttribute('aria-label',$('sound').title)
 try{localStorage.setItem('holiday-mysteries-v1',JSON.stringify(prefs))}catch{}
}
sync()
let stage,mode='home',round=0,kit,order=[],progress=0,fastFrom=0,fastTime=0,fastTravel=1,life=0,reveal=-1,last=performance.now()
let offer=false
const earned=new Set()
let currentBuild
function quiet(){
 bricks?.stopCue()
 tour.halt()
}
function restore(){
 if(currentBuild){
  kit=recipes[order[round]]();stage.mount(kit);backdrop(kit.setName)
  currentBuild=null;reveal=8;progress=1;life=8;stage.seated=stage.count
 }
 stage.lastView=null
 renderUI()
}
function enterTown(show=false){
 if(mode!=='done')return
 offer=false;singer.close();sparks=[]
 tour.reveal(earned,kit.id,show)
 last=performance.now()
}
const singer=createSinger({prefs,save:sync,stage:()=>stage,advance:next,allowNext:()=>mode==='done'&&!tour.active,preview})
const tour=createTour({prefs,singer,back:restore,advance:next,again:start,stop:quiet,unlock})
const classroom=createClassroom({
 prefs,begin(){
  mode='dreidel';kit=dreidel(true)
  offer=false;life=0;sparks=[];quiet()
  backdrop(kit.setName);stage.mount(kit);stage.seated=stage.count
  vis('intro',false);vis('cover',false);vis('gameInfo',true)
  app.dataset.mode=mode
  last=performance.now()
 },
 exit:()=>load(true),
 sound(){unlock();bricks?.celebrate('dreidel',prefs.calm,1.48)},
 cheer(final){
  if(final){unlock();bricks?.complete(.04)}
  else celebrate()
 },
 stop(){quiet();sparks=[]}
})
// On the title screen the Songbook doubles as a standalone sing-along.
// During a round, keep the class's own finished build to avoid future spoilers.
let songKits
function preview(track){
 if(track)quiet()
 if(tour.active){
  if(track&&!currentBuild)currentBuild=kit
  if(!track){
   restore()
   $('stage').setAttribute('aria-label','Holiday village. Drag to rotate. Tap a model to play its music.')
   $('round').textContent=earned.size+' of 10 built'
   return
  }
 }else if(mode!=='home')return
 if(!songKits){
  songKits=new Map(recipes.map(fn=>[singer.match(fn().id).slug,fn]))
  for(const [slug,scene] of [['holly','march'],['trepak','march'],['night','sugar-plum'],['ships','sleigh-ride']]){
   songKits.set(slug,songKits.get(scene))
  }
 }
 const make=(track&&songKits.get(track.slug))||home
 kit=make()
 life=0;reveal=track?0:-1
 backdrop(kit.setName)
 stage.mount(kit)
 $('stage').setAttribute('aria-label',(track?kit.title:'A snowman built of toy bricks')+'. Drag to rotate.')
}
function sing(track){
 if(mode!=='done'||singer.active||tour.active)return
 offer=false;sparks=[];singer.open(track||singer.match(kit.id))
}
const modal=()=>!!document.querySelector('dialog[open]')
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const vis=(id,v)=>$(id).hidden=!v
const key=(id,fn)=>$(id).onclick=e=>{e.currentTarget.blur();fn()}
let audio,output,bricks
function unlock(){
 if(!prefs.sound)return
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)()
   output=audio.createGain();output.connect(audio.destination)
   bricks=createBricks(audio,output,prefs)
  }
  if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{})
 }catch{audio=null}
}
const picture=name=>'sets/'+name+'.webp'
let bgIndex=0
function backdrop(name){
 const current=++bgIndex,buf=$('nextSet'),front=$('scene'),uri='url("'+picture(name)+'")' 
 if(front.style.backgroundImage===uri)return
 let img=new Image()
 img.onload=()=>{
  if(current!==bgIndex)return
  buf.getAnimations().forEach(a=>a.cancel());buf.style.backgroundImage=uri
  let a=buf.animate({opacity:[0,1]},{duration:prefs.calm?0:490,fill:'forwards'})
  a.onfinish=()=>{if(current===bgIndex)front.style.backgroundImage=uri;a.cancel()}
 }
 img.src=picture(name)
}
function renderUI(){
 app.dataset.mode=mode
 const intro=mode==='home',done=mode==='done',fast=mode==='fast',pause=mode==='paused'
 vis('cover',intro);vis('intro',intro)
 vis('gameInfo',!intro);vis('controls',!intro);vis('prompt',!intro)
 vis('visit',done);vis('sing',done);vis('hint',!done);vis('songHint',done)
 vis('rideTrain',done&&(tour.active?earned.has('train'):kit.id==='train'))
 vis('singNext',done)
 if(done){
  const track=singer.match(kit.id)
  const alternate=kit.id==='nutcracker'?movements[1]:null
  $('sing').querySelector('span').textContent=alternate?'Play '+track.title:track.instrumental?'Listen':'Sing along'
  svg('sing',track.instrumental?'play':'music')
  $('songHint').querySelector('span').textContent=alternate?'Play '+alternate.title:track.title
  $('songHint').title=alternate?'Play '+alternate.title:'Choose a different song'
  $('songHint').classList.toggle('alternate',!!alternate)
  svg('songHint',alternate?'play':'book')
 }
 vis('pause',!done);vis('finish',!done);vis('next',done)
 $('restart').disabled=fast;$('finish').disabled=fast;$('pause').disabled=fast
 $('finish').lastElementChild.textContent=fast?'Finishing…':'Finish build'
 svg('pause',pause?'play':'pause');$('pause').lastElementChild.textContent=pause?'Resume':'Pause'
 $('next').lastElementChild.textContent=round===order.length-1?'Grand finale':'Next build'
 $('round').textContent='Build '+(round+1)+' of '+order.length
 $('steps').innerHTML=order.map((_,i)=>'<i class="'+(i===round&&!done?'on':i<round||i===round&&done?'done':'')+'"></i>').join('')
 $('question').textContent=done?kit.title:pause?'Paused':'What is it?'
 $('stage').setAttribute('aria-label',(intro?'A snowman built of toy bricks':done?kit.title:'Mystery build')+'. Drag to rotate.')
 fitText()
}
function fitText(){
 const el=$('question')
 el.style.removeProperty('font-size')
 if(!el.offsetWidth)return
 if(el.scrollWidth>el.offsetWidth)el.style.fontSize=(parseFloat(getComputedStyle(el).fontSize)*el.offsetWidth/el.scrollWidth*.96)+'px'
}
function shuffle(arr,n=0){
 for(let i=arr.length-1;i>n;i--){
  let j=n+Math.floor(Math.random()*(i+1))
  ;[arr[i],arr[j]]=[arr[j],arr[i]]
 }
}
let sparks=[]
function load(isTitle=false){
 offer=false;singer.close();tour.close();currentBuild=null
 if(isTitle)earned.clear()
 kit=isTitle?home():recipes[order[round]]()
 mode=isTitle?'home':'play'
 life=0;progress=isTitle?1:0;reveal=-1;sparks=[];bricks?.reset()
 $('built').style.transform='scaleX('+progress+')'
 $('buildBar').setAttribute('aria-valuenow',Math.floor(progress*100))
 backdrop(kit.setName);stage.mount(kit)
 last=performance.now()
 renderUI()
}
function start(){
 unlock();earned.clear();round=0;order=recipes.map((_,i)=>i)
 if(prefs.shuffle)shuffle(order)
 load()
 bricks?.start()
}
function pause(){
 if(!['play','paused'].includes(mode))return
 mode=mode==='play'?'paused':'play';if(mode==='play')unlock();renderUI()
}
function finish(){
 if(!['play','paused'].includes(mode))return
 unlock();fastFrom=progress;fastTime=0;fastTravel=Math.max(1,stage.count*.62/prefs.pace);last=performance.now();mode='fast';renderUI()
}
function next(){
 if(mode!=='done')return
 offer=false;singer.close()
 if(round===order.length-1)enterTown(true)
 else{round++;load()}
}
function boardTrain(){
 if(mode!=='done'||!earned.has('train')||singer.active)return
 if(!tour.active){
  if(kit.id!=='train')return
  enterTown()
 }
 tour.toggleRide()
}
key('rideTrain',boardTrain)
key('visit',()=>enterTown())
key('sing',sing);key('start',start);key('pause',pause);key('finish',finish);key('next',next)
key('songHint',()=>{
 if(kit.id==='nutcracker')sing(movements[1])
 else singer.openBook()
})
key('restart',()=>load())
key('sound',()=>{
 prefs.sound=!prefs.sound;sync();unlock();tour.audioOn()
 if(audio)output.gain.setTargetAtTime(prefs.sound?1:0,audio.currentTime,.004)
 if(prefs.sound&&!tour.showing)bricks?.preview()
 else bricks?.stopCue()
})
function testBrick(){
 if(!prefs.sound||!prefs.brickVolume)return
 unlock();bricks?.preview()
}
key('testBrick',testBrick)
$('brickVolume').oninput=e=>{prefs.brickVolume=+e.target.value;updateBrickControls()}
$('brickVolume').onchange=()=>{sync();testBrick()}
key('settings',()=>settings.showModal())
key('back',()=>{if(mode==='dreidel')return classroom.back();$('leave').returnValue='';$('leave').showModal()})
$('leave').onclose=()=>{if($('leave').returnValue==='yes')load(true)}
$('mystery').onchange=e=>{prefs.mystery=e.target.checked;sync()}
for(let b of $('speeds').children)b.onclick=()=>{prefs.pace=+b.dataset.pace;sync()}
$('shuffle').onchange=e=>{
 prefs.shuffle=e.target.checked;sync()
 if(mode==='home')return
 if(prefs.shuffle)shuffle(order,round+1)
 else order.splice(round+1,order.length,...order.slice(round+1).sort((a,b)=>a-b))
}
$('autoSong').onchange=e=>{prefs.autoSong=e.target.checked;sync()}
$('showIntros').onchange=e=>{prefs.showIntros=e.target.checked;sync()}
$('calm').onchange=e=>{prefs.calm=e.target.checked;sync()}
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)vis('full',false)
key('full',async()=>{
 const root=document.documentElement
 try{
 if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
 else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
 }catch{vis('full',false)}
})
function full(){
 const isFull=document.fullscreenElement||document.webkitFullscreenElement
 $('full').title=isFull?'Exit full screen':'Full screen'
 $('full').setAttribute('aria-label',$('full').title)
 svg('full',isFull?'small':'full')
}
document.addEventListener('fullscreenchange',full)
document.addEventListener('webkitfullscreenchange',full)
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||modal()||e.repeat||!stage)return
 if(e.code==='Space'&&document.activeElement.tagName==='BUTTON')return
 if(mode==='dreidel'){
  if(e.code==='Escape')classroom.back()
  if(e.code==='Space'||e.code==='Enter'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();classroom.action()}
  return
 }
 if(singer.active){
  if(e.code==='Space'){e.preventDefault();singer.toggle()}
  if(e.code==='KeyN'&&mode==='done'&&!tour.active)next()
  if(e.code==='Escape')singer.close()
  return
 }
 if(e.code==='KeyR'){boardTrain();return}
 if(tour.active){
  if(tour.riding&&e.code==='Space'){e.preventDefault();tour.pauseRide();return}
  if(e.code==='Escape'||e.code==='KeyV')tour.back()
  else if(e.code==='KeyN')tour.next()
  else if(e.code==='ArrowLeft'||e.code==='ArrowRight')tour.turn(e.code==='ArrowRight'?.16:-.16,0)
  return
 }
 if(e.code==='KeyV'&&mode==='done')enterTown()
 if(e.code==='KeyS')sing()
 if(e.code==='Space'){e.preventDefault();if(mode==='home')start();else pause()}
 if(e.code==='KeyF')finish()
 if(e.code==='KeyN')next()
 if(['ArrowLeft','ArrowRight'].includes(e.code))stage.yaw+=e.code==='ArrowRight'?.22:-.22
})
document.addEventListener('keyup',e=>{
 if(tour.riding&&(e.code==='ArrowLeft'||e.code==='ArrowRight'))tour.center()
})
let pointer
const cv=$('stage')
cv.onclick=()=>{if(mode==='dreidel')classroom.tap()}
cv.onpointerdown=e=>{
 if(mode==='dreidel')return
 if(pointer||!stage)return
 cv.setPointerCapture(e.pointerId)
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY};stage.dragging=true
}
cv.onpointermove=e=>{
 if(!pointer||e.pointerId!==pointer.id)return
 if(tour.active&&!singer.active){
  tour.turn((pointer.x-e.clientX)*2/stage.w,(e.clientY-pointer.y)*.0024)
  pointer.x=e.clientX;pointer.y=e.clientY;return
 }
 stage.yaw+=(e.clientX-pointer.x)*5/Math.min(stage.w,stage.h)
 stage.tip=clamp(stage.tip+(e.clientY-pointer.y)*.0023,-.15,.26)
 pointer.x=e.clientX;pointer.y=e.clientY
}
cv.onlostpointercapture=()=>{pointer=null;stage.dragging=false;stage.lastTouch=life;if(tour.riding)tour.center()}
cv.ondblclick=()=>{if(tour.active&&!singer.active)tour.resetView();stage.yaw=0;stage.tip=0}
const flakes=$('flakes').getContext('2d'), burst=$('burst').getContext('2d')
const drift=Array.from({length:192},()=>[Math.random(),Math.random(),Math.random(),Math.random()*7])
let W,H
function resize(){
 W=app.offsetWidth;H=app.offsetHeight
 for(const ctx of [flakes,burst]){ctx.canvas.width=W;ctx.canvas.height=H}
 if(stage)stage.resize()
 singer.fit()
 fitText()
}
function celebrate(){
 if(prefs.calm)return
 for(let i=0;i<92;i++){
  const side=i%2?1:-1
  sparks.push({side,x:W*.5+side*Math.min(W*.22,H*.27),y:H*.72,vx:side*(Math.random()-.19)*H*.36,vy:(.45+Math.random()*.79)*H,t:Math.random()*-.16,angle:Math.random()*6,col:['#ffd534','#ff5257','#5fe4ff','#fffcea','#43e09a'][i%5]})
 }
}
function atmosphere(t,dt){
 flakes.clearRect(0,0,W,H)
 if(kit.snow)for(const [x,y,z,s] of drift){
  const r=.47+z*z*2.85,px=x*W+Math.cos(s+t*.42)*17,py=((y+t*(.014+z*.052))%1)*H
  flakes.fillStyle='rgba(250,254,255,'+(z<.86?.42+.36*Math.sin(s+t):.78)+')'
  flakes.beginPath();flakes.arc(px,py,r,0,Math.PI*2);flakes.fill()
 }
 burst.clearRect(0,0,W,H)
 if(sparks.length){
  for(const s of sparks){
   s.t+=dt
   if(s.t<0)continue
   s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=dt*H*1.28
   burst.save();burst.translate(s.x,s.y);burst.rotate(s.angle+s.t*5)
   burst.fillStyle=s.col;burst.globalAlpha=clamp((2.15-s.t)*1.9,0,1)
   burst.fillRect(-4,-6,7*Math.cos(s.t*12+s.angle),12);burst.restore()
  }
  sparks=sparks.filter(s=>s.t<2.16)
 }
}
function frame(now){
 const dt=clamp((now-last)/1000,0,1.6)
 last=now
 const run=!modal()&&!document.hidden
 if(mode==='dreidel'){
  if(run)life+=dt
  atmosphere(prefs.calm?0:life,run?dt:0)
  classroom.frame(stage,dt,run)
  requestAnimationFrame(frame);return
 }
 if(tour.active&&!singer.active){
  tour.frame(stage,flakes,burst,W,H,dt,run)
  requestAnimationFrame(frame);return
 }
 const rapid=mode==='fast'
 const building=run&&(mode==='play'||rapid)
 const seated=stage.seated
 if(run&&mode!=='paused'){
  life+=dt
  const before=progress
  if(mode==='play')progress+=dt/prefs.pace
  else if(mode==='fast'){
   fastTime+=dt;progress=fastFrom+(1-fastFrom)*Math.min(1,fastTime/(.33+1.16*(1-fastFrom)))
  }
  if(building&&progress>=1-1e-8){
   progress=1;reveal=0;mode='done';earned.add(kit.id);offer=prefs.autoSong;celebrate();renderUI()
  }
  if((mode==='done'||mode==='home'&&singer.active)&&before===1)reveal+=dt
 }
 $('built').style.transform='scaleX('+progress+')'
 $('buildBar').setAttribute('aria-valuenow',Math.floor(progress*100))
 if(singer.active)offer=false
 if(offer&&run&&mode==='done'&&reveal>=(prefs.calm?2.1:kit.id==='train'?5.35:4.95))sing()
 if(singer.active)singer.paint()
 const travel=Math.max(1,stage.count*.62/prefs.pace)
 const fast=mode==='fast'?{start:fastFrom,travel:fastTravel,done:(progress-fastFrom)/(1-fastFrom)}:null
 atmosphere(prefs.calm?0:life,run?dt:0)
 stage.update(life,{progress,reveal,travel,fast,mystery:prefs.mystery,active:singer.active?'song':mode},dt,prefs.calm)
 if(!prefs.calm&&mode==='done'&&!singer.active&&reveal>=0)stageSteam(burst,W,H,reveal,stage)
 if(building){
  if(stage.seated>seated)bricks?.land(stage.figure,seated,stage.seated,rapid,stage.root.rotation.y,kit.r)
  if(mode==='done'){
   bricks?.celebrate(kit.id,prefs.calm)
   if(kit.id==='train')tour.toot()
  }
 }
 requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',()=>{last=performance.now();tour.visible()})
window.addEventListener('resize',resize)
document.fonts.ready.then(()=>{fitText();singer.fit()})
function init(){
 resize()
 stage=new Stage(cv)
 load(true)
 requestAnimationFrame(frame)
}
init()
