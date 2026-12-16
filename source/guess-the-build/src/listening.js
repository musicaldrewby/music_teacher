// The title, composer, duration and ensemble follow the actual recording.
// Short program notes stay on screen while the recording plays.
export const guides={
 march:{
  story:'At Clara’s Christmas Eve party in The Nutcracker, the children dance to a march. The brass instruments play a short, bold tune called a fanfare. Quick, light notes answer it over a steady marching beat.'
 },
 trepak:{
  story:'The Trepak is a folk dance with roots in Ukraine and Russia. In The Nutcracker, dancers leap and kick high in the Land of Sweets. A tambourine jingles with the beat as the music races to the finish.'
 },
 'sugar-plum':{
  story:'The Sugar Plum Fairy rules the Land of Sweets in The Nutcracker. Tchaikovsky chose a celesta for her dance. It looks like a small piano. Tiny hammers tap metal plates to give the melody its bell-like sound.'
 },
 'maoz-tzur':{
  byline:'Traditional Hanukkah song',
  story:'Many Jewish families sing Ma’oz Tzur, or “Rock of Ages,” after lighting the Hanukkah candles. The song gives thanks for protection in times of danger. In this version, two trumpets, a horn, a trombone and a tuba play together.'
 },
 'sleigh-ride':{
  story:'Leroy Anderson began writing Sleigh Ride during a summer heat wave. Jingling bells and the clip-clop of wooden blocks bring a snowy sleigh ride to life. Near the end, a trumpet whinnies like a horse.'
 }
}

