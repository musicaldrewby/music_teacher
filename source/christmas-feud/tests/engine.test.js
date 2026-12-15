import test from 'node:test';
import assert from 'node:assert/strict';
import {ORIGINAL_PACKS} from '../dist/data.js';
import {BUILTIN_PACKS, POLLS, SURVEY_PACKS} from '../dist/games.js';
import {paperScene} from '../dist/paper-view.js';
import {THINK_MS,ROLL_MS,audienceState,thinkLeft,copy,createGame,transition,restoreGame,roundPoints,totals,fastPoints,fastComplete,remainingTime,validatePack} from '../dist/engine.js';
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
 assert.deepEqual(totals(s),[0,0]);assert.ok(fastComplete(s));
 assert.deepEqual([fastPoints(s,0),fastPoints(s,1)],[217,217]);
 s=transition(s,{type:'FAST_SELECT',team:0,question:0,answer:-1});assert.equal(fastPoints(s,0),176);
 s=run(s,{type:'ADJUST_POINTS',team:0,delta:10},{type:'FAST_STAGE'});
 assert.deepEqual(totals(s),[10,0]);
 for(let i=0;i<5;i++){
  const before=totals(s), now=12000+i*2000;
  s=transition(s,{type:'FAST_CUE',now});
  assert.equal(s.fast.cueEnds,now+ROLL_MS);
  assert.deepEqual(run(s,{type:'FAST_CUE',now:now+1},{type:'FAST_REVEAL',now:now+ROLL_MS-1},{type:'RESULTS'}),s);
  assert.deepEqual(totals(s),before);
  s=transition(restoreGame(s),{type:'FAST_REVEAL',now:now+ROLL_MS});
  assert.equal(s.fast.revealed,i+1);
  assert.equal(s.fast.cueEnds,null);
  assert.deepEqual(transition(s,{type:'FAST_REVEAL',now:now+ROLL_MS+1}),s);
 }
 assert.deepEqual(totals(s),[186,217]);
 s=run(s,{type:'RESULTS'},{type:'RESULTS'});assert.equal(s.screen,'results');assert.deepEqual(totals(s),[186,217]);
});
test('mark remaining zero only fills blanks and incomplete scores cannot finalize',()=>{
 let s=run(createGame(ORIGINAL_PACKS[0]),{type:'GO_FAST'},{type:'FAST_SCORE',now:0},{type:'FAST_SELECT',team:0,question:0,answer:0},{type:'RESULTS',now:0});
 assert.equal(s.screen,'fast-score');const score=totals(s);
 s=transition(s,{type:'FAST_MARK_REMAINING'});assert.ok(fastComplete(s));assert.equal(s.fast.selections[0][0],0);assert.deepEqual(totals(s),score);
});
function legacy(){const s=createGame(ORIGINAL_PACKS[0]);s.version=1;delete s.startingTeam;s.rounds=s.pack.rounds.map(()=>({revealed:[],strikes:0,phase:'faceoff',control:null,award:null}));s.fast.duration=30;s.fast.remaining=30000;return s;}
test('old saved awards, manual corrections and final points migrate without losing or inventing points',()=>{
 const old=legacy();old.adjustments=[10,-5];old.rounds[0]={revealed:[0,1],strikes:3,phase:'complete',control:0,award:{team:1,points:65}};old.rounds[1]={revealed:[0],strikes:1,phase:'play',control:0,award:null};old.fast.selections[0][0]=0;
 const restored=restoreGame(old);assert.equal(restored.version,3);assert.equal(restored.fast.duration,90);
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

test('the optional ornament pauses, reloads, expires without a penalty and resets on a guess',()=>{
 const initial=createGame(ORIGINAL_PACKS[0]);
 const toggle=now=>({type:'THINK_TOGGLE',now});
 assert.deepEqual(transition(initial,toggle(1000)),initial);
 let s=run(initial,{type:'THINK_ENABLE',enabled:true},toggle(1000));
 assert.equal(thinkLeft(restoreGame(s),4000),7000);
 s=transition(s,toggle(4000));
 assert.equal(thinkLeft(restoreGame(s),60000),7000);
 s=run(s,toggle(61000),{type:'THINK_EXPIRE',now:67999});
 assert.equal(thinkLeft(s,67999),1);
 s=transition(s,{type:'THINK_EXPIRE',now:68000});
 assert.deepEqual(s.rounds,initial.rounds);
 assert.equal(s.thinking.remaining,0);assert.equal(s.thinking.endAt,null);
 assert.deepEqual(totals(s),[0,0]);
 s=transition(s,toggle(70000));
 assert.equal(thinkLeft(s,70000),THINK_MS);
 for(const action of [{type:'REVEAL',index:1},miss,{type:'CONTROL',team:1},{type:'THINK_RESET'},{type:'GO_ROUND',index:1},{type:'GO_FAST'}]){
  const t=transition(s,action);
  assert.deepEqual(t.thinking,{enabled:true,endAt:null,remaining:THINK_MS});
 }
 s=run(s,{type:'THINK_ENABLE',enabled:false},toggle(72000));
 assert.deepEqual(s.thinking,initial.thinking);
});
const screen=(state,audience=false,privateBoard=true,entryOpen=true)=>paperScene({
 state,view:'game',packs:BUILTIN_PACKS,history:[],audience,privateBoard,entryOpen
});
test('the private panel exposes the answer key only on the host board for every main round',()=>{
 for(const pack of BUILTIN_PACKS)for(let i=0;i<pack.rounds.length;i++){
  const s=transition(createGame(pack),{type:'GO_ROUND',index:i});
  const host=screen(s),display=screen(audienceState(s),true);
  assert.equal((host.match(/Give \d+ points to/g)||[]).length,pack.rounds[i].answers.length);
  assert.equal((display.match(/Reveal answer \d+ for/g)||[]).length,pack.rounds[i].answers.length);
  assert.doesNotMatch(display,/Give \d+ points|paper-answer-text|Tap to award/);
  assert.doesNotMatch(screen(s,false,false),/Give \d+ points|paper-answer-text|Tap to award/);
  assert.match(display,/aria-current="step"/);
 }
});
const scored=()=>run(createGame(ORIGINAL_PACKS[0]),
 {type:'GO_FAST'},{type:'FAST_SCORE'},
 {type:'FAST_SELECT',team:0,question:0,answer:0,written:'  Philadelphia & <friends>  '},
 {type:'FAST_SELECT',team:1,question:0,answer:0},
 {type:'FAST_SELECT',team:1,question:1,answer:-1,written:'Red bow'},
 {type:'FAST_MARK_REMAINING'});
const showPair=(s,now=1000)=>run(s,{type:'FAST_CUE',now},{type:'FAST_REVEAL',now:now+ROLL_MS});
test('sealed sheets omit guesses and awards until each pair is revealed, including no-match text',()=>{
 const s=scored(),display=restoreGame(audienceState(s));
 assert.ok(fastComplete(s));assert.equal(fastPoints(s,0),27);
 assert.match(screen(s),/Philadelphia &amp; &lt;friends&gt;/);
 assert.doesNotMatch(screen(s,false,false,false),/Philadelphia|Red bow|Liberty Bell/);
 assert.doesNotMatch(screen(s,true),/Philadelphia|Red bow|Liberty Bell/);
 assert.ok(display.fast.selections.flat().every(v=>v===null));
 assert.ok(display.fast.written.flat().every(v=>v===''));
 assert.deepEqual(totals(display),[0,0]);
 const staged=transition(s,{type:'FAST_STAGE'}),rolling=transition(staged,{type:'FAST_CUE',now:0});
 for(const v of [staged,rolling]){
  assert.doesNotMatch(screen(audienceState(v),true),/Philadelphia|Red bow|Liberty Bell/);
  assert.equal(transition(v,{type:'RESULTS'}).screen,'fast-reveal');
 }
 const first=showPair(staged);
 const projected=restoreGame(audienceState(first));
 assert.deepEqual(totals(projected),[27,27]);
 assert.match(screen(projected,true),/Philadelphia &amp; &lt;friends&gt;/);
 assert.match(screen(projected,true),/Liberty Bell/);
 assert.doesNotMatch(JSON.stringify(projected.fast),/Red bow/);
 const second=showPair(first,4000);
 assert.deepEqual(totals(second),[27,27]);
 assert.match(screen(audienceState(second),true),/Red bow/);
 assert.deepEqual(totals(restoreGame(staged)),[0,0]);
});
test('correcting a revealed response reseals the affected questions and awards exactly once',()=>{
 const first=showPair(transition(scored(),{type:'FAST_STAGE'}));
 assert.deepEqual(totals(first),[27,27]);
 const edit=run(first,{type:'FAST_SCORE'},{type:'FAST_SELECT',team:0,question:0,answer:-1,written:'Other'},{type:'FAST_STAGE'});
 assert.equal(edit.fast.revealed,0);
 assert.deepEqual(totals(edit),[0,0]);
 assert.deepEqual(totals(showPair(edit)),[0,27]);
});
test('version two saves retain previously displayed main and final points and start with the ornament off',()=>{
 const old=run(createGame(ORIGINAL_PACKS[0]),{type:'REVEAL',index:0},{type:'GO_FAST'},{type:'FAST_SCORE'},{type:'FAST_SELECT',team:1,question:0,answer:0});
 old.version=2;delete old.thinking;delete old.fast.written;delete old.fast.revealed;delete old.fast.cueEnds;
 const s=restoreGame(old);
 assert.deepEqual(totals(s),[39,27]);
 assert.equal(s.thinking.enabled,false);
 assert.deepEqual(restoreGame(s),s);
 assert.throws(()=>restoreGame({...s,fast:{...s.fast,cueEnds:1000}}));
 assert.throws(()=>restoreGame({...s,fast:{...s.fast,revealed:99}}));
 assert.throws(()=>restoreGame({...s,thinking:{...s.thinking,remaining:-1}}));
});

test('each new board has a source and allocates exactly 100 points while preserving ties and ranks',()=>{
 assert.deepEqual(BUILTIN_PACKS.slice(0,3),ORIGINAL_PACKS);
 assert.equal(SURVEY_PACKS.length,3);
 assert.equal(new Set(BUILTIN_PACKS.map(p=>p.id)).size,6);
 const prompts = new Set(BUILTIN_PACKS.flatMap(p=>p.rounds.concat(p.fast)).map(q=>q.prompt));
 assert.equal(prompts.size,48);
 for(const p of SURVEY_PACKS){
  assert.equal(p.rounds.length,3);
  assert.equal(p.fast.length,5);
  validatePack(p);
  for(const q of p.rounds.concat(p.fast)){
   assert.equal(new URL(POLLS[q.poll].url).protocol,'https:');
   assert.ok(POLLS[q.poll].name && q.measure);
   const sum = q.answers.reduce((s,a)=>s+a.percent,0);
   assert.equal(q.answers.reduce((s,a)=>s+a.points,0),100);
   assert.equal(new Set(q.answers.map(a=>a.text)).size,q.answers.length);
   for(const [i,a] of q.answers.entries()){
    assert.ok(a.percent>0 && a.percent<=100 && a.points>0);
    assert.ok(Math.abs(100*a.percent/sum - a.points)<1.5,q.prompt);
    if(i){
     const prev=q.answers[i-1];
     assert.ok(prev.percent>=a.percent);
     assert.equal(Math.sign(prev.points-a.points),Math.sign(prev.percent-a.percent));
    }
   }
  }
 }
});

test('the six choices and written round print links agree with the PDF page order',()=>{
 const home=paperScene({state:null,view:'home',packs:BUILTIN_PACKS});
 assert.equal((home.match(/data-action="select-pack"/g)||[]).length,6);
 for(const [i,p] of BUILTIN_PACKS.entries()){
  assert.ok(home.includes(p.title));
  const s=run(createGame(p),{type:'GO_FAST'});
  assert.ok(screen(s).includes('Answer-Sheets.pdf#page='+(i+1)+'"'));
  assert.doesNotMatch(screen(s,true),/Answer-Sheets/);
  s.pack.fast[0].prompt='Teacher revision';
  assert.doesNotMatch(screen(s),/Answer-Sheets/);
 }
});

test('all three survey games score every round and a shared written final through to results',()=>{
 for(const p of SURVEY_PACKS){
  let s=createGame(p);
  for(const [round,q] of p.rounds.entries()){
   assert.equal(s.currentRound,round);
   assert.equal(s.rounds[round].turn,round%2);
   for(const index of q.answers.keys())s=transition(s,{type:'REVEAL',index});
   assert.equal(s.rounds[round].phase,'complete');
   assert.equal(roundPoints(s,round%2),100);
   s=transition(restoreGame(s),{type:'NEXT'});
  }
  assert.equal(s.screen,'fast');
  assert.deepEqual(totals(s),[200,100]);
  s=run(s,{type:'FAST_START',now:10},{type:'FAST_SCORE',now:90010});
  for(let question=0;question<5;question++)for(const team of [0,1]){
   s=transition(s,{type:'FAST_SELECT',question,team,answer:0});
  }
  s=transition(s,{type:'FAST_STAGE'});
  assert.deepEqual(totals(s),[200,100]);
  for(let i=0;i<5;i++){
   const now=91000+i*2000;
   s=run(s,{type:'FAST_CUE',now},{type:'FAST_REVEAL',now:now+ROLL_MS});
  }
  const bonus=p.fast.reduce((sum,q)=>sum+q.answers[0].points,0);
  s=transition(s,{type:'RESULTS'});
  assert.equal(s.screen,'results');
  assert.deepEqual(totals(s),[200+bonus,100+bonus]);
 }
});
