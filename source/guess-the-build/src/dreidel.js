// The order matches the four rigid faces of the 3D model.
export const faces=[
 {letter:'נ',name:'Nun',rule:'No change'},
 {letter:'ג',name:'Gimel',rule:'Take all'},
 {letter:'ה',name:'Hey',rule:'Take half'},
 {letter:'ש',name:'Shin',rule:'Put one in'}
]
export const capacity=60
export const namesFrom=text=>text.split(/[,;\r\n]+/).map(x=>x.trim()).filter(Boolean)
export const turnsToTop=index=>(4-index)%4
export class ClassRound {
 constructor(count,names=[]){
  if(!Number.isInteger(count)||count<2||count>capacity||names.length>count)throw RangeError('Invalid class size')
  this.players=Array.from({length:count},(_,i)=>({
   name:names[i]||'Player '+(i+1),coins:10,result:null
  }))
  this.index=0;this.pot=0;this.jar=0
  this.refill()
  this.phase='ready'
 }
 get current(){return this.players[this.index]}
 get next(){return this.players[this.index+1]}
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
  this.phase='landed'
  return player.result
 }
 advance(){
  if(this.phase!=='landed')return
  if(!this.next){this.phase='complete';return}
  this.index++
  this.phase='ready'
  return this.refill()
 }
}
