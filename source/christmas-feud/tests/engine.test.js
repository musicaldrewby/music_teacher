import test from 'node:test';
import assert from 'node:assert/strict';
import {ORIGINAL_PACKS} from '../dist/data.js';
import {copy,createGame,transition,restoreGame,roundPoints,totals,fastPoints,fastComplete,remainingTime,validatePack} from '../dist/engine.js';
const run=(s,...actions)=>actions.reduce(transition,s);
const miss={type:'STRIKE'};

test('all three original games and answer point values are preserved',()=>{
 assert.equal(ORIGINAL_PACKS.length,3);
 for(const p of ORIGINAL_PACKS){assert.equal(p.rounds.length,3);assert.equal(p.fast.length,5);validatePack(p);}
 assert.equal(ORIGINAL_PACKS.flatMap(p=>[...p.rounds,...p.fast]).reduce((n,q)=>n+q.answers.length,0),127);
 assert.deepEqual(ORIGINAL_PACKS.map(p=>p.rounds.map(q=>q.answers.map(a=>a.points))),[[[39,26,17,11],[31,21,20,14,11],[45,33,13,9]],[[48,25,16,11],[35,23,20,11,11],[45,27,13,4]],[[42,27,18,11],[40,36,10,8,5],[45,27,13,4]]]);
});
test('a correct answer immediately earns its points, retains the turn and cannot score twice',()=>{
 const initial=createGame(ORIGINAL_PACKS[0]);
 let s=run(initial,{type:'REVEAL',index:0},{type:'REVEAL',index:0});
 assert.deepEqual(totals(s),[39,0]);assert.equal(s.rounds[0].turn,0);assert.equal(s.rounds[0].owners[0],0);
 s=transition(s,{type:'REVEAL',index:1});assert.deepEqual(totals(s),[65,0]);
 assert.deepEqual(initial.rounds[0].revealed,[]);
});
test('a shared miss passes the turn and the next correct answer belongs to the other team',()=>{
 let s=run(createGame(ORIGINAL_PACKS[0]),{type:'REVEAL',index:0},miss,{type:'REVEAL',index:1});
 assert.deepEqual(totals(s),[39,26]);assert.equal(s.rounds[0].turn,1);assert.equal(s.rounds[0].strikes,1);
 s=transition(s,miss);assert.equal(s.rounds[0].turn,0);assert.equal(s.rounds[0].strikes,2);
});
test('fifth shared miss ends play and reveals every unguessed answer without points',()=>{
 let s=run(createGame(ORIGINAL_PACKS[0]),{type:'REVEAL',index:0},miss,{type:'REVEAL',index:1},...Array(4).fill(miss));
 assert.equal(s.rounds[0].phase,'complete');assert.equal(s.rounds[0].closedReason,'five-strikes');assert.equal(s.rounds[0].strikes,5);
 assert.deepEqual(s.rounds[0].revealed,[0,1,2,3]);assert.deepEqual(s.rounds[0].owners,[0,1,null,null]);assert.deepEqual(totals(s),[39,26]);
 assert.deepEqual(run(s,miss,{type:'REVEAL',index:2},{type:'CONTROL',team:0}),s);
});
test('finding every answer closes early; chosen starter alternates by round',()=>{
 let s=createGame(ORIGINAL_PACKS[0],['A','B'],90,1);
 assert.equal(s.rounds[0].turn,1);assert.equal(transition(s,{type:'NEXT'}).currentRound,0);
 s=run(s,...[0,1,2,3].map(index=>({type:'REVEAL',index})));
 assert.equal(s.rounds[0].phase,'complete');assert.equal(s.rounds[0].closedReason,'all-found');assert.deepEqual(totals(s),[0,93]);
 s=transition(s,{type:'NEXT'});assert.equal(s.currentRound,1);assert.equal(s.rounds[1].turn,0);
 s=run(s,...Array(5).fill(miss),{type:'NEXT'});assert.equal(s.rounds[2].turn,1);
 s=run(s,...Array(5).fill(miss),{type:'NEXT'});assert.equal(s.screen,'fast');
});
test('a saved pre-fifth-miss snapshot restores the turn, hidden answers and original scores',()=>{
 const before=run(createGame(ORIGINAL_PACKS[0]),{type:'REVEAL',index:0},...Array(4).fill(miss));
 const history=JSON.parse(JSON.stringify([before]));const after=transition(before,miss);
 assert.equal(after.rounds[0].revealed.length,4);
 const undone=restoreGame(history.pop());assert.equal(undone.rounds[0].strikes,4);assert.equal(undone.rounds[0].phase,'play');assert.equal(undone.rounds[0].turn,0);assert.deepEqual(undone.rounds[0].revealed,[0]);assert.deepEqual(totals(undone),[39,0]);
 assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(after))),after);
});
test('reset only removes current-round points and preserves other rounds and adjustments',()=>{
 let s=run(createGame(ORIGINAL_PACKS[0]),{type:'REVEAL',index:0},...Array(5).fill(miss),{type:'NEXT'},{type:'REVEAL',index:0},{type:'ADJUST_POINTS',team:0,delta:10},{type:'ADJUST_POINTS',team:1,delta:-5});
 assert.deepEqual(totals(s),[49,26]);s=transition(s,{type:'RESET_ROUND'});
 assert.deepEqual(totals(s),[49,-5]);assert.equal(s.rounds[1].turn,1);assert.equal(roundPoints(s,0,0),39);
 s=transition(s,{type:'REVEAL',index:1});assert.deepEqual(totals(s),[49,16]);
});
test('manual turn and score corrections retain ownership and replace only the intended total',()=>{
 const s=run(createGame(ORIGINAL_PACKS[0]),{type:'REVEAL',index:0},{type:'CONTROL',team:1},{type:'REVEAL',index:1},{type:'SET_TOTALS',scores:[100,200]},{type:'REVEAL',index:2});
 assert.deepEqual(totals(s),[100,217]);assert.deepEqual(s.rounds[0].owners,[0,1,1,null]);
 assert.deepEqual(run(s,{type:'ADJUST_POINTS',team:0,delta:1.5},{type:'ADJUST_POINTS',team:2,delta:10},{type:'ADJUST_POINTS',team:0,delta:99999}),s);
});
test('90-second deadline pauses, reloads, resumes, and expires without timer drift',()=>{
 let s=run(createGame(ORIGINAL_PACKS[0]),{type:'GO_FAST'},{type:'FAST_START',now:1000});
 assert.equal(s.fast.duration,90);assert.equal(remainingTime(s,6000),85000);
 s=transition(s,{type:'FAST_PAUSE',now:6000});assert.equal(remainingTime(s,20000),85000);
 s=transition(restoreGame(JSON.parse(JSON.stringify(s))),{type:'FAST_START',now:20000});
 assert.equal(transition(s,{type:'FAST_EXPIRE',now:104999}).fast.status,'running');
 s=transition(s,{type:'FAST_EXPIRE',now:105000});assert.equal(s.fast.status,'ended');assert.equal(remainingTime(s),0);
 assert.equal(transition(s,{type:'FAST_START',now:200000}).fast.status,'ended');
});
test('scoring pauses the timer and both teams can earn the same final answer',()=>{
 let s=run(createGame(ORIGINAL_PACKS[2]),{type:'GO_FAST'},{type:'FAST_START',now:1000},{type:'FAST_SCORE',now:11000});
 assert.equal(s.fast.status,'paused');assert.equal(s.fast.remaining,80000);
 for(let t=0;t<2;t++)for(let i=0;i<5;i++)s=transition(s,{type:'FAST_SELECT',team:t,question:i,answer:0});
 assert.deepEqual(totals(s),[217,217]);assert.ok(fastComplete(s));
 s=transition(s,{type:'FAST_SELECT',team:0,question:0,answer:-1});assert.equal(fastPoints(s,0),176);
 s=run(s,{type:'ADJUST_POINTS',team:0,delta:10},{type:'RESULTS',now:12000},{type:'RESULTS',now:12000});assert.equal(s.screen,'results');assert.deepEqual(totals(s),[186,217]);
});
test('mark remaining zero only fills blanks and incomplete scores cannot finalize',()=>{
 let s=run(createGame(ORIGINAL_PACKS[0]),{type:'GO_FAST'},{type:'FAST_SCORE',now:0},{type:'FAST_SELECT',team:0,question:0,answer:0},{type:'RESULTS',now:0});
 assert.equal(s.screen,'fast-score');const score=totals(s);
 s=transition(s,{type:'FAST_MARK_REMAINING'});assert.ok(fastComplete(s));assert.equal(s.fast.selections[0][0],0);assert.deepEqual(totals(s),score);
});
function legacy(){const s=createGame(ORIGINAL_PACKS[0]);s.version=1;delete s.startingTeam;s.rounds=s.pack.rounds.map(()=>({revealed:[],strikes:0,phase:'faceoff',control:null,award:null}));s.fast.duration=30;s.fast.remaining=30000;return s;}
test('old saved awards, manual corrections and final points migrate without losing or inventing points',()=>{
 const old=legacy();old.adjustments=[10,-5];old.rounds[0]={revealed:[0,1],strikes:3,phase:'complete',control:0,award:{team:1,points:65}};old.rounds[1]={revealed:[0],strikes:1,phase:'play',control:0,award:null};old.fast.selections[0][0]=0;
 const restored=restoreGame(old);assert.equal(restored.version,2);assert.equal(restored.fast.duration,90);
 assert.deepEqual(totals(restored),[10+old.pack.fast[0].answers[0].points,60]);assert.deepEqual(restored.rounds[0].owners,[null,null,null,null]);assert.equal(restored.rounds[0].phase,'complete');assert.equal(roundPoints(restored,0,1),0);
 assert.equal(restoreGame({...old,fast:{...old.fast,status:'running',endAt:123456}}).fast.duration,30);
});
test('malformed packs, snapshots, and invalid answer actions are rejected safely',()=>{
 const s=createGame(ORIGINAL_PACKS[0]);assert.deepEqual(run(s,{type:'REVEAL',index:-1},{type:'REVEAL',index:99},{type:'FAST_SELECT',team:0,question:0,answer:999}),s);
 assert.throws(()=>validatePack({...ORIGINAL_PACKS[0],rounds:[]}));
 assert.throws(()=>validatePack({...ORIGINAL_PACKS[0],rounds:[{prompt:'A',answers:[{text:'A',points:NaN},{text:'B',points:3}]}]}));
 const bad=copy(s);bad.rounds[0].owners[0]=0;assert.throws(()=>restoreGame(bad));
 const bad2=copy(s);bad2.fast.selections[0][0]=999;assert.throws(()=>restoreGame(bad2));
});
