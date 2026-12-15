import {BUILTIN_PACKS} from './games.js';
import {setStage,openCurtains,animateChange,clearEffects} from './theater.js';
import {audienceState,thinkLeft,THINK_MS,copy,createGame,validatePack,transition,restoreGame,totals,remainingTime} from './engine.js';
import {paperScene,answerPDF,sheetPDF,musicChart} from './paper-view.js';
import {createWritingMusic} from './writing-music.js';

const $ = selector => document.querySelector(selector);
const h = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons = {
 tree:'<path d="m12 2-7 9h4l-6 8h18l-6-8h4z"/><path d="M12 19v3"/><path d="m9 13 6 3"/>',
 gift:'<rect x="3" y="9" width="18" height="4" rx="1"/><path d="M5 13v8h14v-8M12 9v12"/><path d="M12 9H8a3 3 0 1 1 3-3l1 3Zm0 0h4a3 3 0 1 0-3-3l-1 3Z"/>',
 music:'<path d="M10 17V5l10-2v12M10 9l10-2"/><ellipse cx="7" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/>',
 volume:'<path d="m11 4-6 5H2v6h3l6 5zM15 8a6 6 0 0 1 0 8M18 4a11 11 0 0 1 0 16"/>',
 mute:'<path d="m11 4-6 5H2v6h3l6 5zM16 9l6 6M22 9l-6 6"/>',
 expand:'<path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5"/>',
 people:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-4a6 6 0 0 1 12 0v4M16 4a3 3 0 0 1 0 6M18 13a5 5 0 0 1 3 4v4"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 play:'<path d="m8 4 12 8-12 8z"/>',
 pause:'<path d="M8 4v16M16 4v16"/>',
 edit:'<path d="m15 4 5 5M4 20l5-1L21 7a3.5 3.5 0 0 0-5-5L4 14z"/>',
 check:'<path d="m5 12 4 4L20 5"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 undo:'<path d="M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12"/>',
 settings:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="currentColor"/><circle cx="16" cy="17" r="3" fill="currentColor"/>',
 trophy:'<path d="M7 3h10v5a5 5 0 0 1-10 0V3ZM7 5H3v2a5 5 0 0 0 5 5M17 5h4v2a5 5 0 0 1-5 5M12 13v5M7 21h10M9 18h6v3"/>',
 key:'<circle cx="7" cy="8" r="4"/><path d="m10 11 10 10M16 17l3-3M19 20l3-3"/>',
 screen:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 22h8M12 17v5"/>',
 plus:'<path d="M12 4v16M4 12h16"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
 upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 8a3 3 0 0 1 6 0c0 2-3 2-3 5M12 17h.01"/>',
 home:'<path d="m3 10 9-8 9 8M5 9v12h14V9M10 21v-7h4v7"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.gift}</svg>`;
const btn = (action,label,cls='secondary',extra='') => `<button class="${cls}" data-action="${action}" ${extra}>${label}</button>`;
const STORAGE='christmas-feud-session-v3', DISPLAY='christmas-feud-display-v3', PACKS='christmas-feud-packs-v1', PREFS='christmas-feud-preferences-v1';
const audience = new URLSearchParams(location.search).get('screen')==='audience';
if(audience)document.body.classList.add('audience');
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
let storageWarning=false;
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{if(!storageWarning){storageWarning=true;toast('Saving is unavailable in this browser. Keep this tab open and export edited games.');}return false;}}
let customs=read(PACKS,[]);try{customs=customs.map(validatePack);}catch{customs=[];}
const packs=()=>[...BUILTIN_PACKS.map(p=>customs.find(c=>c.id===p.id)||p),...customs.filter(c=>!BUILTIN_PACKS.some(p=>p.id===c.id))];
let prefs={muted:false,volume:.55,writingMusic:true,musicVolume:.40,...read(PREFS,{})};
let loaded=audience?read(DISPLAY,null):read(STORAGE,null)||read('christmas-feud-session-v2',null)||read('christmas-feud-session-v1',null);
let state=null,history=[],migratedSession=false;
try{if(loaded?.state){
 state=restoreGame(loaded.state);
 migratedSession=loaded.state.version!==3;
 if(!migratedSession&&!audience)history=(loaded.history||[]).slice(-45).map(restoreGame);
}}catch{history=[];}
let privateBoard=false,entryOpen=false,breakdown=false,audienceWindow,applauseTimer;
let view=audience?'game':'home',selectedPack=null,editorDraft=null,editorDirty=false,toastTimer,strikeTimer,channel;
try{channel=new BroadcastChannel('christmas-feud-live-v3');}catch{}
function persist(effect=''){
 if(audience||!state)return;
 save(STORAGE,{state,history:history.slice(-45)});
 const packet={kind:'state',state:audienceState(state),effect};
 save(DISPLAY,packet);
 channel?.postMessage(packet);
}
function dispatch(action,{record=true,effect=''}={}){
 if(!state||audience)return false;
 const old=state,next=transition(state,{now:Date.now(),...action});
 if(JSON.stringify(next)===JSON.stringify(state))return false;
 if(record){history.push(old);if(history.length>45)history.shift();}
 if(action.type==='REVEAL')effect='answer';
 if(action.type==='STRIKE')effect=next.rounds[next.currentRound].strikes===5?'fifth':'strike';
 if(action.type==='ADJUST_POINTS')effect='points';
 if(next.screen!==old.screen){entryOpen=false;breakdown=false;}
 state=next;persist(effect);render(old,effect);return true;
}
function group(actions){
 if(!state||audience)return;
 const before=state;
 for(const a of actions)state=transition(state,{now:Date.now(),...a});
 if(JSON.stringify(before)===JSON.stringify(state))return;
 history.push(before);if(history.length>45)history.shift();
 persist('points');render(before,'points');
}
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3500);}
const sounds=Object.fromEntries(['theme','applause','crowd','strike','reveal','answer-1','answer-2','answer-3','top-answer','thinking-bell','drumroll','champions'].map(n=>{const a=new Audio(`./assets/${n}.mp3`);a.preload='auto';return [n,a];}));
let audioContext;
const writingMusic=createWritingMusic({
 load:async()=>{
  const response=await fetch(new URL('./assets/Snow-on-the-Keys.mp3',import.meta.url));
  if(!response.ok)throw Error('Writing track unavailable');
  return response.arrayBuffer();
 },
 notify:()=>toast('The music couldn’t load. The writing timer will continue.')
});
function syncMusic(){
 if(audience)return;
 const active=view==='game'&&state?.screen==='fast';
 const volume=prefs.writingMusic&&!prefs.muted?prefs.volume*prefs.musicVolume:0;
 if(active&&volume>0){
  primeAudio();
  if(audioContext)writingMusic.prepare(audioContext);
 }
 writingMusic.sync(audioContext,active?state.fast:null,volume);
 const toggle=$('[data-action="music-toggle"]');
 if(toggle){
  toggle.setAttribute('aria-pressed',String(prefs.writingMusic));
  toggle.lastChild.textContent=prefs.writingMusic?' Music on':' Music off';
  $('[data-music-caption]').textContent=prefs.muted||!prefs.volume?'Game sound muted':!volume?'Music off':'Snow on the Keys';
 }
}
function primeAudio(){
 if(audience||prefs.muted||prefs.volume<=0)return;
 try{const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(AudioContextClass&&!audioContext){
   audioContext=new AudioContextClass();
   audioContext.addEventListener('statechange',()=>writingMusic.resync());
  }if(audioContext?.state==='suspended')audioContext.resume().catch(()=>{});}catch{}
}
function fallbackBuzzer(){
 if(!audioContext||prefs.muted||prefs.volume<=0){toast('Sound could not play. Check Sound volume in Teacher Menu and your device volume.');return;}
 const play=()=>{
  const start=audioContext.currentTime+.01,output=audioContext.createGain(),filter=audioContext.createBiquadFilter();
  filter.type='lowpass';filter.frequency.value=900;filter.connect(output);output.connect(audioContext.destination);
  output.gain.setValueAtTime(0,start);output.gain.linearRampToValueAtTime(.13*prefs.volume,start+.025);output.gain.setValueAtTime(.13*prefs.volume,start+.55);output.gain.linearRampToValueAtTime(0,start+.65);
  [150,185].forEach((hz,i)=>{const tone=audioContext.createOscillator();tone.type='sawtooth';tone.frequency.value=hz;tone.connect(filter);tone.start(start);tone.stop(start+.67);tone.onended=()=>{tone.disconnect();if(i===1){filter.disconnect();output.disconnect();}};});
 };
 if(audioContext.state==='running')play();else audioContext.resume().then(play).catch(()=>toast('Use Turn sound on in Teacher Menu to enable audio.'));
}
function sound(name){
 if(audience)return;
 if(prefs.muted){if(name==='strike')toast('Sound is muted. Open Teacher Menu and select Turn sound on.');return;}
 if(prefs.volume<=0){if(name==='strike')toast('Sound volume is zero. Raise it in Teacher controls.');return;}
 primeAudio();const a=sounds[name];if(!a)return;
 const failed=()=>{if(name==='strike')fallbackBuzzer();else toast('Audio could not play. Open Teacher Menu and try Test buzzer.');};
 try{a.pause();a.currentTime=0;a.volume=prefs.volume*(name==='theme'?.45:name==='strike'?1:.8);a.play().catch(e=>{if(e.name!=='AbortError')failed();});}catch{failed();}
}
function wrongAnswerFeedback(){sound('strike');strikeEffect(1);}

