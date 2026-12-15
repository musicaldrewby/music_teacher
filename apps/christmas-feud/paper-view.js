import {BUILTIN_PACKS} from './games.js';
import {roundPoints, totals, fastPoints, remainingTime, thinkLeft, fastComplete} from './engine.js';

const h = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const b = (action,label,cls='',attrs='') => `<button type="button" class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
export const answerPDF = '<a class="secondary" href="./assets/Christmas-Feud-All-Answer-Keys.pdf" target="_blank" rel="noopener">Printable answer keys · all 6 games</a>';
export const sheetPDF = '<a class="secondary" href="./assets/Christmas-Feud-Final-Answer-Sheets.pdf" target="_blank" rel="noopener">Printable final-round sheets · all 6 games</a>';
export const musicChart = '<a class="secondary" href="./assets/Snow-on-the-Keys.pdf" target="_blank" rel="noopener">Writing music · lead sheet</a>';
const footer = items => `<nav class="paper-controls host-only" aria-label="Game controls">${items.map((item,i)=>b(item.action,h(item.label),`paper-control control-${i+1}`,`${item.disabled?'disabled':''} ${item.attrs||''}`)).join('')}</nav>`;
function scores(state) {
 const values=totals(state),r=state.rounds[state.currentRound],onRound=state.screen==='round',playing=onRound&&r.phase==='play';
 return [0,1].map(t=>`<button class="paper-team team-${t} ${playing&&r.turn===t?'is-playing':''}" data-action="control" data-team="${t}" ${playing?'':'disabled'} aria-label="${h(state.teams[t])}, ${values[t]} points${playing?' — make it this team’s turn':''}" ${playing?`aria-pressed="${r.turn===t}"`:''}><span class="paper-team-name fit-paper-text">${h(state.teams[t])}</span><strong class="paper-team-number fit-paper-text">${values[t]}</strong></button>${b('adjust-score','+ / − POINTS',`paper-adjust adjust-${t} host-only`,`data-team="${t}" aria-label="Adjust points for ${h(state.teams[t])}"`)}`).join('');
}
function homeScores(all){return `<div class="paper-team team-0"><span class="paper-team-name">FESTIVE<br>${all.length===1?'GAME':'GAMES'}</span><strong class="paper-team-number">${all.length}</strong></div><div class="paper-team team-1"><span class="paper-team-name">QUESTIONS</span><strong class="paper-team-number">${all.reduce((n,p)=>n+p.rounds.length+p.fast.length,0)}</strong></div>`;}
function banner(text,sub=''){return `<section class="paper-question"><h1 class="fit-paper-text">${h(text)}</h1>${sub?`<p>${h(sub)}</p>`:''}</section>`;}
const strikeSlots = n => `<aside class="paper-strikes five-strikes" aria-label="${n} of 5 shared misses"><strong class="misses-title">MISSES</strong><div class="five-slots">${[0,1,2,3,4].map(i=>`<span class="paper-strike ${i<n?'filled':''}" aria-hidden="true">${i<n?'×':`<small>${i+1}</small>`}</span>`).join('')}</div><span class="misses-count">${n} OF 5</span></aside>`;
const board = (content,cls='',style='') => `<section class="paper-board ${cls}" ${style?`style="${style}"`:''}>${content}</section>`;
function packCard(p,i) {
 const fresh = i>=3 && i<6;
 const slot = i<6 ? ` style="grid-area:${i%3+1} / ${i<3?1:2}"` : '';
 const description = (p.description||p.subtitle||'').replace(/Fast Money(?: round)?/g,'final round');
 return `<button class="paper-pack${fresh?' new-pack':''}" data-action="select-pack" data-id="${h(p.id)}"${slot}>
   <span class="pack-number">${i+1}</span>
   <span class="pack-meta">${fresh?'<b>New</b> ':''}${p.rounds.length} rounds + final</span>
   <span class="pack-title fit-paper-text">${h(p.title)}</span>
   <span class="pack-description">${h(description)}</span>
 </button>`;
}
function home({state,packs:all}){
 return homeScores(all)+banner('Choose your Christmas game')+board(`<div class="paper-pack-list">${all.map(packCard).join('')}</div>`,'home-board')+footer([{action:'rules',label:'HOW TO PLAY'},{action:'editor',label:'EDIT GAMES'},{action:state?'resume':'intro',label:state?(state.screen==='results'?'LAST RESULTS':'RESUME GAME'):'PLAY INTRO'},{action:'paper-menu',label:'TEACHER MENU'}]);
}
function sheetLink(pack) {
 const i=BUILTIN_PACKS.findIndex(p=>p.id===pack.id && p.fast.length===pack.fast.length &&
   p.fast.every((q,j)=>q.prompt===pack.fast[j].prompt));
 if(i<0) return '';
 return '<a class="print-team" href="./assets/Christmas-Feud-Final-Answer-Sheets.pdf#page='+(i+1)+'" target="_blank" rel="noopener">Print team sheets</a>';
}
function setup({state,selectedPack:p}){
 return homeScores([p])+banner('Meet the teams')+board(`<form id="setup-form" class="paper-setup classroom-setup"><h2>${h(p.title)}</h2><div class="team-fields"><label class="field">Team one<input name="team0" maxlength="28" value="${h(state?.teams[0]||'The Reindeer')}" required autocomplete="off"></label><label class="field">Team two<input name="team1" maxlength="28" value="${h(state?.teams[1]||'The Elves')}" required autocomplete="off"></label></div><div class="team-fields setup-options"><label class="field">Who starts round one?<select name="startingTeam"><option value="0">Team one</option><option value="1">Team two</option></select></label><label class="field">Final-round writing time<select name="duration">${[30,45,60,90,120].map(n=>`<option value="${n}" ${n===90?'selected':''}>${n} seconds${n===90?' · recommended':''}</option>`).join('')}</select></label></div><div class="preflight">
 <label><input type="checkbox" name="thinking" ${state?.thinking?.enabled?'checked':''}> 10-second thinking timer</label>
 <label><input type="checkbox" name="dual"> Teacher panel + audience window</label>
 </div><button class="primary" type="submit">Start the game</button><p class="setup-tip">A correct guess earns points and another turn. A miss switches teams.</p><p class="dual-tip">Extend your display. Project only the audience window to keep answers private.</p></form>`,'setup-board')+footer([{action:'home',label:'ALL GAMES'},{action:'rules',label:'HOW TO PLAY'},{action:'start-form',label:'START GAME'},{action:'paper-menu',label:'TEACHER MENU'}]);
}
function clockOrnament(s,audience){
 const c=s.thinking, active=c.endAt!==null, seconds=Math.ceil(thinkLeft(s)/1000);
 const label=active?'Pause':seconds===0?'Restart':c.remaining<10000?'Resume':'Start';
 const ornament=`<span class="ornament-face"><span class="glass-fill"></span><strong data-thinking>${seconds}</strong><small>SECONDS</small></span>`;
 return `<aside class="thinking-clock" aria-label="Thinking time">
  ${audience?ornament:`<button data-action="think-toggle" class="ornament-switch" aria-label="${label} thinking timer">${ornament}<span class="timer-action">${label}</span></button>
  <div class="time-options">${b('think-reset','Reset') }${b('think-off','Off')}</div>`}
 </aside>`;
}
function round({state,history,audience,privateBoard}){
 const r=state.rounds[state.currentRound],q=state.pack.rounds[state.currentRound],done=r.phase==='complete',host=privateBoard&&!audience;
 const turnText=done?'ROUND COMPLETE':`${state.teams[r.turn]} · YOUR TURN`;
 let status=done?(r.closedReason==='five-strikes'?'Five misses · remaining answers shown without extra points.':r.closedReason==='earlier-rules'?'Completed round · previous points kept.':'All answers found · each team keeps its points.'):'Correct = points + another guess. Wrong = switch teams.';
 if(!done&&r.lastResult?.kind==='correct')status=`+${r.lastResult.points} to ${state.teams[r.lastResult.team]} · guess again!`;
 if(!done&&r.lastResult?.kind==='miss')status=`Miss ${r.strikes} of 5 · next guess for ${state.teams[r.turn]}.`;
 const tiles=q.answers.map((a,i)=>{
  const shown=r.revealed.includes(i),owner=r.owners[i],earned=owner===0||owner===1;
  const credit=earned?state.teams[owner]:'Not scored';
  const title=shown?`${i+1}. ${a.text}, ${a.points} points. ${earned?'Earned by '+credit:credit}`:
   host?`Give ${a.points} points to ${state.teams[r.turn]} for ${a.text}`:`Reveal answer ${i+1} for ${state.teams[r.turn]}`;
  const copy=`<span class="paper-answer-copy"><span class="paper-answer-text fit-paper-text">${h(a.text)}</span>
   <small class="answer-credit">${h(shown?credit:a.aliases||'Tap to award')}</small></span>
   <span class="paper-answer-points">${a.points}</span>`;
  return `<button class="paper-answer ${shown?'open':host?'answer-hint':''} ${earned?'earned owner-'+owner:''}"
    data-action="reveal" data-index="${i}" ${shown||done||audience?'disabled':''} aria-label="${h(title)}">
    <span class="paper-rank">${i+1}</span><span class="paper-answer-pocket">${shown||host?copy:'<span class="paper-flap" aria-hidden="true"></span>'}</span></button>`;
 }).join('');
 const teacherTools=host?b('hide-panel','Hide answers','host-dock host-only'):b('panel','Teacher panel','host-dock host-only');
 const clock=done?'':state.thinking.enabled?clockOrnament(state,audience):b('think-on','10s timer','timer-enable host-only');
 return scores(state)+banner(q.prompt)+`<div class="class-turn-banner ${done?'round-complete':'turn-'+r.turn}" role="status" aria-live="polite"><strong class="fit-paper-text">${h(turnText)}</strong></div>`+strikeSlots(r.strikes)+clock+teacherTools+
 board(tiles,'answers-board classroom-answers',`--rows:${q.answers.length}`)+
 `<p class="paper-round-status" role="status">${h(status)}</p>`+
 footer([{action:'strike',label:'× WRONG ANSWER',disabled:done},{action:'undo',label:'UNDO',disabled:!history.length},host?{action:'audience',label:'SHOW AUDIENCE'}:{action:'key',label:'ANSWER KEY'},{action:'next',label:state.currentRound===state.rounds.length-1?'FINAL ROUND':'NEXT ROUND',disabled:!done}]);
}
function fast({state,history,audience,prefs={}}){
 const f=state.fast,ready=f.status==='ready',ended=f.status==='ended',playing=f.status==='running';
 const heading=ready?'Final round · Listen first':playing?'Final round · Write your answers':ended?'Time’s up! Pencils down.':'Final round · Paused';
 const instruction=ready?(audience?'Pencils down until the timer starts.':'Tap a question to highlight it. Press Start Timer when both teams are ready.'):
  ended?'Hand your answer sheets to the teacher.':playing?'Write one answer for each question. Both teams can earn points for the same answer.':'Keep your place. Wait for the timer to resume.';
 const questions=state.pack.fast.map((q,i)=>{
  const selected=ready&&f.focus===i;
  const row=`<b>${i+1}</b><span class="fit-paper-text">${h(q.prompt)}</span>`;
  const classes=`paper-fast-question cream-sheet${selected?' reading':''}`;
  return ready&&!audience?b('read-question',row,classes,`data-index="${i}" aria-pressed="${selected}"`):`<div class="${classes}">${row}</div>`;
 }).join('');
 const on=prefs.writingMusic!==false;
 const controls=audience?'':`<aside class="music-wing host-only" aria-label="Writing music">
   <div class="music-card">
    <button type="button" data-action="music-toggle" aria-pressed="${on}" aria-label="Writing music" class="music-switch"><span aria-hidden="true">♫</span> Music ${on?'on':'off'}</button>
    <input type="range" min="0" max="100" step="5" value="${Math.round((prefs.musicVolume??.4)*100)}" aria-label="Writing music volume" id="writing-volume">
    <small data-music-caption>${prefs.muted||prefs.volume===0?'Game sound muted':!on||prefs.musicVolume===0?'Music off':'Snow on the Keys'}</small>
   </div>
   ${ready?sheetLink(state.pack):''}
  </aside>`;
 return scores(state)+banner(heading)+board(`<div class="paper-fast-questions" style="--lines:${state.pack.fast.length}">${questions}</div>`,'fast-board')+
  `<div class="paper-timer"><strong data-clock>${Math.ceil(remainingTime(state)/1000)}</strong><span>SECONDS</span></div>
  ${controls}<p class="paper-round-status">${h(instruction)}</p>`+
  footer([{action:'fast-score',label:'SCORE ANSWERS'},{action:'undo',label:'UNDO',disabled:!history.length},
   {action:playing?'timer-pause':'timer-start',label:playing?'PAUSE':ready?'START TIMER':ended?'TIME’S UP':'RESUME',disabled:ended},
   {action:'timer-reset',label:'RESET TIMER',disabled:ready}]);
}
function fastScore({state,history,audience,entryOpen}){
 const count=state.pack.fast.length, done=fastComplete(state);
 const completed=state.fast.selections.flat().filter(v=>v!==null).length;
 if(audience||!entryOpen){
  return scores(state)+banner('Final round')+board(`<div class="sealed-wait">
    <div class="sealed-letter"><i></i></div>
    <h2>${audience?'The answers are sealed!':'Ready to score the sheets?'}</h2>
    <p>${audience?'The reveal starts soon.':'Use a separate audience window or freeze the projector before opening the answer sheets.'}</p>
   </div>`,'sealed-board')+footer([{action:'fast',label:'QUESTIONS'},{action:'undo',label:'UNDO',disabled:!history.length},{action:'enter-final',label:'ENTER ANSWERS'},{action:'audience',label:'AUDIENCE'}]);
 }
 const rows=state.pack.fast.map((q,i)=>`<div class="paper-score-row">
  <p><b>${i+1}.</b> ${h(q.prompt)}</p>
  ${[0,1].map(t=>{
   const v=state.fast.selections[t][i],word=state.fast.written[t][i];
   return `<div class="score-choice">
    <select data-fast-team="${t}" data-fast-question="${i}" aria-label="${h(state.teams[t])} answer for question ${i+1}">
    <option value="" disabled ${v===null?'selected':''}>Choose answer</option>
    <option value="-1" ${v===-1?'selected':''}>No match · 0</option>
    ${q.answers.map((a,j)=>`<option value="${j}" ${v===j?'selected':''}>${h(a.text)} · ${a.points}</option>`).join('')}</select>
    ${b('write-final','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m4 16 12-12 4 4L8 20H4zM13 7l4 4"/></svg>',word?'has-word':'',`data-team="${t}" data-index="${i}" aria-label="Write ${h(state.teams[t])} response for question ${i+1}"`)}
    ${word?`<small>${h(word)}</small>`:''}</div>`;
  }).join('')}</div>`).join('');
 return scores(state)+banner('Teacher only · score the sheets')+
 board(`<div class="paper-fast-score cream-sheet"><div class="paper-score-head"><span>Question</span><span>${h(state.teams[0])}</span><span>${h(state.teams[1])}</span></div>
  ${rows}<div class="paper-score-total"><span>Final-round points</span><strong>${fastPoints(state,0)}</strong><strong>${fastPoints(state,1)}</strong></div></div>`,'fast-score-board')+
 `<p class="paper-round-status">${completed} of ${count*2} marked · Pencil lets you type the team's own words</p>`+
 footer([{action:'seal-final',label:'HIDE SHEETS'},{action:'undo',label:'UNDO',disabled:!history.length},{action:'stage-final',label:'BEGIN REVEALS',disabled:!done},done?{action:'teacher',label:'TEACHER'}:{action:'mark-rest-zero',label:'MARK REST 0'}]);
}
function revealShow({state,history}){
 const f=state.fast,rolling=f.cueEnds!==null,last=f.revealed===state.pack.fast.length;
 const show=f.revealed>0&&!rolling,i=rolling?f.revealed:Math.max(0,f.revealed-1),q=state.pack.fast[i];
 const cards=[0,1].map(t=>{
  const a=show?q.answers[f.selections[t][i]]:null;
  const label=show?f.written[t][i]||a?.text||'No match':'';
  return `<div class="final-team final-team-${t}"><h3 class="fit-paper-text">${h(state.teams[t])}</h3>
    <div class="final-card ${show?'unsealed':'sealed'}">${show?`<strong class="final-answer fit-paper-text">${h(label)}</strong><span class="final-value">+${a?.points||0}</span>`:'<div class="sealed-letter"><i></i></div>'}</div>
   </div>`;
 }).join('');
 return scores(state)+banner(q.prompt)+board(`<div class="showdown ${rolling?'rolling':''}">
  <div class="reveal-progress">FINAL ROUND <span>✦</span> QUESTION ${i+1} OF ${state.pack.fast.length}</div>
  <div class="final-pair">${cards}</div>
  <div class="show-progress">${state.pack.fast.map((_,j)=>`<i class="${j<f.revealed?'done':j===i?'now':''}"></i>`).join('')}</div>
  </div>`,'show-board')+footer([{action:'fast-score',label:'EDIT SHEETS',disabled:rolling},{action:'undo',label:rolling?'CANCEL':'UNDO',disabled:!history.length},
  {action:last?'results':'cue-final',label:last?'SHOW WINNER':rolling?'DRUMROLL…':`REVEAL ${f.revealed+1}`,disabled:rolling},
  {action:'teacher',label:'TEACHER',disabled:rolling}]);
}
function results({state,breakdown}){
 const ts=totals(state),tie=ts[0]===ts[1],winner=ts[0]>ts[1]?0:1;
 if(breakdown)return scoreTable({state});
 return scores(state)+banner(tie?'A festive tie!':`${state.teams[winner]} win!`)+
 board(`<div class="championship">
  <div class="cup-stars" aria-hidden="true">${Array.from({length:12},(_,i)=>`<i style="--i:${i}">✦</i>`).join('')}</div>
  <img class="winner-cup" src="./assets/holiday-cup.svg" alt="Christmas championship trophy">
  <div class="champion-ribbon"><span class="fit-paper-text">${tie?'Joint champions':h(state.teams[winner])}</span></div>
  <div class="champion-score">${tie?`${ts[0]} points each`:`${Math.max(...ts)} points`}</div>
  </div>`,'trophy-board')+
 footer([{action:'home',label:'ALL GAMES'},{action:'replay',label:'PLAY AGAIN'},{action:'breakdown',label:'SCORE DETAILS'},{action:'teacher',label:'TEACHER'}]);
}
function scoreTable({state}){ const score=totals(state),tie=score[0]===score[1],winner=score[0]>score[1]?0:1;
 return scores(state)+banner(tie?'A festive tie!':`${state.teams[winner]} win!`)+board(`<div class="paper-results cream-sheet"><p class="results-subtitle">${h(state.pack.title)} · Final scores</p><table><thead><tr><th>Round</th><th>${h(state.teams[0])}</th><th>${h(state.teams[1])}</th></tr></thead><tbody>${state.rounds.map((r,i)=>`<tr><td>Round ${i+1}${r.phase==='complete'?'':' · in progress'}</td><td>${roundPoints(state,0,i)}</td><td>${roundPoints(state,1,i)}</td></tr>`).join('')}<tr><td>Final round</td><td>${fastPoints(state,0)}</td><td>${fastPoints(state,1)}</td></tr>${state.adjustments.some(n=>n)?`<tr><td>Teacher adjustment</td><td>${state.adjustments[0]}</td><td>${state.adjustments[1]}</td></tr>`:''}</tbody><tfoot><tr><td>Total</td><td>${score[0]}</td><td>${score[1]}</td></tr></tfoot></table><p class="results-congrats">A round of applause for both teams!</p></div>`,'results-board')+footer([{action:'home',label:'ALL GAMES'},{action:'replay',label:'PLAY AGAIN'},{action:'breakdown',label:'SHOW TROPHY'},{action:'teacher',label:'TEACHER'}]);
}
// Printed motifs on the three unused paper squares beside the stage.
const prints=`<svg class="margin-prints" viewBox="0 0 100 285" aria-hidden="true">
 <g class="print-star" transform="translate(50 48) rotate(-7)">
  <path fill="#bb782a" d="M0-35 8-10 33-10 13 6 20 31 0 16 -21 31 -13 6 -33-10 -8-10Z"/>
  <path fill="#e7ac44" d="M0-35 0 0 -8-10ZM33-10 0 0 13 6ZM20 31 0 0 0 16ZM-21 31 0 0 -13 6ZM-33-10 0 0 -8-10Z"/>
 </g>
 <g transform="translate(50 147) rotate(4)">
  <path fill="#785033" d="M-5 15H5V32H-5Z"/>
  <path fill="#18583e" d="M0-33 17-10 10-11 24 5 15 4 31 22Q0 28 -31 22L-15 4 -24 5 -10-11 -17-10Z"/>
  <path fill="none" stroke="#f2cf7d" stroke-width="2.4" d="M-13-7Q0 1 14-8M-18 9Q1 18 20 9"/>
  <g fill="#c0332d"><circle cy="-15" r="3.6"/><circle cx="-7" cy="4" r="3.5"/><circle cx="10" cy="15" r="3.6"/></g>
 </g>
 <g transform="translate(50 240) rotate(9)" fill="none" stroke="#a73131" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round">
  ${Array.from({length:6},(_,i)=>`<path transform="rotate(${i*60})" d="M0 0V-31M-9-24 0-16 9-24M0-11 9.5-5.5"/>`).join('')}
 </g>
</svg>`;

