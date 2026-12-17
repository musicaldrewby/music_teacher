import assert from 'node:assert/strict'
import {ClassRound,faces,turnsToTop,capacity,namesFrom} from '../src/dreidel.js'
import {dreidel} from '../src/models.js'
import {performance as pose} from '../src/perform.js'
import {Vector3,Quaternion,Euler} from 'three'
assert.deepEqual(namesFrom(' A , B\nC; D\r\n'),['A','B','C','D'])
for(const n of [0,1,capacity+1,2.5,NaN])assert.throws(()=>new ClassRound(n))
const expected=[5,0,2,6]
for(let i=0;i<4;i++){
 const game=new ClassRound(5),k=dreidel()
 assert.equal(game.pot,5)
 assert(game.spin(()=>(i+.5)/4))
 assert.equal(game.spin(),false)
 game.advance();assert.equal(game.index,0)
 k.face=turnsToTop(game.face)
 let up
 for(const p of k.parts.filter(p=>p.geo[0].type==='glyph')){
  const pt={p,index:1},pos=new Vector3(...p.at),rot=new Quaternion().setFromEuler(new Euler(...p.rot))
  pose(k,pt,4.38,pos,rot)
  const normal=new Vector3(0,0,1).applyQuaternion(rot)
  if(normal.y>.999)up=p.geo[0].args[0]
 }
 const result=game.land()
 assert.equal(result.letter,up)
 assert.equal(result.change,[0,5,3,-1][i])
 assert.equal(game.pot,expected[i])
 assert.equal(game.land(),undefined)
 game.advance()
 assert.equal(game.index,1)
 assert.equal(game.pot,expected[i]||5)
}
for(let n=2;n<=capacity;n++)for(let seed=0;seed<16;seed++){
 const game=new ClassRound(n)
 let t=seed
 for(let turn=0;turn<n;turn++){
  assert.equal(game.phase,'ready')
  assert.equal(game.index,turn)
  assert.equal(game.current.result,null)
  assert(game.pot>0)
  const choice=seed<4?seed:(t=(t*1664525+1013904223)>>>0)>>>30
  game.spin(()=>(choice+.12)/4)
  const result=game.land()
  assert.equal(result.letter,faces[choice].letter)
  game.advance()
  assert.equal(game.players.reduce((a,p)=>a+p.coins,game.pot),n*10+game.jar)
  assert(game.players.every(p=>p.coins>=0))
 }
 assert.equal(game.phase,'complete')
 assert.equal(game.spin(),false)
 assert(game.players.every(p=>p.result))
 assert(game.leaders.length)
 if(!seed)assert.equal(game.leaders.length,n)
}
console.log('All four face normals match their payouts. Every student spun once in 944 class rotations, including ties and jar refills.')

for(const args of [[1,6],[7,6],[2.5,1],[2,0],[2,31],[2,1.25]]){
 assert.throws(()=>ClassRound.teams(...args))
}
const def=ClassRound.teams()
assert.equal(def.totalTurns,24)
assert.deepEqual(def.players.map(p=>p.name),['Red Team','Blue Team','Green Team','Yellow Team'])
assert.deepEqual(def.players.map(p=>p.coins),[9,9,9,9])
assert.equal(def.pot,4)
let rotations=0
for(let n=2;n<=6;n++)for(let limit=1;limit<=30;limit++)for(let seed=0;seed<7;seed++){
 const game=ClassRound.teams(n,limit)
 for(let i=0;i<n*limit;i++){
  const which=seed<4?seed:(seed+i*3)%4
  assert.equal(game.index,i%n)
  assert.equal(game.roundNumber,1+Math.floor(i/n))
  assert.equal(game.current.result,null)
  assert.equal(game.current.spins,game.roundNumber-1)
  assert.equal(game.next,i+1===game.totalTurns?undefined:game.players[(i+1)%n])
  assert(game.spin(()=>(which+.5)/4))
  assert.equal(game.spin(),false)
  const result=game.land()
  assert.equal(result.letter,faces[which].letter)
  assert.equal(game.land(),undefined)
  const balances=game.players.map(p=>p.coins)
  const refill=game.pot===0&&!!game.next
  game.advance()
  assert.deepEqual(game.players.map(p=>p.coins),balances.map(v=>refill?Math.max(0,v-1):v))
  assert.equal(game.players.reduce((a,p)=>a+p.coins,game.pot),n*10+game.jar)
  assert.equal(game.spins,i+1)
 }
 assert.equal(game.phase,'complete')
 assert(game.players.every(p=>p.spins===limit))
 assert.equal(game.spin(),false)
 if(seed===0)assert.equal(game.leaders.length,n)
 rotations++
}
for(const phase of ['ready','spinning','landed']){
 const early=ClassRound.teams()
 if(phase!=='ready')early.spin(()=>.31)
 if(phase==='landed')early.land()
 early.finish();early.finish();early.advance()
 assert.equal(early.phase,'complete')
 assert.equal(early.spins,phase==='ready'?0:1)
 assert.equal(early.current.coins,phase==='ready'?9:13)
 assert.equal(early.next,undefined)
 assert.equal(early.spin(),false)
}
console.log('Passed '+rotations+' team games including all round limits, payouts, turn order, tie scores and stopping mid-spin.')
