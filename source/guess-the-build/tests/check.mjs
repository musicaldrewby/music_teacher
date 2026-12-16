import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {recipes,home,plinth,P} from '../src/models.js'
assert.equal(recipes.length,10)
let sets=new Set(),names=new Set()
for(let make of [home,...recipes]){
 const k=plinth(make())
 sets.add(k.setName);names.add(k.id)
 const parts=k.parts.filter(p=>p.group==='figure')
 console.log(k.title.padEnd(20),parts.length,'pieces,',k.parts.flatMap(p=>p.geo).length,'meshes')
 assert.ok(parts.length>=30)
 assert.ok(existsSync('dist/sets/'+k.setName+'.webp'))
 for(const p of k.parts){
  assert.ok([...p.at,...p.rot,...(p.dir||[])].every(Number.isFinite))
  for(const g of p.geo){
   assert.ok(g.c in P||g.c.startsWith('#'))
   assert.ok(g.args.filter(x=>typeof x==='number').every(n=>Number.isFinite(n)&&n>0),k.id+' '+g.args)
  }
 }
 if(k.id==='menorah'){
  const lit=parts.filter(p=>p.flame)
  assert.equal(lit.length,9)
  const high=lit.find(p=>p.at[0]===0).at[1]
  assert.ok(lit.filter(p=>p.at[0]).every(p=>p.at[1]<high&&p.at[1]===lit[1].at[1]))
 }
 if(k.id==='dreidel')assert.deepEqual(parts.flatMap(p=>p.geo).filter(g=>g.type==='glyph').map(g=>g.args[0]),[...'נגהש'])
}
assert.equal(sets.size,11)
assert.equal(names.size,11)
const html=readFileSync('dist/index.html','utf8')
for(const [,id] of readFileSync('src/game.js','utf8').matchAll(/\$\('([^']+)'\)/g))assert.ok(html.includes('id="'+id+'"'),id)

import {catalog,originals,movements,instrumentals,suggested,phrases} from '../src/verses.js'
import {guides,coverArt} from '../src/listening.js'
assert.deepEqual(Object.keys(guides).sort(),instrumentals.map(t=>t.slug).sort())
assert.ok(originals.every(t=>!guides[t.slug]))
for(const track of instrumentals){
 const {story}=guides[track.slug]
 assert.ok(story.length>80 && story.length<=250,track.slug)
 assert.ok(!('prompt' in guides[track.slug]))
 assert.doesNotMatch(story,/\?|\b(challenge|can you|raise your hand|listen for)\b/i)
 assert.match(coverArt(track.slug),/^<svg .*<\/svg>$/s)
 assert.doesNotMatch(coverArt(track.slug),/undefined|NaN/)
}
for(const [,id] of readFileSync('src/sing.js','utf8').matchAll(/\$\('([^']+)'\)/g)){
 if(id!=='music-bank')assert.ok(html.includes('id="'+id+'"'),id)
}
assert.match(html,/id="aboutPiece" hidden/)
assert.match(html,/<dialog id="guide"/)
assert.doesNotMatch(html,/guideChallenge|guidePrompt|listening challenge/i)
assert.equal(originals.length,9)
assert.equal(instrumentals.length,5)
assert.equal(catalog.length,14)
assert.ok(catalog.every(s=>!s.tune))
assert.equal(new Set(catalog.map(x=>x.id)).size,14)
assert.equal(new Set(recipes.map(make=>suggested(make().id).slug)).size,10)
for(const make of recipes){
 const k=make()
 const match=suggested(k.id)
 assert.ok(match && catalog.includes(match))
 if(match.instrumental)assert.equal(match.model,k.id)
 console.log(k.title+' → '+match.title)
}
for(const song of catalog){
 const rows=phrases(song)
 if(song.instrumental){
  assert.deepEqual(rows,[])
  const data=readFileSync('dist/music/'+song.slug+'.mp3')
  assert.ok(data.length>song.secs*22000)
  assert.ok(data.includes(song.composer))
  assert.ok(song.performer&&data.includes(song.performer),song.slug+' performer must match the recording')
  if(song.model==='menorah'){
   assert.ok(data.includes('CC0 1.0') && data.includes(song.performer))
   assert.ok(data.includes('Leslie Joseph Deutsch'))
  }else assert.ok(data.includes(song.model==='train'?'Marine Band San Diego':'CC BY-SA 4.0'))
  continue
 }
 assert.ok(rows.length>1&&rows.every(r=>r.length))
 assert.deepEqual(rows.flat(),song.lines.flat())
 let prev=0
 for(const [word,time,release] of rows.flat()){
  assert.ok(word.trim()&&time>prev&&time<song.secs,song.title+' '+word)
  assert.ok(!release||release>time&&release<=song.secs)
  prev=time
 }
 for(const ending of ['.mp3','-ensemble.mp3']){
  const data=readFileSync('dist/music/'+song.slug+ending)
  assert.ok(data.length>song.secs*15000)
 }
}
const withOfflineBank=html+readFileSync('tests/package-offline.mjs','utf8')
for(const [,id] of readFileSync('src/sing.js','utf8').matchAll(/(?:\$|click)\('([^']+)'/g))assert.ok(withOfflineBank.includes('id="'+id+'"'),id)
const vocal=catalog.filter(s=>!s.instrumental)
console.log(vocal.length,'lyric sets,',vocal.reduce((n,s)=>n+s.lines.flat().length,0),'word cues, all valid')
assert.deepEqual(vocal,originals)
assert.deepEqual(movements.map(t=>t.title),['March','Trepak'])
assert.deepEqual(instrumentals.map(t=>t.title),['March','Trepak','Dance of the Sugar Plum Fairy','Ma’oz Tzur','Sleigh Ride'])
assert.equal(suggested('stocking').title,'Dance of the Sugar Plum Fairy')
assert.equal(suggested('train').title,'Sleigh Ride')
assert.equal(suggested('train').composer,'Leroy Anderson')
assert.equal(suggested('sleigh').title,'Jingle Bells')
assert.ok(!html.includes('buildVerses'))
assert.equal(suggested('nutcracker'),instrumentals[0])
assert.equal(suggested('house').title,'We Wish You a Merry Christmas')
assert.deepEqual(suggested('house').lines[0].map(word=>word[0]),['We','wish','you','a','merry','Christmas,'])
assert.equal(suggested('house'),originals.find(s=>s.slug==='gifts'))
const carol=suggested('house')
assert.equal(carol.audioRevision,2)
assert.equal(carol.bpm,130)
assert.equal(carol.meter,'3/4')
assert.deepEqual(carol.lines.slice(-2).flat().map(([,time])=>time),
 [41,42,44,45,47,47.5,48,50,51].map(beat=>+(.12+60*beat/130).toFixed(4)))
// Count from the eighth pickup on & of 4. The next line never steals
// the last beat. An eighth rest follows both 'clay' and 'play'.
const dreidel=suggested('dreidel')
const near=(t,e)=>assert.ok(Math.abs((t-.12)*dreidel.bpm/30-e)<.0001,t+' vs eighth '+e)
assert.equal(dreidel.key,'C')
assert.equal(dreidel.cueLead,0)
assert.equal(dreidel.bpm,90)
assert.equal(dreidel.audioRevision,8)
assert.equal(dreidel.lines.length,8)
near(dreidel.again[0],15)
for(const [i,line] of dreidel.lines.entries()){
 const start=15+8*i
 const at=line.flatMap(([,t,,second])=>second?[t,second.at]:[t])
 assert.equal(at.length,i%2===0?7:6)
 at.forEach((t,j)=>near(t,start+j))
 const [word,on,release,split]=line.at(-1)
 if(i%2===0){
  assert.equal(word,i===2?'ready,':'dreidel,')
  assert.equal(split.index,4)
  near(on,start+5)
  near(split.at,start+6)
  near(dreidel.lines[i+1][0][1],start+8)
  assert.ok(!release)
 }else{
  assert.equal(word.replace(/[.!]/g,''),i%4===1?'clay':'play')
  near(on,start+5)
  near(release,start+7)
 }
}
for(const i of [4,6]){
 assert.deepEqual(dreidel.lines[i].slice(1).map(w=>w[3].index),[4,4,4])
}
for(const i of [3,7]){
 const row=dreidel.lines[i]
 assert.deepEqual(row.map(([text])=>text.replace(/[.!]/g,'')),['Then','dreidel','I','shall','play'])
 near(row[1][3].at,15+8*i+2)
}

// The same one-track listening piece serves the reveal, auto-start and Songbook.
const menorahSong=suggested('menorah')
assert.deepEqual(instrumentals.filter(t=>t.model==='menorah'),[menorahSong])
assert.equal(menorahSong.slug,'maoz-tzur')
assert.equal(menorahSong.performer,'Caltech Brass Quintet')
assert.equal(menorahSong.secs,135.1)
assert.ok(menorahSong.instrumental && !movements.includes(menorahSong))
assert.deepEqual(phrases(menorahSong),[])
assert.ok(!catalog.some(t=>t.slug==='lights'||/oh hanukkah/i.test(t.title)))
for(const file of ['lights.mp3','lights-ensemble.mp3'])assert.ok(!existsSync('dist/music/'+file))
assert.equal(suggested('dreidel').slug,'dreidel')
