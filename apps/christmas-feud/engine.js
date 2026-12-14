export const copy = value => structuredClone(value);
export const THINK_MS = 10000;
export const ROLL_MS = 1170;
const newClock = (enabled=false) => ({enabled,remaining:THINK_MS,endAt:null});
export const thinkLeft = (s,now=Date.now()) => s.thinking.endAt===null ? s.thinking.remaining : Math.max(0,s.thinking.endAt-now);
function resetThinking(s){s.thinking=newClock(s.thinking.enabled);}
const isTeam = n => n===0 || n===1;
const durations = [15,30,45,60,90,120];
const blankRound = (question,index,startingTeam) => ({revealed:[],owners:question.answers.map(()=>null),strikes:0,phase:'play',turn:(startingTeam+index)%2,closedReason:null,lastResult:null,legacyPoints:[0,0]});
export function validatePack(input) {
  if (!input || typeof input !== 'object') throw new Error('Choose a game file with a title, main rounds, and final-round questions.');
  const text = (v, name, max) => {if (typeof v !== 'string' || !v.trim() || v.trim().length > max) throw new Error(`${name} must contain 1–${max} characters.`); return v.trim();};
  const qs = (items, label, min, max) => {
    if (!Array.isArray(items) || items.length < min || items.length > max) throw new Error(`${label} needs ${min}–${max} questions.`);
    return items.map((q,i) => {
      if (!q || !Array.isArray(q.answers) || q.answers.length < 2 || q.answers.length > 12) throw new Error(`${label} question ${i+1} needs 2–12 answers.`);
      return {prompt: text(q.prompt, `${label} question ${i+1}`, 300), answers: q.answers.map(a => {
        if (!a || !Number.isInteger(a.points) || a.points < 0 || a.points > 999) throw new Error('Each point value must be a whole number from 0 to 999.');
        return {text: text(a.text,'Answer',100), points:a.points, aliases:typeof a.aliases === 'string' ? a.aliases.slice(0,160) : ''};
      })};
    });
  };
  return {id:text(input.id,'Game ID',100),title:text(input.title,'Game title',60),subtitle:typeof input.subtitle==='string'?input.subtitle.slice(0,90):'Your classroom game',description:typeof input.description==='string'?input.description.slice(0,240):'',icon:['tree','gift','music'].includes(input.icon)?input.icon:'gift',color:['green','red','gold'].includes(input.color)?input.color:'green',rounds:qs(input.rounds,'Main rounds',1,12),fast:qs(input.fast,'final-round',1,8)};
}
export function createGame(pack, teams=['The Reindeer','The Elves'], duration=90, startingTeam=0, thinking=false) {
 pack=validatePack(pack);startingTeam=isTeam(startingTeam)?startingTeam:0;duration=durations.includes(duration)?duration:90;
 return {version:3,thinking:newClock(Boolean(thinking)),pack,teams:[0,1].map((_,i)=>String(teams[i]||'').trim().slice(0,28)||`Team ${i+1}`),startingTeam,adjustments:[0,0],screen:'round',currentRound:0,rounds:pack.rounds.map((q,i)=>blankRound(q,i,startingTeam)),fast:{revealed:0,cueEnds:null,written:[pack.fast.map(()=>''),pack.fast.map(()=>'')],duration,status:'ready',remaining:duration*1000,endAt:null,selections:[pack.fast.map(()=>null),pack.fast.map(()=>null)]}};
}
export const roundPoints = (s,t,i=s.currentRound) => s.rounds[i].owners.reduce((sum,owner,n)=>sum+(owner===t?s.pack.rounds[i].answers[n].points:0),s.rounds[i].legacyPoints?.[t]||0);
export const fastPoints = (s,t,count=s.pack.fast.length) => s.fast.selections[t].slice(0,count).reduce((sum,a,q)=>sum+(Number.isInteger(a)&&a>=0?s.pack.fast[q].answers[a].points:0),0);
export const totals = s => [0,1].map(t=>s.adjustments[t]+s.rounds.reduce((sum,_,i)=>sum+roundPoints(s,t,i),0)+fastPoints(s,t,s.fast.revealed));
export function audienceState(state) {
 const snapshot=copy(state);
 for(const t of [0,1]){
  for(let q=snapshot.fast.revealed;q<snapshot.pack.fast.length;q++){
   snapshot.fast.selections[t][q]=null;
   snapshot.fast.written[t][q]='';
  }
 }
 return snapshot;
}
export const remainingTime = (s,now=Date.now()) => s.fast.status==='running'?Math.max(0,s.fast.endAt-now):s.fast.remaining;
export const fastComplete = s => s.fast.selections.every(row=>row.every(n=>Number.isInteger(n)));

