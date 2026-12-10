import test from 'node:test';
import assert from 'node:assert/strict';
import {ORIGINAL_PACKS} from '../dist/data.js';
import {createGame,transition,roundPot,totals,fastPoints,remainingTime,validatePack} from '../dist/engine.js';
const run=(s,...actions)=>actions.reduce(transition,s);
test('all three source games contain three rounds, five Fast Money questions and preserved scores',()=>{
 assert.equal(ORIGINAL_PACKS.length,3);
 for(const p of ORIGINAL_PACKS){assert.equal(p.rounds.length,3);assert.equal(p.fast.length,5);validatePack(p);}
 assert.deepEqual(ORIGINAL_PACKS.map(p=>p.rounds.map(q=>q.answers.map(a=>a.points))),[[[39,26,17,11],[31,21,20,14,11],[45,33,13,9]],[[48,25,16,11],[35,23,20,11,11],[45,27,13,4]],[[42,27,18,11],[40,36,10,8,5],[45,27,13,4]]]);
});
test('round award is idempotent; reveal remaining never changes banked points',()=>{
 let s=run(createGame(ORIGINAL_PACKS[0]),{type:'REVEAL',index:0},{type:'CONTROL',team:0},{type:'REVEAL',index:1},{type:'AWARD'});
 assert.deepEqual(totals(s),[65,0]);
 s=run(s,{type:'AWARD'},{type:'REVEAL_ALL'},{type:'REVEAL',index:2});
 assert.equal(roundPot(s),65);assert.deepEqual(totals(s),[65,0]);assert.equal(s.rounds[0].revealed.length,4);
});
test('three strikes give opponent one steal; a hit awards the visible pot once',()=>{
 let s=run(createGame(ORIGINAL_PACKS[0]),{type:'REVEAL',index:0},{type:'CONTROL',team:0},...Array(3).fill({type:'STRIKE'}));
 assert.equal(s.rounds[0].phase,'steal');
 s=run(s,{type:'REVEAL',index:1},{type:'REVEAL',index:2},{type:'AWARD'});
 assert.deepEqual(totals(s),[0,65]);assert.equal(s.rounds[0].revealed.length,2);
});
test('failed steal returns the pot to original team; reset removes the round award',()=>{
 let s=run(createGame(ORIGINAL_PACKS[1]),{type:'REVEAL',index:0},{type:'CONTROL',team:1},...Array(3).fill({type:'STRIKE'}),{type:'MISS_STEAL'});
 assert.deepEqual(totals(s),[0,48]);s=transition(s,{type:'RESET_ROUND'});assert.deepEqual(totals(s),[0,0]);
});
test('timer uses deadline, pauses correctly, resumes and expires after reload',()=>{
 let s=run(createGame(ORIGINAL_PACKS[0]),{type:'GO_FAST'},{type:'FAST_START',now:1000});
 assert.equal(remainingTime(s,6000),25000);s=transition(s,{type:'FAST_PAUSE',now:6000});assert.equal(remainingTime(s,9000),25000);
 s=transition(s,{type:'FAST_START',now:10000});s=JSON.parse(JSON.stringify(s));s=transition(s,{type:'FAST_EXPIRE',now:36000});assert.equal(s.fast.status,'ended');assert.equal(remainingTime(s),0);
});
test('Fast Money awards both teams, permits same response, and edits replace points',()=>{
 let s=createGame(ORIGINAL_PACKS[2]);for(let t=0;t<2;t++)for(let i=0;i<5;i++)s=transition(s,{type:'FAST_SELECT',team:t,question:i,answer:0});
 assert.deepEqual(totals(s),[217,217]);s=transition(s,{type:'FAST_SELECT',team:0,question:0,answer:-1});assert.equal(fastPoints(s,0),176);
 s=run(s,{type:'RESULTS'},{type:'RESULTS'});assert.equal(s.screen,'results');assert.deepEqual(totals(s),[176,217]);
});
test('manual score correction respects later awards and transitions leave prior state intact',()=>{
 let initial=createGame(ORIGINAL_PACKS[0]);let s=run(initial,{type:'SET_TOTALS',scores:[10,20]},{type:'CONTROL',team:0},{type:'REVEAL',index:0},{type:'AWARD'});
 assert.deepEqual(totals(s),[49,20]);assert.equal(initial.rounds[0].revealed.length,0);
});
test('unfinished Fast Money cannot finalize; invalid answer selections and bad imports are rejected',()=>{
 let s=createGame(ORIGINAL_PACKS[0]);s=run(s,{type:'RESULTS'},{type:'FAST_SELECT',team:0,question:0,answer:999});assert.equal(s.screen,'round');assert.equal(s.fast.selections[0][0],null);
 assert.throws(()=>validatePack({...ORIGINAL_PACKS[0],rounds:[]}));
 assert.throws(()=>validatePack({...ORIGINAL_PACKS[0],rounds:[{prompt:'A',answers:[{text:'A',points:NaN},{text:'B',points:3}]}]}));
});
