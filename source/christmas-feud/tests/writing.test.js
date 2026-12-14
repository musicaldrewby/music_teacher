import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {ORIGINAL_PACKS} from '../dist/data.js';
import {createGame,transition,remainingTime,audienceState,restoreGame} from '../dist/engine.js';
import {paperScene} from '../dist/paper-view.js';
import {writingPlan,createWritingMusic} from '../dist/writing-music.js';

const scene=(s,audience)=>paperScene({view:'game',state:audience?audienceState(s):s,audience,history:[],prefs:{writingMusic:true,musicVolume:.4}});
const step=(s,type,now,index)=>transition(s,{type,now,index});

test('all three games can be read aloud and highlighted before spending any writing time',()=>{
 for(const p of ORIGINAL_PACKS){
  let s=step(createGame(p),'GO_FAST',0);
  assert.equal(s.fast.status,'ready');
  assert.match(scene(s,false),/START TIMER/);
  assert.match(scene(s,true),/Pencils down until/);
  assert.doesNotMatch(scene(s,true),/Writing music|writing-volume|Print team sheets/);
  for(let i=0;i<5;i++){
   s=step(s,'FAST_FOCUS',i*50000,i);
   assert.equal(restoreGame(audienceState(s)).fast.focus,i);
   assert.equal(remainingTime(s,i*50000+49999),90000);
   assert.equal(s.fast.endAt,null);
   for(const audience of [true,false]){
    const html=scene(s,audience);
    assert.equal((html.match(/paper-fast-question cream-sheet/g)||[]).length,5);
    assert.equal((html.match(/cream-sheet reading/g)||[]).length,1);
    for(const {prompt} of p.fast)assert.ok(html.includes(prompt.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'","&#39;")));
   }
  }
  s=step(s,'FAST_START',300000);
  assert.equal(s.fast.endAt,390000);
  assert.equal(s.fast.focus,null);
  assert.deepEqual(step(s,'FAST_FOCUS',301000,1),s);
  assert.doesNotMatch(scene(s,false),/data-action="read-question"/);
  s=step(s,'FAST_RESET_TIMER',312500);
  assert.equal(s.fast.status,'ready');
  assert.equal(remainingTime(s,650000),90000);
 }
});

test('the last chord always falls in the last bar even for shorter clocks or a two-minute reprise',()=>{
 for(const duration of [15,30,45,60,90,120]){
  for(const left of [duration,duration-.25,duration*.5,1,.003]){
   const plan=writingPlan(duration,left*1000);
   assert.ok(Math.abs(plan.reduce((v,p)=>v+p.length,0)-left)<1e-7);
   for(const p of plan)assert.ok(p.offset>=0&&p.length>0&&p.offset+p.length<=90.00001);
   assert.equal(plan.at(-1).length+plan.at(-1).offset,90);
  }
 }
 assert.deepEqual(writingPlan(90,90000),[{offset:0,length:90}]);
 assert.deepEqual(writingPlan(120,120000),[{offset:0,length:35},{offset:5,length:85}]);
 assert.deepEqual(writingPlan(90,0),[]);
});

// Record scheduling calls in the same clock domain the browser uses.
function rig(){
 let now=0,resolve,notices=0,loads=0;
 const nodes=[];
 const ctx={currentTime:0,state:'running',destination:{},
  decodeAudioData:()=>Promise.resolve({duration:90}),
  createBufferSource(){
   const node={playbackRate:{},connect(){},disconnect(){},start(at,offset){this.at=at;this.offset=offset;},stop(end){this.end=end;}};
   nodes.push(node);return node;
  },
  createGain(){return {connect(){},disconnect(){},gain:{cancelScheduledValues(){},setTargetAtTime(){},linearRampToValueAtTime(){},setValueAtTime(){}}};}
 };
 const music=createWritingMusic({load:()=>{loads++;return new Promise(done=>{resolve=done;});},notify:()=>notices++,now:()=>now});
 return {music,nodes,ctx,at(t){now=t;ctx.currentTime=t/1000;},async loaded(){resolve();await setImmediate();},
  verify(){assert.equal(notices,0);assert.equal(loads,1);}};
}
test('preparing is silent, pause and mute stop playback, resume and volume changes keep phase',async()=>{
 const r=rig();
 let s=step(createGame(ORIGINAL_PACKS[0]),'GO_FAST',0);
 const sync=(volume=.22)=>r.music.sync(r.ctx,s.screen==='fast'?s.fast:null,volume);
 r.music.prepare(r.ctx);sync();await r.loaded();
 r.at(60000);assert.equal(r.nodes.length,0);
 s=step(s,'FAST_START',60000);sync();
 assert.equal(r.nodes[0].offset,0);assert.equal(r.nodes[0].end,150);
 r.at(71000);s=step(s,'FAST_PAUSE',71000);sync();assert.ok(r.nodes[0].end<=71.04);
 r.at(91000);s=step(s,'FAST_START',91000);sync();
 assert.equal(r.nodes[1].offset,11);assert.equal(r.nodes[1].end,170);
 r.at(112000);sync(.05);r.music.resync();assert.equal(r.nodes.length,2);
 sync(0);assert.ok(r.nodes[1].end<=112.04);
 r.at(125000);sync();assert.equal(r.nodes[2].offset,45);assert.equal(r.nodes[2].end,170);
 r.at(129000);s=step(s,'FAST_SCORE',129000);sync();assert.ok(r.nodes[2].end<=129.04);
 r.verify();
});
test('a late decode catches up to the countdown, never restarting from the beginning',async()=>{
 const r=rig();
 const timer={status:'running',duration:90,endAt:90000};
 r.music.sync(r.ctx,timer,.2);r.at(3750);await r.loaded();
 assert.equal(r.nodes.length,1);
 assert.equal(r.nodes[0].offset,3.75);assert.equal(r.nodes[0].end,90);
 r.at(90000);r.music.sync(r.ctx,timer,.2);assert.equal(r.nodes.length,1);
 r.verify();
});
test('audio finishing its download after a reset cannot start a stale track',async()=>{
 const r=rig();
 r.music.sync(r.ctx,{status:'running',duration:90,endAt:90000},.2);
 r.music.sync(r.ctx,{status:'ready',duration:90,endAt:null},.2);
 await r.loaded();r.music.resync();
 assert.equal(r.nodes.length,0);r.verify();
});
