import {songs} from './repertoire.js'
// The model associations travel with each model, including in a shuffled round.
export const originals=songs.map(s=>({...s,id:'carol-'+s.slug}))
const tchaikovsky='Pyotr Ilyich Tchaikovsky'
const winds='Eastern Wind Symphony'
function recording(model,slug,title,composer,secs,performer){
 return {model,id:slug,slug,title,composer,secs,performer,instrumental:true}
}
export const movements=[
 recording('nutcracker','march','March',tchaikovsky,159.8,winds),
 recording('nutcracker','trepak','Trepak',tchaikovsky,71.25,winds)
]
export const instrumentals=[
 ...movements,
 recording('stocking','sugar-plum','Dance of the Sugar Plum Fairy',tchaikovsky,118.93,winds),
 recording('menorah','maoz-tzur','Ma’oz Tzur','Traditional',135.1,'Caltech Brass Quintet'),
 recording('train','sleigh-ride','Sleigh Ride','Leroy Anderson',174.94,'Marine Band San Diego')
]
export const catalog=[...originals,...instrumentals]
const match={house:'gifts',tree:'tree',dreidel:'dreidel',sleigh:'bells',deer:'roof',santa:'santa'}
export const suggested=model=>originals.find(s=>s.slug===match[model])||instrumentals.find(s=>s.model===model)
// Keep each displayed phrase short enough for a projected screen.
export function phrases(song){
 if(song.instrumental)return []
 const split={roof:{2:4,7:4}}
 const result=[]
 song.lines.forEach((row,i)=>{
  if(song.slug==='bells'&&(i===10||i===14)){
   result.push(row.slice(0,7))
  }else if(song.slug==='bells'&&(i===11||i===15)){
   result.push([...song.lines[i-1].slice(7),...row])
  }else{
   const k=split[song.slug]?.[i]
   if(k)result.push(row.slice(0,k),row.slice(k))
   else result.push(row)
  }
 })
 return result
}