function stopSounds(){writingMusic.cancel();clearTimeout(applauseTimer);Object.values(sounds).forEach(a=>a.pause());}
function strikeEffect(count){const el=$('#strike-overlay');el.innerHTML=Array(count).fill('<b>×</b>').join('');el.classList.remove('show');void el.offsetWidth;el.classList.add('show');clearTimeout(strikeTimer);strikeTimer=setTimeout(()=>el.classList.remove('show'),850);}
function openAudience(){
 const url=new URL(location.href);
 url.search='screen=audience';
 if(!audienceWindow||audienceWindow.closed)audienceWindow=window.open(url.href,'christmas-feud-audience');
 else audienceWindow.focus();
 if(!audienceWindow){toast('Allow pop-ups for this site, then open the audience window again.');return false;}
 setTimeout(()=>persist(),350);
 return true;
}
function panelGuide(){
 openModal('Set up the teacher panel',`<p>Keep this window on your computer. Put the <strong>audience window</strong> on the projector using an extended display.</p>
 <p>The class sees closed envelopes. You see the answers and point values, ready to tap.</p>
 <div class="teacher-actions">${btn('audience','Open audience window','secondary')}</div>
 <p class="note">If you mirror a single screen, the class will see your answers. Keep the board covered until the audience has its own window.</p>`,btn('show-panel','Show answers here','primary')+btn('close-modal','Keep covered','secondary'));
}
function writeResponse(t,i){
 const q=state.pack.fast[i],v=state.fast.selections[t][i];
 openModal(`${state.teams[t]} · Question ${i+1}`,`<h3>${h(q.prompt)}</h3>
 <form id="write-response"><input type="hidden" name="team" value="${t}"><input type="hidden" name="question" value="${i}">
 <label class="field">What the team wrote<input name="written" value="${h(state.fast.written[t][i])}" placeholder="Use their exact words" maxlength="90" autocomplete="off"></label>
 <label class="field">Score as<select name="answer"><option value="-1">No match · 0</option>${q.answers.map((a,j)=>`<option value="${j}" ${v===j?'selected':''}>${h(a.text)} · ${a.points}</option>`).join('')}</select></label></form>
 <p class="note">The reveal shows their wording and the points you select. Leave the wording blank to use the listed answer.</p>`,
 '<button class="primary" form="write-response" type="submit">Save response</button>'+btn('close-modal','Cancel','secondary'));
}
function scoreSelection(action){
 const panel=$('.paper-fast-score'),scroll=panel?.scrollTop||0;
 dispatch(action);
 const next=$('.paper-fast-score');
 if(next)next.scrollTop=scroll;
}
function correctCue(i){
 const q=state.pack.rounds[state.currentRound];
 const highest=q.answers.reduce((n,a,j)=>a.points>q.answers[n].points?j:n,0);
 sound(i===highest?'top-answer':'answer-'+(1+(state.rounds[state.currentRound].revealed.length-1)%3));
}
function openModal(title,body,footer='',cls=''){
 const m=$('#modal');m.className=cls;m.innerHTML=`<div class="modal-header"><h2 id="modal-title">${h(title)}</h2>${btn('close-modal',icon('close'),'icon-button','aria-label="Close dialog"')}</div><div class="modal-body">${body}</div>${footer?`<div class="modal-footer">${footer}</div>`:''}`;
 if(!m.open)m.showModal();
}
function closeModal(force=false){if(editorDirty&&!force&&!confirm('Discard your unsaved game edits?'))return;$('#modal').close();editorDraft=null;editorDirty=false;}
$('#modal').addEventListener('cancel',e=>{if(editorDirty){e.preventDefault();closeModal();}});

