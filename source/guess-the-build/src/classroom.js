import {faces,turnsToTop,namesFrom,capacity,ClassRound} from './dreidel.js'
import {letters} from './glyphs.js'
const $=id=>document.getElementById(id)
const show=(id,value)=>$(id).hidden=!value
const text=(id,value)=>$(id).textContent=value
const on=(id,fn)=>$(id).onclick=e=>{e.currentTarget.blur();fn()}
const span=(value,css='')=>{
 const node=document.createElement('span')
 node.className=css;node.textContent=value;return node
}
// Reuse the outlines on the physical top so its face matches the key.
function keyTile({letter,name,rule}){
 const tile=span('','faceTile')
 const path=letters[letter].map(points=>'M'+points.map(([x,y])=>x+' '+(-y)).join('L')+'Z').join('')
 tile.innerHTML='<svg viewBox="-.63 -.63 1.26 1.26" aria-hidden="true"><path fill="currentColor" d="'+path+'"/></svg>'
 tile.append(span(letter,'srVillage'),span(name,'faceName'),span(rule,'faceRule'))
 return tile
}
function pile(id,n){
 const el=$(id).querySelector('.coinArt')
 const compact=n>12,cols=n>72?5:n>36?4:3
 const size=compact?96/cols:44
 const rise=compact?Math.min(10,(95-size)/(Math.ceil(n/cols)-1)):11
 el.replaceChildren()
 for(let i=0;i<n;i++){
  const coin=span('','gelt')
  const col=i%cols,row=Math.floor(i/cols)
  coin.style.left=(compact?2+col*size:[31,5,52][col])+'%'
  coin.style.width=size+'%'
  coin.style.bottom=((compact?0:[19,4,1][col])+row*rise)+'%'
  coin.style.zIndex=col*50+row
  el.append(coin)
 }
}
export function createClassroom({begin,exit,prefs,sound,stop}){
 let round=null,elapsed=0,chocolate=false,refilled=false
 const board=$('dreidelBoard'),setup=$('classSetup'),count=$('classSize'),input=$('classNames')
 const scores=$('studentList'),rules=$('classRules')
 const choose=choc=>{
  chocolate=choc
  $('chocPiece').setAttribute('aria-pressed',choc)
  $('goldPiece').setAttribute('aria-pressed',!choc)
 }
 const pieces=n=>chocolate?n===1?'chocolate':'chocolates':n===1?'coin':'coins'
 for(const f of faces){
  $('letterKey').append(keyTile(f));$('ruleLetters').append(keyTile(f))
 }
 on('playDreidel',()=>{setup.showModal();setup.scrollTop=0})
 setup.onclose=()=>{
  input.value='';$('listOption').open=false;validate()
 }
 on('goldPiece',()=>choose(false))
 on('chocPiece',()=>choose(true))
 on('less',()=>{count.stepDown();validate()})
 on('more',()=>{count.stepUp();validate()})
 on('learnDreidel',()=>rules.showModal())
 on('dreidelHelp',()=>rules.showModal())
 function validate(){
  const names=namesFrom(input.value)
  const error=names.length>capacity?'Enter up to '+capacity+' names.':
   names.length>+count.value?'Increase the class size or remove extra names.':''
  show('classError',!!error);text('classError',error)
  $('more').disabled=+count.value>=capacity
  $('less').disabled=+count.value<=2
  return !error
 }
 count.oninput=validate
 input.oninput=()=>{
  const n=namesFrom(input.value).length
  if(n>1)count.value=Math.min(n,capacity)
  validate()
 }
 $('classForm').onsubmit=e=>{
  e.preventDefault()
  if(!validate()||!count.checkValidity())return
  const names=namesFrom(input.value)
  setup.close()
  start(+count.value,names)
  begin()
 }
 function start(n,names){
  round=new ClassRound(n,names)
  refilled=false;elapsed=0
  board.classList.toggle('chocolate',chocolate)
  show('dreidelBoard',true);show('showClass',true);show('dreidelHelp',true)
  paint()
 }
 function resultText(r){
  if(r.fromJar)return 'The class jar puts one in.'
  if(!r.change)return 'Keep your pieces.'
  if(r.change<0)return 'Put one '+pieces(1)+' in the pot.'
  return 'Take '+(round.face===1?'all':'half')+' · '+r.change+' '+pieces(r.change)
 }
 function paint(){
  const p=round.current,result=p.result,total=round.players.length
  const running=round.phase==='spinning',ready=round.phase==='ready'
  const last=!round.next
  board.dataset.phase=round.phase
  text('handLabel',result?p.name:chocolate?'Your gelt':'Your coins')
  text('round','Turn '+(round.index+1)+' of '+total)
  $('steps').replaceChildren()
  const step=document.createElement('i')
  step.style.width=100*(round.index+(result?1:0))/total+'%'
  step.className='done';$('steps').append(step)
  text('spinningName',result?result.name+'!':p.name)
  $('spinningName').dir='auto'
  text('spinningAction',result?resultText(result):running?'Spinning…':refilled?'Everyone added one to the pot.':'Your turn to spin')
  text('nextChild',last?(result?'Everybody had a turn!':'Last turn'):'Up next · '+round.next.name)
  text('potCount',round.pot);text('handCount',p.coins)
  pile('potSide',round.pot);pile('handSide',p.coins)
  for(const [i,tile] of [...$('letterKey').children].entries())tile.classList.toggle('up',!!result&&i===round.face)
  const btn=$('roll')
  btn.disabled=running
  btn.querySelector('span').textContent=ready?'Spin':running?'Spinning…':last?'See results':'Next player'
  btn.querySelector('use').setAttribute('href',ready||running?'#i-spin':last?'#i-class':'#i-next')
  $('stage').setAttribute('aria-label',result?'Dreidel showing '+result.name:'A blue and gold dreidel')
  $('showClass').disabled=running
 }
 function transfer(result){
  if(prefs.calm||(!result.change&&!result.fromJar))return
  const from=$(result.change<0||result.fromJar?'handSide':'potSide').querySelector('.coinArt').getBoundingClientRect()
  const to=$(result.change<0||result.fromJar?'potSide':'handSide').querySelector('.coinArt').getBoundingClientRect()
  const count=Math.min(Math.abs(result.change)||1,6)
  for(let i=0;i<count;i++){
   const chip=span('','gelt movingGelt')
   board.appendChild(chip)
   const x=from.left+from.width*.5,y=from.top+from.height*.44
   const dx=to.left-from.left
   chip.style.left=x+'px';chip.style.top=y+'px'
   const animation=chip.animate([
    {transform:'translate(-50%,-50%) scale(.5)',opacity:0},
    {transform:'translate(calc(-50% + '+dx*.2+'px), -10vh) rotate(75deg)',opacity:1,offset:.22},
    {transform:'translate(calc(-50% + '+dx*.5+'px), -17vh) rotate(180deg)',opacity:1,offset:.5},
    {transform:'translate(calc(-50% + '+dx*.8+'px), -10vh) rotate(285deg)',opacity:1,offset:.78},
    {transform:'translate(calc(-50% + '+dx+'px),-50%) rotate(360deg) scale(.62)',opacity:0}
   ],{duration:715,delay:i*59,fill:'both'})
   animation.onfinish=()=>chip.remove()
  }
 }
 function clearFlight(){for(const c of board.querySelectorAll('.movingGelt'))c.remove()}
 function showScores(){
  if(!round||round.phase==='spinning')return
  const final=round.phase==='complete'
  const winners=round.leaders
  text('listTitle',final?'Everyone played!':'Turn order')
  const top=winners[0].coins
  const summary=winners.length===1?winners[0].name+' wins with '+top+' '+pieces(top)+'!':
   (winners.length===round.players.length?'Everyone':winners.length+' players')+' tied with '+top+' '+pieces(top)+' each!'
  text('listIntro',final?summary:'Turn '+(round.index+1)+' of '+round.players.length+' · '+round.current.name)
  const list=$('classScores')
  list.replaceChildren()
  for(const [i,player] of round.players.entries()){
   const li=document.createElement('li')
   const win=final&&winners.includes(player)
   li.className=win?'leader':!final&&i===round.index?'now':''
   const symbol=player.result?.name||(!final&&i===round.index?'Up now':'Waiting')
   li.append(span(i+1),span(player.name,'childName'),span(win?'Winner':symbol,'facePlayed'),span(player.coins,'childCoins'))
   list.appendChild(li)
  }
  show('newRound',final);show('closeList',!final)
  scores.showModal()
  list.scrollTop=0
  if(!final)list.children[round.index]?.scrollIntoView({block:'nearest'})
 }
 on('showClass',showScores)
 on('repeatClass',()=>{
  scores.close();stop();clearFlight()
  start(round.players.length,round.players.map(p=>p.name))
 })
 on('classHome',()=>{scores.close();close()})
 function close(){
  stop();clearFlight()
  round=null
  $('classScores').replaceChildren()
  for(const id of ['spinningName','spinningAction','nextChild','listIntro','handLabel'])text(id,'')
  for(const id of ['dreidelBoard','showClass','dreidelHelp'])show(id,false)
  exit()
 }
 const leave=$('exitClass')
 leave.onclose=()=>{if(leave.returnValue==='yes')close()}
 function back(){
  if(round.phase==='complete')return close()
  leave.returnValue=''
  leave.showModal()
 }
 function action(){
  if(!round||round.phase==='spinning')return
  if(round.phase==='ready'){
   if(!round.spin())return
   elapsed=0;sound()
  }else{
   clearFlight();stop()
   refilled=round.advance()
   if(round.phase==='complete'){showScores();return}
   elapsed=0
  }
  paint()
 }
 on('roll',action)
 function frame(stage,dt,run){
  const rolling=round.phase==='spinning'
  if(rolling&&run){
   elapsed+=dt
   if(elapsed>=(prefs.calm?.42:2.75)){
    const result=round.land()
    paint();transfer(result)
   }
  }
  const ready=round.phase==='ready',spinning=round.phase==='spinning'
  const t=ready||prefs.calm&&spinning?-1:spinning?elapsed*1.48:4.38
  if(!ready)stage.k.face=turnsToTop(round.face)
  stage.update(t,{table:true,progress:1,reveal:t,active:t<0?'play':'done',travel:1},dt,prefs.calm)
 }
 return {frame,back,action,tap:()=>{if(round?.phase==='ready')action()}}
}
