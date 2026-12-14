import {totals} from './engine.js';

const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const layer=document.querySelector('#scenery');
const curtain=document.querySelector('#curtain');
const range=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
let confettiTimer;

export function setStage(){
 // The snow is confined to the wings. The bulb wire follows the pelmet.
 const snow=range(68,i=>{
  const across=1+((i*79)%177)/10;
  return `<i class="snow-chip" style="left:${i%2?100-across:across}%;--drift:${Math.sin(i*33)*1.8}cqw;--fall:${7+i%11}s;--delay:-${i*2.41}s;--size:${.13+i%4*.073}cqw"></i>`;
 });
 const bulbs=range(35,i=>{
  const x=13+i*48.4, y=9+14*Math.abs(Math.sin(x*Math.PI/247));
  return `<g class="festoon" transform="translate(${x},${y}) rotate(${7*Math.cos(i)})" style="--blink:-${i*1.31}s;--light:${['#ffdb80','#ec9477','#ffefb5','#99d8ae'][i%4]}">
   <path d="M-2 0V-6H2V0" stroke="#53341e" stroke-width="3"/>
   <ellipse class="lit-bulb" cy="5" rx="4" ry="6"/><ellipse cx="-1" cy="4" rx="1.2" ry="2.5" fill="#fff9d0"/></g>`;
 });
 const wire=range(169,i=>`${i?'L':'M'}${i*10},${4+14*Math.abs(Math.sin(i*10*Math.PI/247))}`);
 layer.innerHTML=`<div class="wing-snow">${snow}</div><svg class="festoon-strip" viewBox="0 0 1672 54">
 <path d="${wire}" fill="none" stroke="#432719" stroke-width="2.5"/>${bulbs}</svg>`;
}
export function openCurtains(champions=false){
 if(reduced()||!curtain.animate)return;
 for(const [side,panel] of Array.from(curtain.children).entries()){
  panel.getAnimations().forEach(a=>a.cancel());
  const open=`translateX(${side?104:-104}%)`,closed='translateX(0%)';
  const frames=champions
   ? [{transform:open},{transform:closed,offset:.31},{transform:closed,offset:.47},{transform:open}]
   : [{transform:closed},{transform:closed,offset:.08},{transform:open}];
  panel.animate(frames.map(k=>({...k,easing:'cubic-bezier(.45,.015,.18,1)'})),
   {duration:champions?2110:1190,fill:'backwards'});
 }
}
export function confetti(champions=false){
 if(reduced())return;
 const el=document.querySelector('#confetti');
 clearTimeout(confettiTimer);
 el.innerHTML=range(champions?126:44,i=>`<i style="left:${(i*31.19)%100}%;animation-delay:${(champions?.94:.1)+i%13*.079}s;animation-duration:${2.15+(i%13)*.17}s;--sway:${Math.sin(i*7)*10}vw"></i>`);
 confettiTimer=setTimeout(()=>el.replaceChildren(),7000);
}
function scoreFlip(team,from,delay){
 const slot=document.querySelector(`.team-${team} .paper-team-number`);
 if(!slot)return;
 const old=slot.cloneNode(false);
 old.classList.add('old-score');
 old.setAttribute('aria-hidden','true');
 old.textContent=from;
 slot.after(old);
 const options={duration:390,delay,fill:'backwards',easing:'ease-in-out'};
 const flip=old.animate([{transform:'perspective(320px) rotateX(0deg)'},{transform:'perspective(320px) rotateX(-90deg)',opacity:.4,offset:.5},{opacity:0,transform:'rotateX(-90deg)'}],options);
 flip.onfinish=()=>old.remove();
 slot.animate([{opacity:0,transform:'rotateX(90deg)'},{opacity:.2,transform:'perspective(320px) rotateX(90deg)',offset:.45},{opacity:1,transform:'perspective(320px) rotateX(-8deg)',offset:.9},{opacity:1,transform:'rotateX(0)'}],options);
}
function fly(source,team,points,delay){
 const dest=document.querySelector(`.team-${team} .paper-team-number`);
 if(!source||!dest||points<=0)return;
 const a=source.getBoundingClientRect(),b=dest.getBoundingClientRect();
 const x=a.x+a.width/2,y=a.y+a.height/2,dx=b.x+b.width/2-x,dy=b.y+b.height/2-y;
 const badge=document.createElement('span');
 badge.textContent='+'+points;
 badge.className='score-flight';
 badge.setAttribute('aria-hidden','true');
 Object.assign(badge.style,{left:x+'px',top:y+'px'});
 document.body.append(badge);
 const move=(u,lift,scale,tilt)=>`translate(-50%,-50%) translate(${dx*u}px,${dy*u-lift}px) scale(${scale}) rotate(${tilt}deg)`;
 const motion=badge.animate([
  {transform:move(0,0,.3,-8),opacity:0},
  {transform:move(.03,12,1.08,5),opacity:1,offset:.18},
  {transform:move(.48,Math.min(y*.24,110),1,team?9:-9),opacity:1,offset:.56},
  {transform:move(1,0,.68,0),opacity:.1}
 ],{duration:735,delay,easing:'ease-in-out',fill:'both'});
 motion.onfinish=()=>badge.remove();
}
// Keep the last question visible until the two halves meet, then change the set.
function holdScene(frame){
 if(!frame||reduced()||!curtain.animate)return;
 frame.querySelector('.just-revealed')?.classList.remove('just-revealed');
 frame.inert=true;
 frame.setAttribute('aria-hidden','true');
 frame.classList.add('last-frame');
 document.body.append(frame);
 const hold=frame.animate([{opacity:1},{opacity:1}],{duration:760});
 hold.onfinish=()=>frame.remove();
}
export function animateChange(old,s,effect,lastFrame){
 if(!s||!effect)return;
 if(effect==='begin')openCurtains();
 if(effect==='champions'){holdScene(lastFrame);openCurtains(true);confetti(true);}
 if(effect==='answer')document.querySelector('#strike-overlay').classList.remove('show');
 if(reduced()||!old)return;
 const after=totals(s),before=totals(old);
 let flipDelay=0;
 if(effect==='answer'||effect==='fifth'){
  const r=s.rounds[s.currentRound],prior=old.rounds[s.currentRound];
  let stagger=0;
  for(const index of r.revealed){
   if(prior.revealed.includes(index))continue;
   const card=document.querySelector(`.paper-answer[data-index="${index}"]`);
   if(!card)continue;
   const delay=effect==='fifth'?420+(stagger++)*108:0;
   card.style.setProperty('--wait',delay+'ms');
   const flap=document.createElement('span');
   flap.className='unfold-flap paper-flap';
   card.querySelector('.paper-answer-pocket').append(flap);
   card.classList.add('unfolding');
   if(effect==='answer'){
    const team=r.owners[index];
    fly(card.querySelector('.paper-answer-points'),team,after[team]-before[team],395);
    flipDelay=990;
   }
  }
  if(effect==='answer'&&r.phase==='complete')confetti();
 }
 if(effect==='reveal-pair'){
  document.querySelector('.showdown')?.classList.add('just-revealed');
  for(const t of [0,1])fly(document.querySelector(`.final-team-${t} .final-value`),t,after[t]-before[t],345);
  flipDelay=930;
 }
 for(const t of [0,1])if(after[t]!==before[t])scoreFlip(t,before[t],flipDelay);
}
export function clearEffects(){
 document.querySelectorAll('.score-flight,.last-frame').forEach(n=>n.remove());
 document.querySelector('#confetti').replaceChildren();
 document.querySelector('#strike-overlay').classList.remove('show');
 for(const p of curtain.children)p.getAnimations().forEach(a=>a.cancel());
}

