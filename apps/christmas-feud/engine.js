export const copy = value => structuredClone(value);
const blankRound = () => ({revealed: [], scored: [], strikes: 0, phase: 'faceoff', control: null, stealHit: false, award: null});
export function validatePack(input) {
  if (!input || typeof input !== 'object') throw new Error('Choose a game file with a title, main rounds, and Fast Money questions.');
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
  return {id:text(input.id,'Game ID',100),title:text(input.title,'Game title',60),subtitle:typeof input.subtitle==='string'?input.subtitle.slice(0,90):'Your classroom game',description:typeof input.description==='string'?input.description.slice(0,240):'',icon:['tree','gift','music'].includes(input.icon)?input.icon:'gift',color:['green','red','gold'].includes(input.color)?input.color:'green',rounds:qs(input.rounds,'Main rounds',1,12),fast:qs(input.fast,'Fast Money',1,8)};
}
export function createGame(pack, teams = ['The Reindeer','The Elves'], duration = 30) {
  pack = validatePack(pack);
  return {version:1,pack,teams:teams.map((n,i)=>String(n).trim().slice(0,28)||`Team ${i+1}`),adjustments:[0,0],screen:'round',currentRound:0,rounds:pack.rounds.map(blankRound),fast:{duration,status:'ready',remaining:duration*1000,endAt:null,selections:[pack.fast.map(()=>null),pack.fast.map(()=>null)]}};
}
export const roundPot = (s,i=s.currentRound) => s.rounds[i].scored.reduce((sum,n)=>sum+s.pack.rounds[i].answers[n].points,0);
export const fastPoints = (s,t) => s.fast.selections[t].reduce((sum,a,q)=>sum+(Number.isInteger(a)&&a>=0?s.pack.fast[q].answers[a].points:0),0);
export const totals = s => [0,1].map(t=>s.adjustments[t]+s.rounds.reduce((sum,r)=>sum+(r.award?.team===t?r.award.points:0),0)+fastPoints(s,t));
export const remainingTime = (s,now=Date.now()) => s.fast.status==='running'?Math.max(0,s.fast.endAt-now):s.fast.remaining;
export const fastComplete = s => s.fast.selections.every(row=>row.every(n=>Number.isInteger(n)));
export function transition(state, action) {
  const s=copy(state), r=s.rounds[s.currentRound], q=s.pack.rounds[s.currentRound];
  const team = n => n===0 || n===1;
  const award = t => {if(r.award || !team(t))return; r.award={team:t,points:roundPot(s)};r.phase='awarded';};
  switch(action.type) {
    case 'REVEAL': {
      const i=action.index;
      if(!Number.isInteger(i)||i<0||i>=q.answers.length||r.revealed.includes(i)||(r.phase==='steal'&&r.stealHit))break;
      r.revealed.push(i);
      if(!r.award){r.scored.push(i);if(r.phase==='steal')r.stealHit=true;}
      break;
    }
    case 'CONTROL': if(team(action.team)&&['faceoff','play'].includes(r.phase)){r.control=action.team;r.phase='play';}break;
    case 'STRIKE': if(r.phase==='play'){r.strikes=Math.min(3,r.strikes+1);if(r.strikes===3)r.phase='steal';}break;
    case 'AWARD': if(r.phase==='play')award(r.control);else if(r.phase==='steal'&&r.stealHit)award(1-r.control);break;
    case 'MISS_STEAL': if(r.phase==='steal'&&!r.stealHit)award(r.control);break;
    case 'REVEAL_ALL': if(r.award)r.revealed=q.answers.map((_,i)=>i);break;
    case 'NEXT': if(!r.award)break;if(s.currentRound<s.rounds.length-1)s.currentRound++;else s.screen='fast';break;
    case 'GO_ROUND': if(Number.isInteger(action.index)&&action.index>=0&&action.index<s.rounds.length){s.currentRound=action.index;s.screen='round';}break;
    case 'GO_FAST': s.screen='fast';break;
    case 'FAST_START': if(['ready','paused'].includes(s.fast.status)){s.fast.status='running';s.fast.endAt=action.now+s.fast.remaining;}break;
    case 'FAST_PAUSE': if(s.fast.status==='running'){s.fast.remaining=remainingTime(s,action.now);s.fast.endAt=null;s.fast.status=s.fast.remaining?'paused':'ended';}break;
    case 'FAST_EXPIRE': if(s.fast.status==='running'&&remainingTime(s,action.now)===0){s.fast.status='ended';s.fast.remaining=0;s.fast.endAt=null;}break;
    case 'FAST_RESET_TIMER': s.fast.status='ready';s.fast.remaining=s.fast.duration*1000;s.fast.endAt=null;break;
    case 'FAST_SCORE': s.screen='fast-score';if(s.fast.status==='running'){s.fast.remaining=remainingTime(s,action.now);s.fast.status='paused';s.fast.endAt=null;}break;
    case 'FAST_SELECT': {
      const {team:t,question:i,answer:a}=action;
      if(team(t)&&Number.isInteger(i)&&i>=0&&i<s.pack.fast.length&&Number.isInteger(a)&&a>=-1&&a<s.pack.fast[i].answers.length)s.fast.selections[t][i]=a;
      break;
    }
    case 'RESULTS': if(fastComplete(s))s.screen='results';break;
    case 'TEAMS': if(Array.isArray(action.names)&&action.names.length===2)s.teams=action.names.map((n,i)=>String(n).trim().slice(0,28)||`Team ${i+1}`);break;
    case 'SET_TOTALS': {const current=totals(s);if(action.scores?.length===2&&action.scores.every(n=>Number.isInteger(n)&&Math.abs(n)<=99999))s.adjustments=s.adjustments.map((n,i)=>n+action.scores[i]-current[i]);break;}
    case 'DURATION': if([15,30,45,60,90,120].includes(action.seconds)){s.fast.duration=action.seconds;if(s.fast.status!=='running'){s.fast.remaining=action.seconds*1000;s.fast.status='ready';s.fast.endAt=null;}}break;
    case 'RESET_ROUND': s.rounds[s.currentRound]=blankRound();break;
  }
  return s;
}
