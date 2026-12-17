import {Village} from './village.js'
import {musicURL} from './sing.js'

const $=id=>document.getElementById(id)
const each=(id,fn)=>$(id).onclick=e=>{e.currentTarget.blur();fn()}
const visible=(id,show)=>$(id).hidden=!show
const limit=(n,a,b)=>Math.min(Math.max(n,a),b)

export function createTour({prefs,singer,back,advance,again,stop,unlock}){
 let village,mode=null,time=0,finished,finishing=false,last,paused=false
 let finale=null,whistle=null
 let platform='tour',ridePaused=false,trainTime=0,slowFrames=0
 const look={side:0,down:0,returning:false}
 const buttons=new Map()
 function song(id){
  if(!mode||mode==='show'||mode==='ride'||!finished.has(id)||singer.active)return
  stop()
  last=-1;village.lastDraw=-1
  singer.open(singer.match(id))
 }
 function showUI(v){
  mode=v
  if(v)$('app').dataset.tour=v
  else delete $('app').dataset.tour
  visible('rideControls',v==='ride')
  visible('rideTrain',(v==='tour'||v==='complete')&&finished.has('train'))
  visible('town',!!v);visible('skipFinale',v==='show');visible('closing',v==='complete')
  visible('tourActions',v==='tour')
  $('announcement').textContent=v==='complete'?'Happy Holidays! All ten models are ready to play.':v==='show'?'Grand finale':''
  if(!v)return
  if(v==='ride'){
   $('stage').setAttribute('aria-label','First-person train ride. Drag to look around. Press Space to pause or R for the village.')
   $('announcement').textContent='Riding the train. Drag to look around.'
   return
  }
  $('villageTitle').querySelector('h2').textContent=v==='complete'?'Happy Holidays!':'Holiday Village'
  $('tourNext').textContent=finished.size===10?'Grand finale':'Next build'
  $('stage').setAttribute('aria-label','Holiday village. '+finished.size+' of 10 built. Drag to rotate. Tap a model to play music.')
  $('round').textContent=finished.size+' of 10 built'
 }
 function reveal(ids,latest,final=false){
  if(final&&ids.size!==10)return
  unlock()
  stop()
  if(!village)village=new Village()
  finished=new Set(ids)
  village.enter(finished,latest);village.reset()
  buttons.clear()
  $('places').replaceChildren()
  for(const id of finished){
   const {k}=village.models.get(id),songName=singer.match(id).title
   const b=document.createElement('button')
   b.className='siteSong'
   b.setAttribute('aria-label',k.title+' · Play '+songName)
   b.innerHTML='<svg aria-hidden="true"><use href="#i-music"/></svg><span class="tag"></span>'
   b.querySelector('span').textContent=k.title
   if(id==='train'){
    b.classList.add('railSong')
    const label=document.createElement('span')
    label.textContent='Train'
    const engine=document.createElement('span')
    engine.className='trainHit'
    b.append(label,engine)
   }
   b.onclick=()=>song(id)
   b.onpointerdown=()=>{if(id==='train')paused=true}
   b.onpointercancel=b.onpointerup=b.onlostpointercapture=()=>paused=false
   b.onfocus=()=>{if(id==='train')paused=true}
   b.onblur=()=>{paused=false}
   buttons.set(id,b);$('places').appendChild(b)
  }
  time=0;trainTime=0;last=-1;paused=false
  if(final)begin()
  else showUI('tour')
 }
 function begin(){
  if(!finished||finished.size!==10)return
  stop()
  if(!finale){
   finale=new Audio(musicURL('finale.mp3',20.6))
   finale.volume=.91
  }
  finale.currentTime=0;time=0;last=-1
  paused=false;finishing=false
  village.reset();village.latest=null
  showUI('show')
  if(prefs.sound)finale.play().catch(()=>{})
 }
 function halt(){
  finale?.pause()
  whistle?.pause()
  paused=false
 }
 function close(){
  halt();showUI(null)
 }
 function finish(){
  if(mode!=='show')return
  halt()
  showUI('complete')
  village.reset();time=0;trainTime=0
  last=-1;village.lastDraw=-1;finishing=false
  $('stage').setAttribute('aria-label','Happy Holidays! All 10 built. Tap any model to play its music.')
 }
 function pauseRide(value=!ridePaused){
  if(mode!=='ride')return
  ridePaused=value
  const btn=$('pauseRide'),label=value?'Resume ride':'Pause ride'
  btn.setAttribute('aria-label',label);btn.title=label
  btn.querySelector('use').setAttribute('href',value?'#i-play':'#i-pause')
 }
 function toggleRide(){
  if(!mode||mode==='show'||singer.active||!finished.has('train'))return
  const exit=mode==='ride'
  stop()
  paused=false;last=-1;village.lastDraw=-1
  if(exit){
   showUI(platform)
   return
  }
  platform=mode
  look.side=look.down=0;look.returning=false
  showUI('ride')
  pauseRide(false);audioOn()
 }
 function refresh(points){
  for(const {id,x,y,w,h,station,canTap} of points){
   const b=buttons.get(id)
   if(!b)continue
   const width=Math.max(39,w*.91),height=Math.max(43,h*.93)
   const px=limit(x-width*.5,0,Math.max(0,innerWidth-width)),py=y-height*.43
   if(id==='train'){
    const sy=Math.min(station,innerHeight*.844)
    b.style.top=sy+'px'
    const hit=b.lastElementChild
    hit.hidden=!canTap
    hit.style.width=width+'px';hit.style.height=height+'px'
    hit.style.transform='translate('+(px-innerWidth*.5)+'px,'+(py-sy)+'px)'
    continue
   }
   b.style.width=width+'px';b.style.height=height+'px'
   b.style.transform='translate3d('+px.toFixed(1)+'px,'+py.toFixed(1)+'px,0)'
  }
 }
 function frame(stage,flakes,burst,w,h,dt,run){
  if(mode==='show'){
   if(!run){
    if(!finale.paused){finale.pause();finishing=true}
   }else{
    if(finishing&&prefs.sound)finale.play().catch(()=>{})
    finishing=false
    if(prefs.sound&&!finale.paused&&!finale.error&&finale.currentTime>.025)time=finale.currentTime
    else time+=dt
    if(time>=20.6||finale.ended&&prefs.sound)finish()
   }
  }else if(run&&!paused&&!(mode==='ride'&&ridePaused)){
   const step=mode==='ride'?Math.min(.1,dt):dt
   time+=step
   if(!prefs.calm)trainTime+=step
   else if(mode==='ride')trainTime+=step*.72
  }
  if(!mode)return
  const show=mode==='show',riding=mode==='ride'
  // As on the build screen, switch renderers only after a sustained
  // slowdown. Some devices emulate WebGL much more slowly than Canvas.
  slowFrames=riding&&run&&!ridePaused&&dt>.15?slowFrames+1:0
  if(!stage.renderer.software&&slowFrames>=5){
   stage.useSoftware();village.lastDraw=-1
  }
  if(riding&&look.returning&&run){
   const f=prefs.calm?0:Math.exp(-dt*5.6)
   look.side*=f;look.down*=f
   if(Math.abs(look.side)+Math.abs(look.down)<.001){
    look.side=look.down=0;look.returning=false
   }
  }
  village.update(stage,flakes,burst,w,h,time,show,prefs.calm,riding?look:null,show&&!prefs.calm?time:trainTime)
  if(!riding&&(last!==village.lastDraw||last===-1)){
   last=village.lastDraw;refresh(village.points)
  }
 }
 function turn(dx,dy){
  if(mode==='show')return
  if(mode==='ride'){
   look.side=limit(look.side-dx,-1.02,1.36)
   look.down=limit(look.down-dy,-.42,.25)
   look.returning=false
   return
  }
  village.yaw=limit(village.yaw+dx,-.51,.51)
  village.pitch=limit(village.pitch+dy,.43,.84)
  last=-1
 }
 function backToBuild(){
  if(mode==='ride'){toggleRide();return}
  if(mode==='show'){finish();return}
  close();back()
 }
 function next(){
  if(mode==='ride')return
  if(mode==='show')finish()
  else if(mode==='complete'){close();again()}
  else if(finished?.size===10)begin()
  else{close();advance()}
 }
 function audioOn(){
  $('whistle').disabled=!prefs.sound
  if(!prefs.sound){halt();return}
  if(mode==='show'&&time<20.3){finale.currentTime=time;finale.play().catch(()=>{})}
 }
 each('villageView',toggleRide)
 each('pauseRide',pauseRide)
 each('whistle',toot)
 each('backFromVillage',backToBuild)
 each('encore',begin);each('skipFinale',finish)
 each('again',()=>{close();again()});each('tourNext',next)
 function toot(){
  if(!prefs.sound)return
  if(!whistle)whistle=new Audio(musicURL('toot.mp3',2.5))
  whistle.currentTime=0;whistle.volume=.73;whistle.play().catch(()=>{})
 }
 return {
  get riding(){return mode==='ride'},
  toggleRide,pauseRide,toot,center(){look.returning=true},
  get active(){return !!mode},get showing(){return mode==='show'},
  reveal,close,frame,turn,halt,back:backToBuild,next,audioOn,
  resetView(){if(mode==='ride')look.returning=true;else village.reset();last=-1},
  visible(){
   if(mode!=='show')return
   if(document.hidden){if(!finale.paused){finishing=true;finale.pause()}}
   else if(finishing&&prefs.sound){finishing=false;finale.play().catch(()=>{})}
  }
 }
}
