export const copy = value => structuredClone(value);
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
export function createGame(pack, teams=['The Reindeer','The Elves'], duration=90, startingTeam=0) {
 pack=validatePack(pack);startingTeam=isTeam(startingTeam)?startingTeam:0;duration=durations.includes(duration)?duration:90;
 return {version:2,pack,teams:[0,1].map((_,i)=>String(teams[i]||'').trim().slice(0,28)||`Team ${i+1}`),startingTeam,adjustments:[0,0],screen:'round',currentRound:0,rounds:pack.rounds.map((q,i)=>blankRound(q,i,startingTeam)),fast:{duration,status:'ready',remaining:duration*1000,endAt:null,selections:[pack.fast.map(()=>null),pack.fast.map(()=>null)]}};
}
export const roundPoints = (s,t,i=s.currentRound) => s.rounds[i].owners.reduce((sum,owner,n)=>sum+(owner===t?s.pack.rounds[i].answers[n].points:0),s.rounds[i].legacyPoints?.[t]||0);
export const fastPoints = (s,t) => s.fast.selections[t].reduce((sum,a,q)=>sum+(Number.isInteger(a)&&a>=0?s.pack.fast[q].answers[a].points:0),0);
export const totals = s => [0,1].map(t=>s.adjustments[t]+s.rounds.reduce((sum,_,i)=>sum+roundPoints(s,t,i),0)+fastPoints(s,t));
export const remainingTime = (s,now=Date.now()) => s.fast.status==='running'?Math.max(0,s.fast.endAt-now):s.fast.remaining;
export const fastComplete = s => s.fast.selections.every(row=>row.every(n=>Number.isInteger(n)));