export function restoreGame(input) {
 if(!input||![1,2,3].includes(input.version))throw Error('Unsupported saved game.');
 const pack=validatePack(input.pack);let s=copy(input);
 if(input.version===1){
  s=createGame(pack,input.teams,90);s.adjustments=copy(input.adjustments);s.currentRound=input.currentRound;s.screen=input.screen;s.fast=copy(input.fast);s.migrated=true;
  if(s.fast.status==='ready'){s.fast.duration=90;s.fast.remaining=90000;s.fast.endAt=null;}
  s.rounds=s.rounds.map((r,i)=>{
   const old=input.rounds[i];r.revealed=[...old.revealed];r.strikes=Math.min(5,old.strikes||0);
   r.turn=isTeam(old.control)?(old.phase==='steal'?1-old.control:old.control):r.turn;
   if(old.award){r.legacyPoints[old.award.team]=old.award.points;r.revealed=pack.rounds[i].answers.map((_,n)=>n);r.phase='complete';r.closedReason='earlier-rules';}
   else if(r.revealed.length===pack.rounds[i].answers.length){r.phase='complete';r.closedReason='all-found';}
   return r;
  });
 }
 if(input.version<3){
  s.version=3;
  s.thinking=newClock();
  s.fast.written=[pack.fast.map(()=>''),pack.fast.map(()=>'')];
  s.fast.cueEnds=null;
  // Saved scores from earlier editions have already been shown.
  s.fast.revealed=s.screen==='results'||s.fast.selections.flat().some(n=>n!==null) ? pack.fast.length : 0;
 }
 if(!Array.isArray(s.teams)||s.teams.length!==2||!s.adjustments?.every(Number.isInteger)||s.adjustments.length!==2||!isTeam(s.startingTeam)||!Number.isInteger(s.currentRound)||s.currentRound<0||s.currentRound>=pack.rounds.length||!['round','fast','fast-score','fast-reveal','results'].includes(s.screen)||s.rounds.length!==pack.rounds.length)throw Error('Invalid saved game.');
 s.rounds.forEach((r,i)=>{
  const length=pack.rounds[i].answers.length;
  if(!isTeam(r.turn)||!['play','complete'].includes(r.phase)||!Number.isInteger(r.strikes)||r.strikes<0||r.strikes>5||r.owners.length!==length||!r.owners.every(t=>t===null||isTeam(t))||!r.revealed.every(n=>Number.isInteger(n)&&n>=0&&n<length)||new Set(r.revealed).size!==r.revealed.length||!r.legacyPoints?.every(Number.isInteger)||r.legacyPoints.length!==2)throw Error('Invalid round.');
  if(r.owners.some((t,n)=>isTeam(t)&&!r.revealed.includes(n)))throw Error('Invalid answer ownership.');
 });
 if(!durations.includes(s.fast.duration)||!['ready','running','paused','ended'].includes(s.fast.status)||!Number.isFinite(s.fast.remaining)||s.fast.remaining<0||(s.fast.status==='running'&&!Number.isFinite(s.fast.endAt))||s.fast.selections.length!==2)throw Error('Invalid final round.');
 s.fast.selections.forEach(row=>{if(row.length!==pack.fast.length||!row.every((n,i)=>n===null||(Number.isInteger(n)&&n>=-1&&n<pack.fast[i].answers.length)))throw Error('Invalid final answers.');});
 const f=s.fast,c=s.thinking;
 if(f.focus!=null&&(!Number.isInteger(f.focus)||f.focus<0||f.focus>=pack.fast.length))throw Error('Invalid reading focus.');
 if(!c||typeof c.enabled!=='boolean'||!Number.isFinite(c.remaining)||c.remaining<0||c.remaining>THINK_MS||(c.endAt!==null&&!Number.isFinite(c.endAt)))throw Error('Invalid thinking timer.');
 if(!Number.isInteger(f.revealed)||f.revealed<0||f.revealed>pack.fast.length||!Array.isArray(f.written)||f.written.length!==2||f.written.some(row=>!Array.isArray(row)||row.length!==pack.fast.length||row.some(a=>typeof a!=='string'||a.length>90)))throw Error('Invalid final reveal.');
 if(f.cueEnds!==null&&(s.screen!=='fast-reveal'||!Number.isFinite(f.cueEnds)||f.revealed>=pack.fast.length))throw Error('Invalid drumroll.');
 return s;
}
export function transition(state, action) {
 const s=copy(state),r=s.rounds[s.currentRound],q=s.pack.rounds[s.currentRound],onRound=s.screen==='round';
 const f=s.fast,now=action.now??Date.now();
 if(f.cueEnds!==null&&action.type!=='FAST_REVEAL')return s;
 switch(action.type){
  case 'THINK_ENABLE': s.thinking=newClock(Boolean(action.enabled));break;
  case 'THINK_TOGGLE': {
   if(!onRound||r.phase!=='play'||!s.thinking.enabled)break;
   const c=s.thinking;
   if(c.endAt!==null){c.remaining=thinkLeft(s,now);c.endAt=null;}
   else {if(!c.remaining)c.remaining=THINK_MS;c.endAt=now+c.remaining;}
   break;
  }
  case 'THINK_RESET':resetThinking(s);break;
  case 'THINK_EXPIRE':
   if(s.thinking.endAt!==null&&thinkLeft(s,now)===0){s.thinking.remaining=0;s.thinking.endAt=null;}
   break;
  case 'REVEAL': {
   const i=action.index;
   if(!onRound||r.phase!=='play'||!Number.isInteger(i)||i<0||i>=q.answers.length||r.revealed.includes(i))break;
   resetThinking(s);r.revealed.push(i);r.owners[i]=r.turn;r.lastResult={kind:'correct',team:r.turn,points:q.answers[i].points};
   if(r.revealed.length===q.answers.length){r.phase='complete';r.closedReason='all-found';}
   break;
  }
  case 'CONTROL': if(onRound&&r.phase==='play'&&isTeam(action.team)&&r.turn!==action.team){resetThinking(s);r.turn=action.team;r.lastResult=null;}break;
  case 'STRIKE': if(onRound&&r.phase==='play'){
   resetThinking(s);r.lastResult={kind:'miss',team:r.turn};r.strikes++;
   if(r.strikes===5){r.phase='complete';r.closedReason='five-strikes';r.revealed=q.answers.map((_,i)=>i);}
   else r.turn=1-r.turn;
  }break;
  case 'NEXT': if(!onRound||r.phase!=='complete')break;if(s.currentRound<s.rounds.length-1)s.currentRound++;else s.screen='fast';break;
  case 'GO_ROUND': if(Number.isInteger(action.index)&&action.index>=0&&action.index<s.rounds.length){s.currentRound=action.index;s.screen='round';}break;
  case 'GO_FAST': s.screen='fast';break;
  case 'FAST_FOCUS':
   if(s.screen==='fast'&&f.status==='ready'&&Number.isInteger(action.index)&&s.pack.fast[action.index]){
    f.focus=f.focus===action.index?null:action.index;
   }
   break;
  case 'FAST_START':
   if(s.screen==='fast'&&['ready','paused'].includes(f.status)&&f.remaining>0){
    f.focus=null;f.status='running';f.endAt=now+f.remaining;
   }
   break;
  case 'FAST_PAUSE': if(s.fast.status==='running'){s.fast.remaining=remainingTime(s,action.now);s.fast.endAt=null;s.fast.status=s.fast.remaining?'paused':'ended';}break;
  case 'FAST_EXPIRE': if(s.fast.status==='running'&&remainingTime(s,action.now)===0){s.fast.status='ended';s.fast.remaining=0;s.fast.endAt=null;}break;
  case 'FAST_RESET_TIMER': f.focus=null;s.fast.status='ready';s.fast.remaining=s.fast.duration*1000;s.fast.endAt=null;break;
  case 'FAST_SCORE': s.screen='fast-score';if(s.fast.status==='running'){s.fast.remaining=remainingTime(s,action.now);s.fast.status=s.fast.remaining?'paused':'ended';s.fast.endAt=null;}break;
  case 'FAST_SELECT': {
   const {team:t,question:i,answer:a}=action;
   if(s.screen==='fast-score'&&isTeam(t)&&Number.isInteger(i)&&i>=0&&i<s.pack.fast.length&&Number.isInteger(a)&&a>=-1&&a<s.pack.fast[i].answers.length){
    if(f.selections[t][i]!==a){f.selections[t][i]=a;f.written[t][i]='';f.revealed=Math.min(f.revealed,i);}
    if(typeof action.written==='string'){
     const word=action.written.trim().slice(0,90);
     if(word!==f.written[t][i]){f.written[t][i]=word;f.revealed=Math.min(f.revealed,i);}
    }
   }
   break;
  }
  case 'FAST_MARK_REMAINING': if(s.screen==='fast-score')f.selections=f.selections.map(row=>row.map(n=>n===null?-1:n));break;
  case 'FAST_STAGE':
   if(s.screen==='fast-score'&&fastComplete(s)){s.screen='fast-reveal';if(f.revealed===s.pack.fast.length)f.revealed=0;}
   break;
  case 'FAST_CUE':
   if(s.screen==='fast-reveal'&&fastComplete(s)&&f.revealed<s.pack.fast.length)f.cueEnds=now+ROLL_MS;
   break;
  case 'FAST_REVEAL':
   if(s.screen==='fast-reveal'&&f.cueEnds!==null&&now>=f.cueEnds&&fastComplete(s)){
    f.revealed++;f.cueEnds=null;
   }
   break;
  case 'RESULTS': if(fastComplete(s)&&f.revealed===s.pack.fast.length)s.screen='results';break;
  case 'TEAMS': if(Array.isArray(action.names)&&action.names.length===2)s.teams=action.names.map((n,i)=>String(n).trim().slice(0,28)||`Team ${i+1}`);break;
  case 'ADJUST_POINTS': if(isTeam(action.team)&&Number.isInteger(action.delta)&&Math.abs(action.delta)<=99999&&Math.abs(totals(s)[action.team]+action.delta)<=99999)s.adjustments[action.team]+=action.delta;break;
  case 'SET_TOTALS': {const current=totals(s);if(action.scores?.length===2&&action.scores.every(n=>Number.isInteger(n)&&Math.abs(n)<=99999))s.adjustments=s.adjustments.map((n,i)=>n+action.scores[i]-current[i]);break;}
  case 'DURATION': if(durations.includes(action.seconds)&&s.fast.status!=='running'){f.focus=null;s.fast.duration=action.seconds;s.fast.remaining=action.seconds*1000;s.fast.status='ready';s.fast.endAt=null;}break;
  case 'RESET_ROUND': if(onRound){resetThinking(s);s.rounds[s.currentRound]=blankRound(q,s.currentRound,s.startingTeam);}break;
 }
 if(s.screen!==state.screen||s.currentRound!==state.currentRound){
  resetThinking(s);
  if(s.screen!=='fast'&&f.status==='running'){f.remaining=remainingTime(s,now);f.status=f.remaining?'paused':'ended';f.endAt=null;}
 }
 return s;
}