function render(old=null,effect=''){
 const lastFrame=effect==='champions'?$('#app .paper-stage'):null;
 $('#app').innerHTML=paperScene({state,view,selectedPack,packs:packs(),prefs,history,audience,privateBoard,entryOpen,breakdown});
 tickClock();fitPaperText();syncMusic();
 document.body.classList.toggle('in-roll',Boolean(state?.fast.cueEnds)&&view==='game');
 if(view==='game')animateChange(old,state,effect,lastFrame);
}
function fitPaperText(){
 document.querySelectorAll('.fit-paper-text').forEach(el=>{
  let size=parseFloat(getComputedStyle(el).fontSize),minimum=el.classList.contains('paper-answer-text')?Math.min(12,size*.55):Math.min(11,size*.48);
  for(let i=0;i<110&&(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)&&size>minimum;i++){size-=1;el.style.fontSize=size+'px';}
 });
}
window.addEventListener('resize',()=>{document.querySelectorAll('.fit-paper-text').forEach(el=>el.style.fontSize='');requestAnimationFrame(fitPaperText);});
function paperMenu(){
 if(state&&view==='game'){teacherModal();return;}
 openModal('Christmas Feud',`<p>Pick a game and name your teams. Correct answers earn points and another guess. Wrong answers switch teams.</p><div class="home-tools">${btn('rules','How to play','secondary')}${btn('editor','Edit games','secondary')}${btn('sound',prefs.muted?'Turn sound on':'Mute sound','secondary')}${btn('fullscreen','Full screen','secondary')}${btn('intro','Play intro','secondary')}${answerPDF}${sheetPDF}${musicChart}</div>`,btn('close-modal','Back to the theater','primary'));
}
function rules(){openModal('How to play',`<h3>Main rounds</h3><ol><li><strong>Make two teams.</strong> The setup screen lets you choose who starts. The starting team alternates each round.</li><li><strong>Follow the turn banner.</strong> It always names the team that should answer. You choose which student answers for the team.</li><li><strong>Correct answer: points and another guess.</strong> Reveal a match. Its printed points go straight to the current team, and that team guesses again.</li><li><strong>Wrong answer: switch teams.</strong> Press X Wrong answer. The buzzer plays, one shared miss is added, and the other team takes over.</li><li><strong>Five shared misses ends the round.</strong> All remaining answers appear without scoring. The round also ends when every answer is found. Press Next round to continue.</li></ol><h3>Where the points come from</h3><p>Games 1–3 keep their original scores. For games 4–6, we used published polls to write new questions. Each question splits 100 points among the selected answers in proportion to the poll results. More popular answers earn more points, and ties stay tied. The printable teacher keys show the figures and link to each poll.</p><h3>Projector and timer</h3><p>Select <strong>Teacher panel + audience window</strong> during setup, or choose <strong>Teacher panel</strong> on the board. Use an extended display and put only the audience window on the projector. Keep the teacher window on your own screen and tap the matching answer. Sound comes from the teacher window.</p><p>Turn on the 10-second timer in setup or on the board. Press the ornament to start, pause or resume. The bell leaves the turn with the team until you score the guess. Each guess resets the timer.</p><h3>Written final round</h3><p>Give each team one sheet and choose one writer. Read the questions first with pencils down. Tap a question to highlight it on both screens. When both teams are ready, press <strong>Start timer</strong>. Both teams have 90 seconds by default to discuss and write their answers.</p><p>The piano trio plays only during writing. Use Music on or off and the slider to change it separately from game sounds. Pause and Resume also control the music. Reset timer returns to reading.</p><p>Collect the sheets, then press Score answers. Keep the audience window on the projector or freeze the projector while you enter the answers. The pencil lets you use the team’s exact wording.  Select each team’s response for each question: matching answers earn their printed points at the reveal. Both teams may score the same answer. No match earns zero. Mark rest 0 fills only the still-unmarked answers. Choose Begin reveals, put the stage on the projector, then reveal one pair at a time. Show winner opens the trophy ceremony.</p><h3>Teacher controls</h3><p>Use + / − Points beside either scorecard to add or subtract points. Undo reverses the last action, including a fifth miss or a score adjustment. Tap a team’s scorecard if you need to change the turn manually.</p><div class="home-tools">${answerPDF}${sheetPDF}${musicChart}</div><p class="note">Original question sets © 2013 Not Just for Elementary, adapted from your supplied classroom games. Original answers and point values are preserved.</p>`,btn('close-modal','Got it','primary'));}
function keyModal(){const r=state.rounds[state.currentRound],q=state.pack.rounds[state.currentRound];openModal(`Round ${state.currentRound+1} answer key`,`<p class="teacher-note">Teacher view · Use the separate Audience screen on your classroom display to keep this key private.</p><h3>${h(q.prompt)}</h3><p class="key-turn">${r.phase==='play'?'Now playing: '+h(state.teams[r.turn])+' · a match earns its points immediately.':'This round is complete.'}</p><div class="key-list">${q.answers.map((a,i)=>`<div class="key-row"><span>${i+1}</span><p>${h(a.text)}${a.aliases?`<small>Also accept: ${h(a.aliases)}</small>`:''}</p><b>${a.points}</b>${btn('key-reveal',r.revealed.includes(i)?'Shown':'Give points','secondary small',`data-index="${i}" ${r.revealed.includes(i)||r.phase!=='play'?'disabled':''}`)}</div>`).join('')}</div>`,btn('close-modal','Back to board','primary'));}
function adjustmentModal(team){
 if(team!==0&&team!==1)return;
 openModal(`Adjust points · ${state.teams[team]}`,`<p class="adjust-current">Current score: <strong>${totals(state)[team]}</strong></p><div class="quick-adjust">${[1,5,10,-1,-5,-10].map(delta=>btn('quick-adjust',`${delta>0?'+':'−'}${Math.abs(delta)}`,'secondary',`data-team="${team}" data-delta="${delta}" aria-label="${delta>0?'Add':'Subtract'} ${Math.abs(delta)} points"`)).join('')}</div><form id="score-adjust-form"><input name="team" type="hidden" value="${team}"><div class="team-fields"><label class="field">Action<select name="operation"><option value="1">Add points</option><option value="-1">Subtract points</option></select></label><label class="field">Number of points<input name="amount" type="number" min="1" max="99999" step="1" value="10" required></label></div></form><p class="note">This changes only this team’s total. Use Undo on the board to reverse it.</p>`,`<button class="primary" type="submit" form="score-adjust-form">Apply points</button>${btn('close-modal','Cancel','secondary')}`);
}
function applyAdjustment(team,delta){if(dispatch({type:'ADJUST_POINTS',team,delta})){closeModal(true);toast(`${delta>0?'+':'−'}${Math.abs(delta)} points for ${state.teams[team]}.`);}else toast('Enter a valid adjustment. Scores must stay between −99,999 and 99,999.');}
function teacherModal(){const ts=totals(state);openModal('Teacher controls',`<div class="teacher-tools">${state.screen==='round'?btn('key','Answer key','secondary'):''}${btn('home','All games','secondary')}${btn('sound',prefs.muted?'Turn sound on':'Mute sound','secondary')}${btn('fullscreen','Full screen','secondary')}${answerPDF}${sheetPDF}${musicChart}<div class="round-picker">${state.pack.rounds.map((q,i)=>btn('round','Round '+(i+1),'secondary',`data-index="${i}"`)).join('')}${btn('fast','Final round','secondary')}</div></div><form id="teacher-form"><div class="team-fields">${[0,1].map(t=>`<div><label class="field">Team ${t+1} name<input name="name${t}" value="${h(state.teams[t])}" maxlength="28" required></label><label class="field">Team ${t+1} total<input name="score${t}" type="number" step="1" min="-99999" max="99999" value="${ts[t]}" required></label></div>`).join('')}</div><div class="team-fields"><label class="field">Final round time<select name="duration" ${state.fast.status==='running'?'disabled':''}>${[15,30,45,60,90,120].map(n=>`<option value="${n}" ${n===state.fast.duration?'selected':''}>${n} seconds</option>`).join('')}</select><small>${state.fast.status==='running'?'Pause the timer before changing its length.':'Changing the length resets the countdown.'}</small></label><label class="field">Sound volume<input name="volume" type="range" min="0" max="1" step=".05" value="${prefs.volume}"><small>Use Mute sound above to turn all audio off.</small></label></div></form><label class="clock-option"><input form="teacher-form" name="thinking" type="checkbox" ${state.thinking.enabled?'checked':''}> Enable the 10-second thinking timer</label><h3>Classroom display</h3><p>Open the audience window on a second display in extended mode. Choose Teacher panel on the board to keep the answers visible here. Keep this host window on your own screen. Scores and timers stay in sync. Sound plays from this computer.</p><div class="teacher-actions">${btn('test-buzzer',`${icon('volume')} Test buzzer`,'secondary')}${btn('audience',`${icon('screen')} Open audience screen`,'secondary')}${state.screen==='round'?btn(privateBoard?'hide-panel':'panel',privateBoard?'Hide answers':'Teacher panel','secondary'):''}${state.screen==='round'?btn('reset-round','Reset this round','secondary danger'):''}${btn('editor',`${icon('edit')} Edit games`,'secondary')}</div><p class="note">Your game and question edits are saved in this browser. Export edited games to keep a backup or move them to another computer.</p>`,`<button class="primary" type="submit" form="teacher-form">Save settings</button>${btn('close-modal','Close','secondary')}`);}
function resetRoundModal(){openModal('Reset this round?',`<p>This clears the answers, strikes, and earned points for Round ${state.currentRound+1}. Other rounds and Final round stay as they are. You can undo this reset.</p>`,btn('confirm-reset-round','Reset round','primary')+btn('teacher','Keep playing','secondary'));}

