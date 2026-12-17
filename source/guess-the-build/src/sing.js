import {originals,movements,instrumentals,phrases,suggested} from './verses.js'
import {guides,coverArt} from './listening.js'
const $=id=>document.getElementById(id)
const el=(tag,cls)=>{const item=document.createElement(tag);if(cls)item.className=cls;return item}
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const subtitle=track=>track.composer==='Traditional'&&track.performer||track.composer||track.performer||''
const icon=name=>'<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>'
// The downloaded edition holds its audio in an inert bank. Decode just the
// selected performance and release that local resource when the song changes.
let blobs
export function musicURL(file,seconds,revision){
 const embedded=$('music-bank')
 if(!embedded)return 'music/'+file+'?duration='+Math.round(seconds*1000)+(revision?'&v='+revision:'')
 if(!blobs){blobs=JSON.parse(embedded.textContent);embedded.textContent=''}
 const data=atob(blobs[file]),bytes=new Uint8Array(data.length)
 for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i)
 return URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}))
}
function setLyrics(row,words,syllables=false){
 row.replaceChildren()
 for(let i=0;i<words.length;i++){
  const item=el('span')
  const [text,,,boundary]=words[i]
  if(syllables&&boundary){
   item.className='syllables'
   const a=el('span'),b=el('span')
   a.textContent=text.slice(0,boundary.index);b.textContent=text.slice(boundary.index)
   item.append(a,b)
  }else item.textContent=text
  if(i)row.append(' ')
  row.append(item)
 }
}
export function createSinger({prefs,save,stage,advance,allowNext,preview}){
 const player=$('track'),book=$('songbook'), app=$('app')
 const guide=$('guide')
 const now=$('wordsNow'),next=$('wordsNext'),seek=$('seek')
 let song,rows=[],row=-1,word=-1,lead='',currentUrl='',active=false,rememberPlay=false,repeat=false
 let buffering=null
 let playToken=0,loadAt=0,wasPlaying=false,drag=false,done=false,cacheTime=-1
 const btns=new Map()
 const click=(id,fn)=>$(id).onclick=e=>{e.currentTarget.blur();fn()}
 function notice(msg){
  for(const node of [$('playerNotice'),$('guideNotice')]){
   node.textContent=msg;node.hidden=!msg
  }
 }
 const speeds=[1,.9,.8,1.1]
 if(!speeds.includes(prefs.songSpeed))prefs.songSpeed=1
 function fit(){
  if(!active||!rows.length)return
  const limit=$('lyricStage').clientWidth*.975
  for(let node of [now,next]){
   node.style.fontSize=''
   node.style.whiteSpace='nowrap'
   node.style.width='max-content'
   node.style.maxWidth='none'
   let size=parseFloat(getComputedStyle(node).fontSize)
   let needed=node.getBoundingClientRect().width
   let single=Math.min(size,size*limit/Math.max(1,needed))
   if(window.innerWidth<650&&single<(node===now?23:18)&&window.innerHeight>540){
    node.style.whiteSpace='normal'
    node.style.maxWidth=limit+'px'
    node.style.textWrap='balance'
    single=Math.min(size,single*1.67,window.innerHeight*(node===now?.045:.035))
   }
   node.style.fontSize=single+'px'
  }
 }
 function paintLyrics(t){
  // Audio time, including hardware pauses and seeking, is the only lyric clock.
  let idx=0
  const at=t+(song.cueLead??.048)
  while(idx+1<rows.length&&at>=rows[idx+1][0][1])idx++
  if(row!==idx){
   row=idx;word=-2
   setLyrics(now,rows[idx],true);setLyrics(next,rows[idx+1]||[])
   next.style.visibility=idx+1===rows.length?'hidden':'visible'
   fit()
  }
  let current=-1
  for(let i=0;i<rows[row].length;i++){
   const [,start,release]=rows[row][i]
   if(at>=start)current=release&&t>=release?-1:i
  }
  if(done||t>song.secs-1.23)current=-1
  if(current!==word){
   now.children[word]?.classList.remove('on')
   now.children[current]?.classList.add('on')
   word=current
  }
  const unit=now.children[current]
  if(unit?.classList.contains('syllables')){
   const last=at>=rows[row][current][3].at
   if(unit.classList.contains('second')!==last)unit.classList.toggle('second',last)
  }
  // Keep the count on the accompaniment's beat for eighth-note pickups.
  const onset=rows[0][0][1]
  const inBeats=(onset-.12)/song.pulse
  const downbeat=.12+Math.ceil(inBeats-.001)*song.pulse
  const beats=at>=onset?0:Math.ceil((downbeat-t)/song.pulse)
  const cue=(done||beats<=0)?'':beats>song.count?'music':String(beats)
  if(cue!==lead){
   lead=cue;$('leadIn').hidden=!cue
   $('leadIn').innerHTML=cue==='music'?icon('music'):cue
  }
 }
 function paint(){
  if(!active)return
  const t=loadAt||player.currentTime||0
  if(!song.instrumental)paintLyrics(t)
  if(!drag){
   seek.value=t
   seek.style.setProperty('--progress',(100*t/song.secs)+'%')
  }
  if(cacheTime!==Math.floor(t)){
   cacheTime=Math.floor(t);$('elapsed').textContent=fmt(t)
   if(guide.open)$('guideElapsed').textContent=fmt(t)
   seek.setAttribute('aria-valuetext',fmt(t)+' of '+fmt(song.secs))
  }
 }
 function playingNow(){return buffering?buffering.resume:!player.paused&&!player.ended}
 function status(){
  const playing=playingNow()
  const label=playing?'Pause':done?'Replay':'Play'
  const symbol='#i-'+(playing?'pause':done?'replay':'play')
  $('playSong').setAttribute('aria-label',label)
  $('playSong').querySelector('span').textContent=label
  $('playSong').querySelector('use').setAttribute('href',symbol)
  if(song.instrumental){
   const resume=!playing&&!done&&(loadAt||player.currentTime)>0
   $('guideStart').querySelector('span').textContent=(resume?'Resume':label)+' music'
   $('guideStart').querySelector('use').setAttribute('href',symbol)
  }
  $('repeatSong').setAttribute('aria-pressed',repeat)
  $('repeatSong').title=repeat?'Stop repeating':'Repeat song'
  $('speed').textContent=prefs.songSpeed+'×'
  $('speed').title='Singing speed '+$('speed').textContent
 }
 function setRate(){
  player.preservesPitch=true;player.webkitPreservesPitch=true
  player.playbackRate=song.instrumental?1:prefs.songSpeed
 }
 // Some hosts stream an MP3 without byte ranges. Keep instant playback
 // for the first listen. On the first seek, give the browser a seekable
 // local copy of just this track, just as in the downloaded edition.
 async function bufferForSeek(){
  const job={resume:playingNow(),controller:new AbortController()}
  buffering=job;playToken++;player.pause()
  const message=setTimeout(()=>{if(buffering===job)notice('Loading audio…')},450)
  try{
   const response=await fetch(currentUrl,{signal:job.controller.signal,cache:'force-cache'})
   if(!response.ok)throw Error('Audio unavailable')
   const data=await response.blob()
   if(buffering!==job)return
   currentUrl=URL.createObjectURL(data)
   buffering=null;notice('')
   player.src=currentUrl;player.load();setRate()
   if(job.resume)play()
   else status()
  }catch{
   if(buffering!==job)return
   buffering=null;loadAt=0;status();paint()
   notice('Couldn’t jump to that point. Try moving the playhead again.')
  }finally{clearTimeout(message)}
 }
 function release(){
  buffering?.controller.abort();buffering=null
  player.pause()
  if(currentUrl.startsWith('blob:'))URL.revokeObjectURL(currentUrl)
  currentUrl=''
 }
 function prepare(t=0){
  playToken++;release()
  const file=song.slug+(song.instrumental||prefs.mix==='classic'?'':'-ensemble')+'.mp3'
  currentUrl=musicURL(file,song.secs,song.audioRevision)
  loadAt=t
  if(t&&!currentUrl.startsWith('blob:')){
   player.removeAttribute('src');player.load()
   bufferForSeek()
  }else{
   player.src=currentUrl;player.load();setRate()
  }
  seek.max=song.secs
  $('length').textContent=fmt(song.secs)
  row=-1;word=-1;cacheTime=-1;lead='--';done=false;drag=false
  status();paint()
 }
 async function play(){
  if(!active)return
  if(player.error&&!buffering)prepare(player.currentTime||0)
  if(buffering){buffering.resume=true;status();return}
  if(player.ended||done){player.currentTime=0;done=false;row=-1}
  const token=++playToken
  notice('');setRate()
  try{
   await player.play()
   if(!active||token!==playToken)return
   status();paint()
  }catch(e){
   if(token!==playToken||!active||e.name==='AbortError')return
   status()
   notice(e.name==='NotAllowedError'?'Press Play to begin the song.':'Couldn’t load the song. Press Play to retry.')
  }
 }
 function pause(){if(buffering)buffering.resume=false;playToken++;player.pause();status()}
 function toggle(){playingNow()?pause():play()}
 function showGuide(){
  const info=song?.instrumental&&guides[song.slug]
  if(!active||!info||guide.open)return
  // The guide shares the current player. Opening and closing it preserve
  // playback, even when the teacher has already paused the piece.
  guide.dataset.track=song.slug
  $('guideTitle').textContent=song.title
  $('guideComposer').textContent=info.byline||song.composer
  $('guidePlayers').textContent=song.performer
  $('guideElapsed').textContent=fmt(loadAt||player.currentTime||0)
  $('guideTime').textContent=fmt(song.secs)
  $('guideTime').dateTime='PT'+Math.floor(song.secs)+'S'
  $('guideStory').textContent=info.story
  $('guideArt').innerHTML=coverArt(song.slug)
  status()
  guide.showModal()
  guide.scrollTop=0
 }
 function close(){
  if(!active)return
  if(guide.open)guide.close()
  active=false;playToken++;rememberPlay=false;repeat=false
  release();player.removeAttribute('src');player.load()
  $('singalong').hidden=true;$('exitSong').hidden=true
  app.classList.remove('singing','listening')
  delete app.dataset.piece
  stage().singing=false;stage().listening=false;preview(null);stage().resize()
  notice('')
 }
 function open(track){
  if(!track)return
  if(book.open){rememberPlay=false;book.close()}
  const listening=!!track.instrumental
  const hasMovements=movements.includes(track)
  const changingMovement=active&&hasMovements&&movements.includes(song)
  song=track;rows=phrases(song);repeat=false;active=true
  app.classList.add('singing')
  app.classList.toggle('listening',listening)
  if(listening)app.dataset.piece=track.id
  else delete app.dataset.piece
  $('singalong').setAttribute('aria-label',listening?'Listen to '+track.title:'Sing along')
  $('songTitle').textContent=hasMovements?'The Nutcracker':song.title
  $('songTune').textContent=subtitle(track)
  $('movements').hidden=!hasMovements
  $('lyricStage').hidden=listening
  $('leadIn').hidden=true
  $('speed').hidden=listening
  $('aboutPiece').hidden=!(listening&&guides[track.slug])
  if(listening){
   now.replaceChildren();next.replaceChildren()
   for(const b of $('movements').children)b.setAttribute('aria-pressed',b.dataset.movement===track.id)
  }
  $('singalong').hidden=false;$('exitSong').hidden=false
  $('singNext').hidden=!allowNext()
  $('singNext').querySelector('span').textContent=$('next').lastElementChild.textContent
  stage().singing=!listening;stage().listening=listening
  if(!changingMovement)preview(track)
  stage().resize()
  prepare()
  play()
  if(listening&&prefs.showIntros&&guides[track.slug])showGuide()
 }
 function songList(items,container){
  for(const item of items){
   const b=el('button'),label=el('span'),dur=el('time')
   label.textContent=item.title
   if(item.instrumental){
    const credit=el('small')
    credit.textContent=movements.includes(item)?'The Nutcracker · Tchaikovsky':subtitle(item)
    label.append(credit)
   }
   b.innerHTML=icon('play')
   dur.textContent=fmt(item.secs)
   b.append(label,dur);btns.set(item.id,b)
   b.setAttribute('aria-label',(item.instrumental?'Play ':'Sing ')+item.title)
   b.onclick=()=>open(item)
   $(container).append(b)
  }
 }
 function showMix(){
  for(const id of ['classic','ensemble'])$(id).setAttribute('aria-pressed',prefs.mix===id)
  $('mixNote').textContent=prefs.mix==='classic'?'Original piano accompaniment with a clear marimba melody.':'Piano and marimba with strings, bass and light percussion arranged for each song.'
 }
 function chooseMix(mix){
  if(prefs.mix===mix)return
  prefs.mix=mix;showMix();save()
  if(active&&!song.instrumental)prepare(done?0:loadAt||player.currentTime||0)
 }
 function openBook(){
  rememberPlay=active&&playingNow()&&!done
  if(active)pause()
  for(const [id,b] of btns)b.classList.toggle('picked',active&&song.id===id)
  showMix();book.showModal();book.querySelector('.libraryGrid').scrollTop=0
 }
 book.onclose=()=>{if(rememberPlay&&active)play();rememberPlay=false}
 songList(originals,'standards');songList(instrumentals,'listeningList')
 for(const item of movements){
  const b=el('button')
  b.textContent=item.title;b.dataset.movement=item.id
  b.onclick=()=>{
   b.blur()
   if(item!==song)open(item)
   else if(player.paused)play()
  }
  $('movements').append(b)
 }
 click('openBook',openBook)
 click('ensemble',()=>chooseMix('ensemble'));click('classic',()=>chooseMix('classic'))
 click('playSong',toggle)
 click('aboutPiece',showGuide)
 $('guideStart').onclick=toggle
 click('rewind',()=>{loadAt=0;player.currentTime=0;row=-1;play()})
 click('speed',()=>{prefs.songSpeed=speeds[(speeds.indexOf(prefs.songSpeed)+1)%speeds.length];setRate();status();save()})
 click('repeatSong',()=>{repeat=!repeat;status()})
 click('exitSong',close)
 click('singNext',()=>{close();advance()})
 seek.onpointerdown=()=>{drag=true;wasPlaying=playingNow();if(wasPlaying)pause()}
 seek.oninput=()=>{
  const pos=+seek.value;done=false
  loadAt=pos
  if(!buffering){
   if(pos&&!currentUrl.startsWith('blob:'))bufferForSeek()
   else if(player.readyState){player.currentTime=pos;loadAt=0}
  }
  seek.style.setProperty('--progress',(100*pos/song.secs)+'%')
  paint()
 }
 const drop=()=>{if(!drag)return;drag=false;if(wasPlaying)play();else status()}
 seek.onchange=drop;seek.onpointerup=drop;seek.onpointercancel=drop;seek.onblur=drop
 player.onloadedmetadata=()=>{
  if(!active||buffering)return
  if(loadAt){player.currentTime=Math.min(loadAt,player.duration||song.secs);loadAt=0}
  setRate();paint()
 }
 player.onplay=player.onpause=player.onseeked=()=>{if(active){status();paint()}}
 player.onplaying=()=>{if(active){notice('');status()}}
 player.onended=()=>{
  if(!active||!player.ended)return
  done=true;status();paint()
  if(repeat)play()
 }
 player.onerror=()=>{if(active&&currentUrl&&player.error)notice('Couldn’t load the song. Press Play to retry.')}
 return {open,close,fit,paint,toggle,openBook,get active(){return active},match:id=>suggested(id)}
}
