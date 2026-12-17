import {faces,turnsToTop,namesFrom,capacity,ClassRound,teamColors} from './dreidel.js'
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
 if(el.childElementCount===n)return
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
function colorTeam(node,i){
 const c=teamColors[i]
 for(const key of ['base','light','shadow'])node.style.setProperty('--'+key,c[key])
 node.dataset.team=c.name
}
function makeTeams(game){
 const root=$('teamPlaces')
 root.replaceChildren()
 const n=game.players.length
 for(let i=0;i<n;i++){
  const team=document.createElement('div')
  const count=Math.ceil((n-i%2)/2)
  team.className='teamSeat '+(i%2?'right':'left')
  team.id='team'+i
  team.setAttribute('role','listitem')
  colorTeam(team,i)
  team.style.setProperty('--row',count===1?0:2*Math.floor(i/2)/(count-1)-1)
  team.dataset.rows=count
  team.innerHTML='<div class="beam"></div><div class="coinArt" aria-hidden="true"></div><div class="teamBase"><span></span><strong></strong></div>'
  const label=team.querySelector('span')
  label.append(teamColors[i].name,span(' Team','teamWord'))
  root.append(team)
 }
}
function updateTeams(game){
 const final=game.phase==='complete'
 for(const [i,p] of game.players.entries()){
  const el=$('team'+i),active=final?game.leaders.includes(p):i===game.index
  el.classList.toggle('lit',active)
  el.setAttribute('aria-current',active?'true':'false')
  el.querySelector('strong').textContent=p.coins
  el.setAttribute('aria-label',p.name+', '+p.coins+' pieces'+(active?(final?', winner':', current turn'):''))
  pile(el.id,p.coins)
 }
}
export function createClassroom({begin,exit,prefs,sound,stop,cheer}){
 let round=null,elapsed=0,chocolate=false,refilled=false
 const board=$('dreidelBoard'),setup=$('classSetup'),count=$('classSize'),input=$('classNames')
 const scores=$('studentList'),rules=$('classRules')
 const rounds=$('rounds'),finish=$('finishTeams')
 let teamMode=true,teamCount=4
 const teamButtons=[...$('teamCount').querySelectorAll('button')]
 function teamSettings(){
  for(const btn of teamButtons)btn.setAttribute('aria-pressed',+btn.textContent===teamCount)
  const n=+rounds.value
  $('fewerRounds').disabled=n<=1
  $('moreRounds').disabled=n>=30
  text('spinTotal',rounds.validity.valid?teamCount*n+' spins · One per team each round':'Choose 1 to 30 rounds.')
 }
 function setMode(teams){
  teamMode=teams
  show('teamSetup',teams);show('individualSetup',!teams)
  count.disabled=teams;rounds.disabled=!teams
  $('teamMode').setAttribute('aria-pressed',teams)
  $('individualMode').setAttribute('aria-pressed',!teams)
  $('startClass').querySelector('span').textContent=teams?'Start game':'Start round'
  text('openingRule',teams?'Each team gets 10 pieces and puts one in the pot. One student per team spins each round. Send a new student for the next round.':'Each player starts with 10 pieces and puts one in the pot. Everyone spins once.')
  text('endingRule','Round up when you take half. '+(teams?'The team with the most pieces at the end wins.':'Whoever has the most pieces wins.')+' Ties count!')
  validate();teamSettings()
 }
 on('teamMode',()=>setMode(true))
 on('individualMode',()=>setMode(false))
 for(const b of teamButtons)b.onclick=()=>{teamCount=+b.textContent;teamSettings()}
 on('fewerRounds',()=>{rounds.stepDown();teamSettings()})
 on('moreRounds',()=>{rounds.stepUp();teamSettings()})
 rounds.oninput=teamSettings
 setMode(true)
 const choose=choc=>{
  chocolate=choc
  $('chocPiece').setAttribute('aria-pressed',choc)
  $('goldPiece').setAttribute('aria-pressed',!choc)
 }
 const pieces=n=>chocolate?n===1?'chocolate':'chocolates':n===1?'coin':'coins'
 for(const f of faces){
  $('letterKey').append(keyTile(f));$('ruleLetters').append(keyTile(f))
 }
 on('playDreidel',()=>{setMode(true);setup.showModal();setup.scrollTop=0})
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
  const names=teamMode?[]:namesFrom(input.value)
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
  if(!validate()||!$('classForm').checkValidity())return
  const game=teamMode?ClassRound.teams(teamCount,+rounds.value):new ClassRound(+count.value,namesFrom(input.value))
  setup.close()
  start(game)
  begin()
 }
 function start(game){
  round=game
  $('app').classList.toggle('teamGame',round.teamMode)
  board.dataset.count=round.players.length
  show('handSide',!round.teamMode);show('teamPlaces',round.teamMode)
  show('endTeams',round.teamMode)
  text('potLabel',teamMode?'Pot':'Class pot')
  if(round.teamMode)makeTeams(round)
  text('exitClassTitle',teamMode?'Return to the title?':'End this round?')
  $('exitClass').querySelector('p').textContent=teamMode?'This clears the team scores. Use End game to see the results first.':'Returning to the title clears this class and its scores.'
  $('exitClass').querySelector('[value="yes"]').textContent=teamMode?'Leave game':'End game'
  refilled=false;elapsed=0
  board.classList.toggle('chocolate',chocolate)
  show('dreidelBoard',true);show('showClass',true);show('dreidelHelp',true)
  paint()
  if(teamMode)ante()
 }
 function resultText(r){
  if(r.fromJar)return 'The class jar puts one in.'
  if(teamMode){
   const name=round.current.name
   if(!r.change)return name+' keeps its pieces.'
   if(r.change<0)return name+' puts in 1 '+pieces(1)
   return name+' takes '+r.change+' '+pieces(r.change)
  }
  if(!r.change)return 'Keep your pieces.'
  if(r.change<0)return 'Put one '+pieces(1)+' in the pot.'
  return 'Take '+(round.face===1?'all':'half')+' · '+r.change+' '+pieces(r.change)
 }
 function paint(){
  const p=round.current,result=p.result,total=round.players.length
  const running=round.phase==='spinning',ready=round.phase==='ready'
  const final=round.phase==='complete'
  const last=!round.next
  const boundary=!last&&round.index+1===total
  board.dataset.phase=round.phase
  text('handLabel',result?p.name:chocolate?'Your gelt':'Your coins')
  text('round',teamMode?'Round '+round.roundNumber+' of '+round.rounds:'Turn '+(round.index+1)+' of '+total)
  $('steps').replaceChildren()
  const step=document.createElement('i')
  step.style.width=100*round.spins/round.totalTurns+'%'
  step.className='done';$('steps').append(step)
  text('spinningName',result?result.name+'!':p.name)
  $('spinningName').dir='auto'
  const prompt=teamMode?(round.roundNumber===1?'Choose a player to spin':'Choose a new player to spin'):'Your turn to spin'
  text('spinningAction',result?resultText(result):running?'Spinning…':refilled&&!teamMode?'Everyone added one to the pot.':prompt)
  const next=last?(result?(teamMode?'Final spin complete!':'Everybody had a turn!'):'Last turn'):
   boundary&&result?'Switch players · '+round.next.name+' goes first':'Up next · '+round.next.name
  text('nextChild',final&&teamMode?'Game over':next)
  if(teamMode){
   updateTeams(round)
   colorTeam(board,round.index)
   board.classList.toggle('gimel',!!result&&round.face===1&&!final)
  }
  text('potCount',round.pot);text('handCount',p.coins)
  pile('potSide',round.pot);if(!teamMode)pile('handSide',p.coins)
  for(const [i,tile] of [...$('letterKey').children].entries())tile.classList.toggle('up',!!result&&i===round.face)
  const btn=$('roll')
  btn.disabled=running
  btn.querySelector('span').textContent=final?'See results':ready?'Spin':running?'Spinning…':last?'See results':boundary?'Next round':teamMode?'Next team':'Next player'
  btn.querySelector('use').setAttribute('href',ready||running?'#i-spin':last?'#i-class':'#i-next')
  $('stage').setAttribute('aria-label',result?'Dreidel showing '+result.name:'A blue and gold dreidel')
  $('showClass').disabled=running
  show('endTeams',teamMode&&!final)
 }
 function flyCoins(fromID,toID,n,delay=0){
  if(prefs.calm||!n)return
  const center=id=>{
   const r=$(id).querySelector('.coinArt').getBoundingClientRect()
   return [r.left+r.width/2,r.top+r.height/2]
  }
  const [x,y]=center(fromID),[tx,ty]=center(toID)
  const count=Math.min(n,10)
  for(let i=0;i<count;i++){
   const chip=span('','gelt movingGelt')
   board.appendChild(chip)
   chip.style.left=x+'px';chip.style.top=y+'px'
   const height=Math.min(y,ty)*.38
   const path=Array.from({length:13},(_,j)=>{
    const u=j/12,dx=(tx-x)*u,dy=(ty-y)*u-height*4*u*(1-u)
    return {transform:'translate(-50%,-50%) translate('+dx+'px,'+dy+'px) rotate('+Math.round(u*360)+'deg)',opacity:j===0||j===12?0:1}
   })
   const animation=chip.animate(path,{duration:670,delay:delay+i*60,fill:'both'})
   animation.onfinish=()=>chip.remove()
  }
 }
 function ante(){
  round.players.forEach((p,i)=>flyCoins('team'+i,'potSide',1,i*56))
 }
 function transfer(result){
  const id=teamMode?'team'+round.index:'handSide'
  if(result.change>0)flyCoins('potSide',id,result.change)
  else if(result.change<0)flyCoins(id,'potSide',1)
  if(round.face===1)cheer(false)
 }
 function clearFlight(){for(const c of board.querySelectorAll('.movingGelt'))c.remove()}
 function winnerBurst(){
  const scene=$('winnerScene')
  for(const bit of scene.querySelectorAll('.ribbonBit'))bit.remove()
  if(prefs.calm)return
  const colors=round.leaders.map(p=>teamColors[round.players.indexOf(p)].light)
  colors.push('#ffd626','#ff8e18','#41ceff','#e82f54')
  for(let i=0;i<62;i++){
   const bit=span('','ribbonBit')
   scene.append(bit)
   bit.style.background=colors[i%colors.length]
   const side=i%2?1:-1
   const x=side*(36+Math.random()*scene.clientWidth*.43)
   const v=80+Math.random()*92
   const path=Array.from({length:17},(_,j)=>{
    const f=j/16
    return {transform:'translate('+x*f+'px,'+(245*f*f-v*f*2)+'px) rotate('+(f*side*675)+'deg) scaleY('+Math.cos(f*18+i)+')',opacity:Math.min(1,(1-f)*3)}
   })
   const anim=bit.animate(path,{duration:1450+i%8*80,delay:i*6,fill:'both'})
   anim.onfinish=()=>bit.remove()
  }
 }
 function showScores(){
  if(!round||round.phase==='spinning')return
  const final=round.phase==='complete'
  const winners=round.leaders
  const winner=winners.length===1?winners[0].name:''
  const top=winners[0].coins
  const summary=winner?winner+' wins with '+top+' '+pieces(top)+'!':
   (winners.length===round.players.length?'Everyone':winners.length+(teamMode?' teams':' players'))+' tied with '+top+' '+pieces(top)+' each!'
  const teamTitle=winner?winner+' wins!':winners.length===round.players.length?'Everyone tied!':'It’s a tie!'
  const heading=teamMode?(final?teamTitle:'Team scores'):(final?'Everyone played!':'Turn order')
  text('listTitle',heading)
  const teamSummary=top+' '+pieces(top)+(winner?'':' each')+' · '+round.spins+' '+(round.spins===1?'spin':'spins')+' played'
  text('listIntro',final?(teamMode?teamSummary:summary):$('round').textContent+' · '+round.current.name)
  scores.classList.toggle('teamResults',teamMode)
  scores.classList.toggle('celebrating',teamMode&&final)
  show('winnerScene',teamMode&&final)
  const list=$('classScores')
  list.replaceChildren()
  for(const [i,player] of round.players.entries()){
   const li=document.createElement('li')
   const win=final&&winners.includes(player)
   li.className=win?'leader':!final&&i===round.index?'now':''
   if(teamMode)colorTeam(li,i)
   const plays=player.spins+' '+(player.spins===1?'spin':'spins')
   const symbol=teamMode?plays:player.result?.name||(!final&&i===round.index?'Up now':'Waiting')
   li.append(span(i+1),span(player.name,'childName'),span(win?'Winner':symbol,'facePlayed'),span(player.coins,'childCoins'))
   list.appendChild(li)
  }
  show('newRound',final);show('closeList',!final)
  scores.showModal()
  if(final&&teamMode){winnerBurst();cheer(true)}
  list.scrollTop=0
  if(!final)list.children[round.index]?.scrollIntoView({block:'nearest'})
 }
 on('showClass',showScores)
 on('repeatClass',()=>{
  scores.close();stop();clearFlight()
  start(teamMode?ClassRound.teams(round.players.length,round.rounds):
   new ClassRound(round.players.length,round.players.map(p=>p.name)))
 })
 on('classHome',()=>{scores.close();close()})
 function close(){
  stop();clearFlight()
  round=null
  $('app').classList.remove('teamGame')
  $('teamPlaces').replaceChildren()
  board.classList.remove('gimel')
  show('endTeams',false)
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
 on('endTeams',()=>{
  finish.returnValue=''
  text('finishNote',round.phase==='spinning'?'Count this spin and show the team results?':'Show the results using the scores so far?')
  finish.showModal()
 })
 finish.onclose=()=>{
  if(finish.returnValue!=='yes'||!round)return
  clearFlight();stop()
  round.finish()
  paint();showScores()
 }
 function action(){
  if(!round||round.phase==='spinning')return
  if(round.phase==='ready'){
   if(!round.spin())return
   elapsed=0;sound()
  }else{
   clearFlight();stop()
   refilled=round.advance()
   if(round.phase==='complete'){paint();showScores();return}
   elapsed=0
  }
  paint()
  if(round.phase==='ready'&&teamMode&&refilled)ante()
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
  const ready=round.phase==='ready'||round.phase==='complete'&&!round.current.result,spinning=round.phase==='spinning'
  const t=ready||prefs.calm&&spinning?-1:spinning?elapsed*1.48:4.38
  if(!ready)stage.k.face=turnsToTop(round.face)
  stage.update(t,{table:true,teams:teamMode,progress:1,reveal:t,active:t<0?'play':'done',travel:1},dt,prefs.calm)
 }
 return {frame,back,action,tap:()=>{if(round?.phase==='ready')action()}}
}