function newPack(){return {id:`custom-${Date.now()}`,title:'My classroom game',subtitle:'Made by you',description:'Your questions. Your classroom. Your game show.',icon:'gift',color:'green',rounds:[{prompt:'Write your first question here.',answers:[{text:'Top answer',points:50},{text:'Another answer',points:25}]}],fast:Array.from({length:5},(_,i)=>({prompt:`Final round question ${i+1}`,answers:[{text:'Top answer',points:50},{text:'Another answer',points:25}]}))};}
function editor(packId){if(!editorDraft){editorDraft=copy(packs().find(p=>p.id===packId)||packs()[0]);editorDirty=false;}renderEditor();}
function questionEditor(section,q,i){return `<div class="edit-question"><div class="edit-q-head"><b>${section==='rounds'?'ROUND':'FINAL ROUND'} ${i+1}</b>${btn('remove-question',icon('close'),'icon-button',`data-section="${section}" data-index="${i}" aria-label="Remove ${section==='rounds'?'round':'Final round question'} ${i+1}" ${editorDraft[section].length<=1?'disabled':''}`)}</div><label class="field">Question<textarea rows="2" data-edit-section="${section}" data-edit-question="${i}" data-edit-property="prompt" maxlength="300">${h(q.prompt)}</textarea></label><div class="edit-answer-labels"><span>Answer</span><span>Points</span><span></span></div><div class="edit-answers">${q.answers.map((a,j)=>`<div class="edit-answer"><input value="${h(a.text)}" data-edit-section="${section}" data-edit-question="${i}" data-edit-answer="${j}" data-edit-property="text" maxlength="100" aria-label="Answer ${j+1} for ${section} question ${i+1}"><input type="number" min="0" max="999" step="1" value="${a.points}" data-edit-section="${section}" data-edit-question="${i}" data-edit-answer="${j}" data-edit-property="points" aria-label="Points for answer ${j+1}">${btn('remove-answer',icon('close'),'icon-button',`data-section="${section}" data-index="${i}" data-answer="${j}" aria-label="Remove answer ${j+1}" ${q.answers.length<=2?'disabled':''}`)}</div>`).join('')}</div>${btn('add-answer',`${icon('plus')} Add answer`,'text-button',`data-section="${section}" data-index="${i}" ${q.answers.length>=12?'disabled':''}`)}</div>`;}
function renderEditor(){const d=editorDraft;openModal('Game editor',`<div class="editor"><div class="editor-top"><select id="editor-pack-select" aria-label="Choose game to edit">${packs().map(p=>`<option value="${h(p.id)}" ${p.id===d.id?'selected':''}>${h(p.title)}</option>`).join('')}${!packs().some(p=>p.id===d.id)?`<option value="${h(d.id)}" selected>${h(d.title)} · new</option>`:''}</select>${btn('new-pack',`${icon('plus')} New game`,'secondary small')}${btn('duplicate-pack','Duplicate','secondary small')}</div><p class="editor-description">Edits apply to new games and save in this browser. Export a backup to keep your question sets.</p><div class="team-fields"><label class="field">Game title<input data-edit-top="title" maxlength="60" value="${h(d.title)}"></label><label class="field">Card color<select data-edit-top="color"><option value="green" ${d.color==='green'?'selected':''}>Evergreen</option><option value="red" ${d.color==='red'?'selected':''}>Holly red</option><option value="gold" ${d.color==='gold'?'selected':''}>Christmas gold</option></select></label></div><label class="field">Short description<input data-edit-top="description" maxlength="240" value="${h(d.description)}"></label><section class="editor-section"><h3>Main rounds ${btn('add-question',`${icon('plus')} Add round`,'secondary small','data-section="rounds" '+(d.rounds.length>=12?'disabled':''))}</h3>${d.rounds.map((q,i)=>questionEditor('rounds',q,i)).join('')}</section><section class="editor-section"><h3>Final round ${btn('add-question',`${icon('plus')} Add question`,'secondary small','data-section="fast" '+(d.fast.length>=8?'disabled':''))}</h3>${d.fast.map((q,i)=>questionEditor('fast',q,i)).join('')}</section><div class="editor-bottom-actions">${btn('export-packs',`${icon('download')} Export all games`,'secondary small')}${btn('import-packs',`${icon('upload')} Import games`,'secondary small')}${BUILTIN_PACKS.some(p=>p.id===d.id)?btn('restore-pack','Restore this original','text-button small'):btn('delete-pack','Delete this game','text-button small')}<input type="file" id="import-file" accept="application/json,.json" hidden></div></div>`,`<span class="editor-status" id="editor-status">${editorDirty?'Unsaved changes':'Ready to edit'}</span>${btn('close-modal','Close','secondary')}${btn('save-pack','Save game','primary')}`,'editor-dialog');}
function dirty(){editorDirty=true;const s=$('#editor-status');if(s)s.textContent='Unsaved changes';}
function editorChangeAllowed(){return !editorDirty||confirm('Discard your unsaved game edits?');}
function savePack(){try{const valid=validatePack(editorDraft),next=[...customs.filter(p=>p.id!==valid.id),valid];if(!save(PACKS,next)){toast('Could not save the game. Export a backup before closing.');return;}customs=next;editorDraft=copy(valid);editorDirty=false;renderEditor();render();toast('Game saved. Your edits will appear in new games.');}catch(e){toast(e.message);}}
function exportPacks(){let list=packs();try{if(editorDirty){const draft=validatePack(editorDraft);list=[...list.filter(p=>p.id!==draft.id),draft];}const blob=new Blob([JSON.stringify({format:'christmas-feud-v1',games:list},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Christmas-Feud-Games.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Your game backup is downloading.');}catch(e){toast(e.message);}}
async function importPacks(file){if(!file)return;try{if(file.size>1000000)throw new Error('Choose a game file smaller than 1 MB.');const parsed=JSON.parse(await file.text()),list=Array.isArray(parsed.games)?parsed.games:[parsed];if(!list.length||list.length>30)throw new Error('Import between 1 and 30 games at a time.');const imported=list.map((p,i)=>validatePack({...p,id:`import-${Date.now()}-${i}`}));const next=[...customs,...imported];if(!save(PACKS,next))return;customs=next;editorDraft=copy(imported[0]);editorDirty=false;renderEditor();render();toast(`${imported.length} game${imported.length===1?'':'s'} imported as new copies.`);}catch(e){toast(e instanceof SyntaxError?'This file is not valid game JSON.':e.message);}}

document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-action]');if(!el||el.disabled)return;const action=el.dataset.action;
 if(audience)return;
 if(view==='game'&&state?.fast.cueEnds!=null&&action!=='undo')return;
 primeAudio();
 const i=Number(el.dataset.index),t=Number(el.dataset.team);
 switch(action){
  case 'paper-menu':paperMenu();break;
  case 'start-form':$('#setup-form')?.requestSubmit();break;
  case 'home':if($('#modal').open)closeModal(true);if(state?.fast.status==='running')dispatch({type:'FAST_PAUSE'},{record:false});if(state?.thinking.endAt!=null)dispatch({type:'THINK_TOGGLE'},{record:false});view='home';entryOpen=privateBoard=breakdown=false;clearEffects();stopSounds();render();window.scrollTo(0,0);break;
  case 'resume':view='game';render();break;
  case 'select-pack':selectedPack=packs().find(p=>p.id===el.dataset.id);view='setup';render();window.scrollTo(0,0);break;
  case 'replay':selectedPack=copy(state.pack);view='setup';render();window.scrollTo(0,0);break;
  case 'intro':if(!sounds.theme.paused){sounds.theme.pause();toast('Intro stopped.');}else if(prefs.muted)toast('Turn sound on to play the intro.');else sound('theme');break;
  case 'sound':prefs.muted=!prefs.muted;save(PREFS,prefs);if(prefs.muted)stopSounds();else if(state?.fast.status!=='running')sound('reveal');syncMusic();el.textContent=prefs.muted?'Turn sound on':'Mute sound';el.setAttribute('aria-label',prefs.muted?'Turn sound on':'Mute sound');el.setAttribute('aria-pressed',String(!prefs.muted));el.title=prefs.muted?'Sound off':'Sound on';break;
  case 'fullscreen':try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('Use your browser’s full-screen option.');}catch{toast('Use your browser’s full-screen option.');}break;
  case 'rules':rules();break;
  case 'close-modal':closeModal();break;
  case 'round':dispatch({type:'GO_ROUND',index:i});if($('#modal').open)closeModal(true);break;
  case 'fast':dispatch({type:'GO_FAST'});if($('#modal').open)closeModal(true);break;
  case 'control':dispatch({type:'CONTROL',team:t});break;
  case 'reveal':case 'key-reveal':
   if(dispatch({type:'REVEAL',index:i}))correctCue(i);
   if(action==='key-reveal')closeModal(true);
   break;
  case 'think-on':case 'think-off':
   dispatch({type:'THINK_ENABLE',enabled:action==='think-on'},{record:false});break;
  case 'think-toggle':dispatch({type:'THINK_TOGGLE'},{record:false});break;
  case 'think-reset':dispatch({type:'THINK_RESET'},{record:false});break;
  case 'panel':panelGuide();break;
  case 'show-panel':
   if(!audienceWindow||audienceWindow.closed){if(!openAudience())break;}
   privateBoard=true;closeModal(true);render();break;
  case 'hide-panel':privateBoard=false;if($('#modal').open)closeModal(true);render();break;
  case 'strike':if(dispatch({type:'STRIKE'}))wrongAnswerFeedback();break;
  case 'adjust-score':adjustmentModal(t);break;
  case 'quick-adjust':applyAdjustment(t,Number(el.dataset.delta));break;
  case 'mark-rest-zero':dispatch({type:'FAST_MARK_REMAINING'});break;
  case 'test-buzzer':{const v=$('#teacher-form input[name=volume]');if(v){prefs.volume=Number(v.value);save(PREFS,prefs);syncMusic();}sound('strike');break;}
  case 'next':dispatch({type:'NEXT'});window.scrollTo(0,0);break;
  case 'undo':if(history.length){
   stopSounds();clearEffects();
   const was=state;state=history.pop();
   if(state.thinking.endAt!==null)state=transition(state,{type:'THINK_TOGGLE'});
   if(state.screen!==was.screen)entryOpen=false;
   breakdown=false;persist('undo');render();toast('Last action undone.');
  }break;
  case 'key':keyModal();break;
  case 'teacher':teacherModal();break;
  case 'audience':if(openAudience())toast('Put the audience window on your projector.');break;
  case 'reset-round':resetRoundModal();break;
  case 'confirm-reset-round':dispatch({type:'RESET_ROUND'});closeModal(true);toast('This round has been reset.');break;
  case 'read-question':
   if(dispatch({type:'FAST_FOCUS',index:i},{record:false}))$('[data-action="read-question"][data-index="'+i+'"]')?.focus({preventScroll:true});
   break;
  case 'music-toggle':
   prefs.writingMusic=!prefs.writingMusic;
   if(prefs.writingMusic&&!prefs.musicVolume){prefs.musicVolume=.4;$('#writing-volume').value='40';}
   save(PREFS,prefs);syncMusic();break;
  case 'timer-start':stopSounds();dispatch({type:'FAST_START'});break;
  case 'timer-pause':dispatch({type:'FAST_PAUSE'});break;
  case 'timer-reset':dispatch({type:'FAST_RESET_TIMER'});break;
  case 'fast-score':
   dispatch({type:'FAST_SCORE'});entryOpen=Boolean(privateBoard&&audienceWindow&&!audienceWindow.closed);render();window.scrollTo(0,0);break;
  case 'enter-final':entryOpen=true;render();break;
  case 'seal-final':entryOpen=false;render();break;
  case 'write-final':writeResponse(t,i);break;
  case 'stage-final':dispatch({type:'FAST_STAGE'});break;
  case 'cue-final':if(dispatch({type:'FAST_CUE'}))sound('drumroll');break;
  case 'breakdown':breakdown=!breakdown;render();break;
  case 'results':if(state.rounds.some(r=>r.phase!=='complete')){openModal('Finish with current points?','<p>Some main rounds are unfinished. All points already earned will count. Answers nobody guessed earn no points.</p>',btn('confirm-results','Finish with current totals','primary')+btn('close-modal','Return to game','secondary'));}else showResults();break;
  case 'confirm-results':closeModal(true);showResults();break;
  case 'editor':if(!editorChangeAllowed())break;editorDraft=null;editorDirty=false;editor();break;
  case 'new-pack':if(editorChangeAllowed()){editorDraft=newPack();editorDirty=true;renderEditor();$('#modal').scrollTop=0;}break;
  case 'duplicate-pack':editorDraft={...copy(editorDraft),id:`custom-${Date.now()}`,title:(editorDraft.title+' copy').slice(0,60)};editorDirty=true;renderEditor();$('#modal').scrollTop=0;break;
  case 'add-question':{const sec=el.dataset.section;if(editorDraft[sec].length<(sec==='rounds'?12:8)){editorDraft[sec].push({prompt:'New question',answers:[{text:'Top answer',points:50},{text:'Another answer',points:25}]});dirty();renderEditor();}break;}
  case 'remove-question':{const sec=el.dataset.section;if(editorDraft[sec].length>1&&confirm('Remove this question from your draft?')){editorDraft[sec].splice(i,1);dirty();renderEditor();}break;}
  case 'add-answer':{const q=editorDraft[el.dataset.section][i];if(q.answers.length<12){q.answers.push({text:'New answer',points:0});dirty();renderEditor();}break;}
  case 'remove-answer':{const q=editorDraft[el.dataset.section][i];if(q.answers.length>2){q.answers.splice(Number(el.dataset.answer),1);dirty();renderEditor();}break;}
  case 'save-pack':savePack();break;
  case 'export-packs':exportPacks();break;
  case 'import-packs':if(editorChangeAllowed())$('#import-file').click();break;
  case 'restore-pack':if(confirm('Restore this game’s original questions? Your saved edits to this game will be removed.')){const next=customs.filter(p=>p.id!==editorDraft.id);if(save(PACKS,next)){customs=next;editorDraft=copy(BUILTIN_PACKS.find(p=>p.id===editorDraft.id));editorDirty=false;renderEditor();render();}}break;
  case 'delete-pack':if(confirm('Delete this custom game? Your current game will stay playable.')){const next=customs.filter(p=>p.id!==editorDraft.id);if(save(PACKS,next)){customs=next;editorDraft=copy(packs()[0]);editorDirty=false;renderEditor();render();}}break;
 }
});
function showResults(){
 if(dispatch({type:'RESULTS'},{effect:'champions'})){
  stopSounds();sound('champions');
  applauseTimer=setTimeout(()=>sound('applause'),1150);
 }
}
document.addEventListener('submit',e=>{
 if(e.target.id==='setup-form'){
  e.preventDefault();const f=new FormData(e.target);state=createGame(selectedPack,[f.get('team0'),f.get('team1')],Number(f.get('duration')),Number(f.get('startingTeam')),f.has('thinking'));
  history=[];view='game';stopSounds();clearEffects();entryOpen=breakdown=false;
  privateBoard=f.has('dual')&&openAudience();
  persist('begin');render(null,'begin');sound('reveal');window.scrollTo(0,0);
 }else if(e.target.id==='write-response'){
  e.preventDefault();const f=new FormData(e.target);
  scoreSelection({type:'FAST_SELECT',team:Number(f.get('team')),question:Number(f.get('question')),answer:Number(f.get('answer')),written:f.get('written')});
  closeModal(true);
 }else if(e.target.id==='score-adjust-form'){
  e.preventDefault();const f=new FormData(e.target);applyAdjustment(Number(f.get('team')),Number(f.get('amount'))*Number(f.get('operation')));
 }else if(e.target.id==='teacher-form'){
  e.preventDefault();const f=new FormData(e.target),duration=Number(f.get('duration'));prefs.volume=Number(f.get('volume'));save(PREFS,prefs);
  const actions=[{type:'TEAMS',names:[f.get('name0'),f.get('name1')]},{type:'SET_TOTALS',scores:[Number(f.get('score0')),Number(f.get('score1'))]}];
  if(f.has('thinking')!==state.thinking.enabled)actions.push({type:'THINK_ENABLE',enabled:f.has('thinking')});
  if(duration&&duration!==state.fast.duration)actions.push({type:'DURATION',seconds:duration});group(actions);syncMusic();closeModal(true);toast('Teacher settings saved.');
 }
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='writing-volume'&&!audience){
  prefs.musicVolume=Number(el.value)/100;prefs.writingMusic=prefs.musicVolume>0;
  save(PREFS,prefs);syncMusic();return;
 }
 if(!editorDraft)return;
 if(el.dataset.editTop){editorDraft[el.dataset.editTop]=el.value;dirty();}
 else if(el.dataset.editSection){const q=editorDraft[el.dataset.editSection][Number(el.dataset.editQuestion)],prop=el.dataset.editProperty;if(el.dataset.editAnswer!==undefined)q.answers[Number(el.dataset.editAnswer)][prop]=prop==='points'?Number(el.value):el.value;else q[prop]=el.value;dirty();}
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.dataset.fastTeam!==undefined){const top=window.scrollY;scoreSelection({type:'FAST_SELECT',team:Number(el.dataset.fastTeam),question:Number(el.dataset.fastQuestion),answer:Number(el.value)});window.scrollTo(0,top);$(`[data-fast-team="${el.dataset.fastTeam}"][data-fast-question="${el.dataset.fastQuestion}"]`)?.focus({preventScroll:true});}
 if(el.id==='editor-pack-select'){if(editorChangeAllowed()){editorDraft=copy(packs().find(p=>p.id===el.value));editorDirty=false;renderEditor();$('#modal').scrollTop=0;}else el.value=editorDraft.id;}
 if(el.id==='import-file')importPacks(el.files[0]);
});
function tickClock(){
 if(!state)return;
 const rem=Math.ceil(remainingTime(state)/1000);
 document.querySelectorAll('[data-clock]').forEach(el=>{el.textContent=rem;el.closest('.paper-timer')?.classList.toggle('urgent',rem<=10&&state.fast.status==='running');});
 const face=$('.thinking-clock');
 if(face){
  const left=thinkLeft(state);
  const n=String(Math.ceil(left/1000));
  const counter=face.querySelector('[data-thinking]');
  if(counter.textContent!==n)counter.textContent=n;
  face.style.setProperty('--water',100*left/THINK_MS+'%');
  face.classList.toggle('time-low',left<=3000);
  face.classList.toggle('time-up',left===0);
 }
}
setInterval(()=>{
 tickClock();
 if(!state||audience)return;
 if(state.fast.status==='running'&&remainingTime(state)===0){
  dispatch({type:'FAST_EXPIRE'},{record:false});
  if(!prefs.writingMusic||!prefs.musicVolume)sound('thinking-bell');
  toast('Time’s up! Pencils down.');
 }
 if(state.thinking.endAt!==null&&thinkLeft(state)===0){
  dispatch({type:'THINK_EXPIRE'},{record:false});sound('thinking-bell');toast('Time’s up! Score the guess or restart the timer.');
 }
 if(view==='game'&&state.fast.cueEnds!==null&&Date.now()>=state.fast.cueEnds){
  if(dispatch({type:'FAST_REVEAL'},{record:false,effect:'reveal-pair'})){
   const q=state.fast.revealed-1;
   const hit=state.fast.selections.some(row=>row[q]>=0);
   sound(hit?'answer-'+(q%3+1):'thinking-bell');
  }
 }
 if(privateBoard&&audienceWindow?.closed){
  privateBoard=entryOpen=false;render();toast('Audience window closed. Answers are covered.');
 }
},80);
function receiveState(packet){
 if(!audience||!packet?.state)return;
 try{
  if(JSON.stringify(state)===JSON.stringify(packet.state))return;
  const next=restoreGame(packet.state),old=state;
  state=next;view='game';
  if(packet.effect==='undo'||packet.effect==='begin')clearEffects();
  render(old,packet.effect);
  if(packet.effect==='strike'||packet.effect==='fifth')strikeEffect(1);
 }catch{}
}
if(channel){
 channel.onmessage=e=>{
  if(e.data.kind==='state')receiveState(e.data);
  else if(e.data.kind==='request'&&!audience&&view==='game')persist();
 };
 if(audience)channel.postMessage({kind:'request'});
}
window.addEventListener('storage',e=>{
 if(audience&&e.key===DISPLAY&&e.newValue){try{receiveState(JSON.parse(e.newValue));}catch{}}
});
window.addEventListener('beforeunload',e=>{if(editorDirty){e.preventDefault();e.returnValue='';}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)writingMusic.resync();});
setStage();render();openCurtains();

if(migratedSession&&!audience){persist();toast('Your saved game and previous scores are ready.');}