// Small, self-contained illustrations for the online and offline editions.
const stops=(id,colors,vertical=false)=>`<linearGradient id="lg-${id}" x2="${vertical?0:1}" y2="${vertical?1:0}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`
const brass='url(#lg-brass)', gold='url(#lg-gold)', red='url(#lg-red)', silver='url(#lg-silver)'
const gradients=[
 stops('brass',['bd5e0d','ffb827','fff59c','ffd142','f49a0f','ffcf44','b55309']),
 stops('gold',['fffea8','ffda44','ffb210','df780b'],true),
 stops('red',['932039','e63140','ff5645','e01934','af0b32']),
 stops('silver',['dae6fa','fcffff','a3bbe1','6586b9','d7edff'],true),
 stops('pink',['fff0ff','ff84c4','e5419f','9c1b83'],true)
].join('')
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const side=fn=>[-1,1].map(fn).join('')
function drum(){
 const rim=`<path d="M29 91q0-27 91-27t91 27v11c0 34-182 34-182 0Z" fill="${brass}"/>
 <ellipse cx="120" cy="91" rx="91" ry="25" fill="${gold}" stroke="#fff2aa" stroke-width="2"/>`
 return `<g transform="rotate(-10 120 134)">
 <path d="M36 94v85c0 30 168 30 168 0V94" fill="${red}"/>
 <g transform="translate(0 88)">${rim}</g>
 <path d="M36 104v73c0 29 168 29 168 0v-73" fill="${red}"/>
 <path d="M36 115q83 42 168 0v-12H36" fill="#8e1833" opacity=".5"/>
 <path d="M38 175l13-58 21 72 20-59 28 66 28-66 20 59 21-72 13 58" stroke="#fff6cb" stroke-width="5" fill="none"/>
 ${rim}
 <ellipse cx="120" cy="91" rx="80" ry="19" fill="#bf641b"/>
 <ellipse cx="120" cy="94" rx="78" ry="16" fill="#fff0da"/>
 <ellipse cx="120" cy="94" rx="60" ry="13" fill="#fffff6"/>
 ${[[51,119],[92,129],[148,129],[189,119],[72,189],[120,195],[168,189]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" fill="#71382a"/><circle cx="${x-1}" cy="${y-2}" r="4" fill="${gold}"/>`).join('')}
 </g>
 ${side(d=>`<g transform="translate(${120+d*6} 0) scale(${d} 1) rotate(-34 0 77)">
 <path d="M-22 74 99 69q8 7 0 14L-22 79Z" fill="#ffc365" stroke="#9c4528" stroke-width="2"/>
 <path d="M-18 75 96 72" stroke="#fff3b0" stroke-width="3"/>
 <ellipse cx="-26" cy="76" rx="10" ry="7" fill="${gold}" stroke="#964426" stroke-width="2"/></g>`)}
 `
}
function tambourine(){
 return `<g transform="rotate(-24 120 120)">
 <path d="M21 105c0-83 198-83 198 0v32c0 92-198 92-198 0Z" fill="${brass}"/>
 <path d="M21 109c0 88 198 88 198 0v21c0 90-198 90-198 0Z" fill="${red}"/>
 <ellipse cx="120" cy="104" rx="99" ry="66" fill="${gold}" stroke="#fff1a0" stroke-width="2.5"/>
 <ellipse cx="120" cy="104" rx="89" ry="58" fill="#9f451c"/>
 <ellipse cx="120" cy="108" rx="87" ry="54" fill="#ffefc4"/>
 <ellipse cx="120" cy="105" rx="79" ry="49" fill="#fff8da"/>
 <ellipse cx="120" cy="108" rx="81" ry="49" fill="none" stroke="#ead290" stroke-dasharray="4 5" stroke-width="2"/>
 ${repeat(5,i=>{
 const t=(i-2)*.64
 return `<g transform="translate(${120+96*Math.sin(t)} ${121+64*Math.cos(t)}) rotate(${-t*31})">
 <rect x="-18" y="-9" width="36" height="20" rx="6" fill="#78222b"/>
 <g stroke="#465b91" stroke-width="1.5"><ellipse cy="7" rx="21" ry="7" fill="${silver}"/><ellipse cy="0" rx="21" ry="7" fill="${silver}"/></g>
 <ellipse cy="-2" rx="8" ry="4" fill="#7893c5"/>
 <path d="M0 1v-12" stroke="#ffdc64" stroke-width="4"/>
 </g>`
 })}
 </g>`
}

function crown(){
 return `<g transform="rotate(8 120 130)">
 <ellipse cx="120" cy="180" rx="77" ry="23" fill="#7f244e" stroke="#ffd754" stroke-width="5"/>
 <path d="M55 141 70 63 120 131 171 63 186 143Z" fill="#e78121"/>
 <path d="M43 183 20 88Q89 154 120 41Q151 154 220 88L197 183Q120 149 43 183Z" fill="${gold}" stroke="#fff0a0" stroke-width="4" stroke-linejoin="round"/>
 <path d="M37 169Q120 137 203 169L199 188Q120 158 41 188Z" fill="${brass}" stroke="#a55614" stroke-width="2"/>
 <path d="M37 169Q120 137 203 169" stroke="#fff8b4" stroke-width="4" fill="none"/>
 ${[[20,86],[70,63],[120,39],[171,63],[220,86]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${x===120?14:10}" fill="${gold}"/><circle cx="${x-2}" cy="${y-3}" r="4" fill="#fffde3"/>`).join('')}
 ${side(d=>`<circle cx="${120+d*51}" cy="135" r="12" fill="url(#lg-pink)" stroke="#fff3a8" stroke-width="4"/>`)}
 <path d="M120 86 142 119 120 151 98 119Z" fill="url(#lg-pink)" stroke="#fff9ba" stroke-width="5" stroke-linejoin="round"/>
 <path d="M120 91V119H101Z" fill="#ffc1e7"/><path d="M120 146V119H139Z" fill="#b91b86"/>
 ${repeat(7,i=>`<circle cx="${51+i*23}" cy="${164+(3-i)**2*1.22}" r="4.5" fill="#fffee0"/>`)}
 </g>`
}
function menorah(){
 return `<path d="M113 68h14v119q0 11 31 16v11H82v-11q31-5 31-16Z" fill="${brass}"/>
 ${repeat(4,i=>{
 const r=(i+1)*23
 const arm=`M${120-r} 99c0 ${r*1.06} ${2*r} ${r*1.06} ${2*r} 0`
 return `<path d="${arm}" stroke="${brass}" stroke-width="10" fill="none"/><path d="${arm}" transform="translate(0 -2)" stroke="#ffed94" stroke-width="2.5" fill="none"/>`
 })}
 ${repeat(9,i=>`<g transform="translate(${28+i*23} ${i===4?72:99})">
 <rect x="-5.5" y="-33" width="11" height="32" rx="2" fill="#6cddff"/>
 <rect x="-5.5" y="-33" width="5" height="32" rx="2" fill="#d8ffff"/>
 <path d="M-9-7H9L6 4H-6Z" fill="${brass}"/>
 <path d="M0-35Q-14-41 1-58Q14-38 0-35" fill="${i===4?'#ffe881':'#ffab27'}"/>
 <path d="M0-35Q-7-41 1-50Q7-40 0-35" fill="#ffffdf"/>
 </g>`)}
 <circle cx="120" cy="182" r="11" fill="${gold}"/>
 <rect x="76" y="209" width="88" height="11" rx="5" fill="${gold}"/>`
}
function sleighBells(){
 return `<g transform="rotate(-12 120 123)">
 <path d="M111 83Q75 64 89 32Q107 47 120 32Q126 45 144 37Q155 61 128 82" fill="#5ac970"/>
 <path d="M116 87Q59 81 40 50Q56 52 62 38Q80 48 91 32Q115 48 116 87" fill="#21af62"/>
 <path d="M120 86 65 54" stroke="#a6e16d" stroke-width="3"/>
 <path d="M123 83Q193 77 207 45Q189 49 184 33Q161 44 155 26Q125 35 123 83" fill="#1ba767"/>
 <path d="M120 85 183 52" stroke="#ade67c" stroke-width="3"/>
 ${side(d=>`<g transform="rotate(${d*-23} 120 84) translate(120 136)">
 <path d="M-11-50v-13q11-14 22 0v13" stroke="#ffdc67" fill="none" stroke-width="8"/>
 <circle r="55" fill="#c66608"/>
 <circle r="52" cy="-3" fill="${gold}"/>
 <ellipse cy="-9" rx="49" ry="46" fill="${gold}"/>
 <path d="M-37-23Q-31-35-18-39" fill="none" stroke="#fffde2" stroke-linecap="round" stroke-width="9"/>
 <path d="M-26 26Q0 37 26 26M0 32V53" fill="none" stroke="#63282a" stroke-width="7"/>
 <circle cx="-27" cy="25" r="9" fill="#63282a"/><circle cx="27" cy="25" r="9" fill="#63282a"/>
 <path d="M-54-3Q0 13 54-3" stroke="#cf6a07" stroke-width="12" stroke-linecap="round" fill="none"/>
 <path d="M-54-6Q0 10 54-6" stroke="#ffe052" stroke-width="9" stroke-linecap="round" fill="none"/>
 </g>`)}
 ${side(d=>`<g transform="translate(120 71) scale(${d} 1)">
 <path d="M0 0Q34-43 57-30Q73-19 63 16Q48 33 0 0" fill="${red}" stroke="#a3142f" stroke-width="2.5"/>
 <path d="M14 1Q53-13 62 12Q55 31 14 1" fill="#880d30"/>
 </g>`)}
 <rect x="105" y="55" width="30" height="34" rx="11" fill="${red}" stroke="#9e1632" stroke-width="2"/>
 </g>`
}
const pictures={march:drum,trepak:tambourine,'sugar-plum':crown,'maoz-tzur':menorah,'sleigh-ride':sleighBells}
export function coverArt(slug){
 const staff=repeat(5,i=>`<path d="M-60 ${129+i*13}c150 65 190-139 370-90"/>`)
 return `<svg viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" focusable="false">
 <defs>${gradients}</defs><g fill="none" stroke="#fff" stroke-opacity=".19" stroke-width="2">${staff}</g>
 <g class="guideObject">${pictures[slug]()}</g></svg>`
}