// Fill the four paper tabs in the illustration with the class's progress.
function audienceProgress(state){
 if(!state)return '';
 const {rounds,currentRound,screen,fast}=state,playing=screen==='round',finished=screen==='results';
 const tabs=rounds.length===3
   ? rounds.map((r,i)=>[`Round ${i+1}`,playing&&currentRound===i,r.phase==='complete'])
   : [[`${rounds.length} rounds`,false,false],[`${rounds.filter(r=>r.phase==='complete').length} done`,false,false],[playing?`Round ${currentRound+1}`:'Final',playing,false]];
 tabs.push([finished?'Final scores':'Final round',!playing,fast.revealed===state.pack.fast.length]);
 return `<aside class="audience-steps" aria-label="Game progress">${tabs.map(([text,active,done],i)=>
  `<span class="paper-control control-${i+1}" ${active?'aria-current="step"':''}>${done?'<b>✓</b>':active?'<b aria-hidden="true">★</b>':''}${text}</span>`).join('')}</aside>`;
}

export function paperScene(options){
 const {state,view,audience}=options;let content='',kind='home';
 if(audience&&!state)content=banner('Your game will appear here')+board('<div class="cream-sheet fast-paper-ready"><h2>Christmas Feud</h2><p>Waiting for the host to start the game.</p></div>');
 else if(view==='home'&&!audience)content=home(options);
 else if(view==='setup'&&!audience){kind='setup';content=setup(options);}
 else if(state){kind=state.screen;content=state.screen==='round'?round(options):state.screen==='fast'?fast(options):state.screen==='fast-score'?fastScore(options):state.screen==='fast-reveal'?revealShow(options):results(options);}
 else content=home(options);
 const privateView=options.privateBoard&&!audience&&kind==='round';
 const label=kind==='round'?`ROUND ${state.currentRound+1} · TEACHER MENU`:'TEACHER MENU';
 const header=audience?`<span class="paper-menu-tab fit-paper-text">${h(state?.pack.title||'Christmas Feud')}</span>`:
  `<button data-action="paper-menu" class="paper-menu-tab host-only">${h(label)}</button><button class="paper-logo-button" data-action="home" aria-label="Christmas Feud home"></button>`;
 return `<main class="paper-stage ${kind}-stage ${audience?'audience-stage':privateView?'private-stage':''}" aria-label="Christmas Feud paper theater"><img class="paper-stage-art" src="./assets/paper-stage.png" alt="" draggable="false"><header class="paper-header">${header}</header>${kind==='round'?'':prints}${content}${audience?audienceProgress(state):''}</main>`;
}
