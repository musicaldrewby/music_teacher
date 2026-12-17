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
