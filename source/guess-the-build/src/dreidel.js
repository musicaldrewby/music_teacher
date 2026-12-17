// The order matches the four rigid faces of the 3D model.
export const faces=[
 {letter:'נ',name:'Nun',rule:'No change'},
 {letter:'ג',name:'Gimel',rule:'Take all'},
 {letter:'ה',name:'Hey',rule:'Take half'},
 {letter:'ש',name:'Shin',rule:'Put one in'}
]
export const capacity=60
export const teamColors=[
 {name:'Red',base:'#d91b31',light:'#ff6254',shadow:'#790e2e'},
 {name:'Blue',base:'#1562d7',light:'#4caaff',shadow:'#092e81'},
 {name:'Green',base:'#00854e',light:'#47d889',shadow:'#034632'},
 {name:'Yellow',base:'#ffbe08',light:'#ffeb58',shadow:'#a95604'},
 {name:'Purple',base:'#843dd9',light:'#c88bff',shadow:'#491487'},
 {name:'Orange',base:'#f5680d',light:'#ffad47',shadow:'#9b3412'}
]
export const namesFrom=text=>text.split(/[,;\r\n]+/).map(x=>x.trim()).filter(Boolean)
export const turnsToTop=index=>(4-index)%4
export class ClassRound {
 static teams(count=4,rounds=6){
  if(!Number.isInteger(count)||count<2||count>teamColors.length)throw RangeError('Invalid team count')
  if(!Number.isInteger(rounds)||rounds<1||rounds>30)throw RangeError('Invalid number of rounds')
  const game=new ClassRound(count,teamColors.slice(0,count).map(c=>c.name+' Team'))
  game.rounds=rounds
  game.teamMode=true
  return game
 }
 constructor(count,names=[]){
  if(!Number.isInteger(count)||count<2||count>capacity||names.length>count)throw RangeError('Invalid class size')
  this.players=Array.from({length:count},(_,i)=>({
   name:names[i]||'Player '+(i+1),coins:10,result:null,spins:0
  }))
  this.index=0;this.pot=0;this.jar=0
  this.teamMode=false;this.roundNumber=1;this.rounds=1;this.spins=0
  this.refill()
  this.phase='ready'
 }
 get current(){return this.players[this.index]}
 get next(){
  if(this.phase==='complete')return
  return this.players[this.index+1]||(this.roundNumber<this.rounds?this.players[0]:undefined)
 }
 get totalTurns(){return this.players.length*this.rounds}
 finish(){
  if(this.phase==='complete')return
  if(this.phase==='spinning')this.land()
  this.phase='complete'
 }
 get leaders(){
  const best=Math.max(...this.players.map(p=>p.coins))
  return this.players.filter(p=>p.coins===best)
 }
 contribute(player){
  // A piece from the class jar keeps a child with an empty hand in play.
  if(player.coins)player.coins--
  else this.jar++
  this.pot++
 }
 refill(){
  if(this.pot!==0)return false
  for(const player of this.players)this.contribute(player)
  return true
 }
 spin(random=Math.random){
  if(this.phase!=='ready')return false
  this.face=Math.floor(random()*faces.length)
  this.phase='spinning'
  return true
 }
 land(){
  if(this.phase!=='spinning')return
  const player=this.current,before=player.coins
  let amount=0
  if(this.face===1)amount=this.pot
  if(this.face===2)amount=Math.ceil(this.pot/2)
  if(this.face===3)this.contribute(player)
  this.pot-=amount;player.coins+=amount
  player.result={...faces[this.face],change:player.coins-before,fromJar:this.face===3&&before===0}
  this.spins++;player.spins++
  this.phase='landed'
  return player.result
 }
 advance(){
  if(this.phase!=='landed')return
  if(!this.next){this.finish();return}
  this.index=(this.index+1)%this.players.length
  if(!this.index)this.roundNumber++
  this.current.result=null
  this.phase='ready'
  return this.refill()
 }
}