export function restoreGame(input) {
 if(!input||![1,2].includes(input.version))throw Error('Unsupported saved game.');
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
 if(!Array.isArray(s.teams)||s.teams.length!==2||!s.adjustments?.every(Number.isInteger)||s.adjustments.length!==2||!isTeam(s.startingTeam)||!Number.isInteger(s.currentRound)||s.currentRound<0||s.currentRound>=pack.rounds.length||!['round','fast','fast-score','results'].includes(s.screen)||s.rounds.length!==pack.rounds.length)throw Error('Invalid saved game.');
 s.rounds.forEach((r,i)=>{
  const length=pack.rounds[i].answers.length;
  if(!isTeam(r.turn)||!['play','complete'].includes(r.phase)||!Number.isInteger(r.strikes)||r.strikes<0||r.strikes>5||r.owners.length!==length||!r.owners.every(t=>t===null||isTeam(t))||!r.revealed.every(n=>Number.isInteger(n)&&n>=0&&n<length)||new Set(r.revealed).size!==r.revealed.length||!r.legacyPoints?.every(Number.isInteger)||r.legacyPoints.length!==2)throw Error('Invalid round.');
  if(r.owners.some((t,n)=>isTeam(t)&&!r.revealed.includes(n)))throw Error('Invalid answer ownership.');
 });
 if(!durations.includes(s.fast.duration)||!['ready','running','paused','ended'].includes(s.fast.status)||!Number.isFinite(s.fast.remaining)||s.fast.remaining<0||(s.fast.status==='running'&&!Number.isFinite(s.fast.endAt))||s.fast.selections.length!==2)throw Error('Invalid final round.');
 s.fast.selections.forEach(row=>{if(row.length!==pack.fast.length||!row.every((n,i)=>n===null||(Number.isInteger(n)&&n>=-1&&n<pack.fast[i].answers.length)))throw Error('Invalid final answers.');});
 return s;
}
export function transition(state, action) {
 const s=copy(state),r=s.rounds[s.currentRound],q=s.pack.rounds[s.currentRound],onRound=s.screen==='round';
 switch(action.type){
  case 'REVEAL': {
   const i=action.index;
   if(!onRound||r.phase!=='play'||!Number.isInteger(i)||i<0||i>=q.answers.length||r.revealed.includes(i))break;
   r.revealed.push(i);r.owners[i]=r.turn;r.lastResult={kind:'correct',team:r.turn,points:q.answers[i].points};
   if(r.revealed.length===q.answers.length){r.phase='complete';r.closedReason='all-found';}
   break;
  }
  case 'CONTROL': if(onRound&&r.phase==='play'&&isTeam(action.team)){r.turn=action.team;r.lastResult=null;}break;
  case 'STRIKE': if(onRound&&r.phase==='play'){
   r.lastResult={kind:'miss',team:r.turn};r.strikes++;
   if(r.strikes===5){r.phase='complete';r.closedReason='five-strikes';r.revealed=q.answers.map((_,i)=>i);}
   else r.turn=1-r.turn;
  }break;
  case 'NEXT': if(!onRound||r.phase!=='complete')break;if(s.currentRound<s.rounds.length-1)s.currentRound++;else s.screen='fast';break;
  case 'GO_ROUND': if(Number.isInteger(action.index)&&action.index>=0&&action.index<s.rounds.length){s.currentRound=action.index;s.screen='round';}break;
  case 'GO_FAST': s.screen='fast';break;
  case 'FAST_START': if(['ready','paused'].includes(s.fast.status)&&s.fast.remaining>0){s.fast.status='running';s.fast.endAt=action.now+s.fast.remaining;}break;
  case 'FAST_PAUSE': if(s.fast.status==='running'){s.fast.remaining=remainingTime(s,action.now);s.fast.endAt=null;s.fast.status=s.fast.remaining?'paused':'ended';}break;
  case 'FAST_EXPIRE': if(s.fast.status==='running'&&remainingTime(s,action.now)===0){s.fast.status='ended';s.fast.remaining=0;s.fast.endAt=null;}break;
  case 'FAST_RESET_TIMER': s.fast.status='ready';s.fast.remaining=s.fast.duration*1000;s.fast.endAt=null;break;
  case 'FAST_SCORE': s.screen='fast-score';if(s.fast.status==='running'){s.fast.remaining=remainingTime(s,action.now);s.fast.status=s.fast.remaining?'paused':'ended';s.fast.endAt=null;}break;
  case 'FAST_SELECT': {
   const {team:t,question:i,answer:a}=action;
   if(isTeam(t)&&Number.isInteger(i)&&i>=0&&i<s.pack.fast.length&&Number.isInteger(a)&&a>=-1&&a<s.pack.fast[i].answers.length)s.fast.selections[t][i]=a;
   break;
  }
  case 'FAST_MARK_REMAINING': s.fast.selections=s.fast.selections.map(row=>row.map(n=>n===null?-1:n));break;
  case 'RESULTS': if(fastComplete(s)){s.screen='results';if(s.fast.status==='running'){s.fast.remaining=remainingTime(s,action.now);s.fast.status='paused';s.fast.endAt=null;}}break;
  case 'TEAMS': if(Array.isArray(action.names)&&action.names.length===2)s.teams=action.names.map((n,i)=>String(n).trim().slice(0,28)||`Team ${i+1}`);break;
  case 'ADJUST_POINTS': if(isTeam(action.team)&&Number.isInteger(action.delta)&&Math.abs(action.delta)<=99999&&Math.abs(totals(s)[action.team]+action.delta)<=99999)s.adjustments[action.team]+=action.delta;break;
  case 'SET_TOTALS': {const current=totals(s);if(action.scores?.length===2&&action.scores.every(n=>Number.isInteger(n)&&Math.abs(n)<=99999))s.adjustments=s.adjustments.map((n,i)=>n+action.scores[i]-current[i]);break;}
  case 'DURATION': if(durations.includes(action.seconds)&&s.fast.status!=='running'){s.fast.duration=action.seconds;s.fast.remaining=action.seconds*1000;s.fast.status='ready';s.fast.endAt=null;}break;
  case 'RESET_ROUND': if(onRound)s.rounds[s.currentRound]=blankRound(q,s.currentRound,s.startingTeam);break;
 }
 return s;
}
