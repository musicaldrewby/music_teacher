import fs from 'node:fs'
import {buildSync} from 'esbuild'
import assert from 'node:assert/strict'
import {home,recipes} from '../src/models.js'
import {originals,instrumentals} from '../src/verses.js'
const file=p=>fs.readFileSync('dist/'+p,'utf8')
const data=(p,type)=>'data:'+type+';base64,'+fs.readFileSync('dist/'+p).toString('base64')
let scenes=Object.fromEntries([home,...recipes].map(fn=>{const x=fn().setName;return [x,data('sets/'+x+'.webp','image/webp')]}))
let css=file('style.css').replace(/url\((fonts\/[a-z]+\.woff2)\)/g,(_,path)=>'url('+data(path,'font/woff2')+')').replace('url(sets/village.webp)','none')
let main=fs.readFileSync('src/game.js','utf8').replace("const picture=name=>'sets/'+name+'.webp'",'const scenes='+JSON.stringify(scenes)+';const picture=name=>scenes[name];$("scene").style.backgroundImage=\'url("\'+scenes.village+\'")\'')
let bundle=buildSync({stdin:{contents:main,resolveDir:process.cwd()+'/src'},minify:true,bundle:true,write:false}).outputFiles[0].text
const clips=Object.fromEntries(fs.readdirSync('dist/music').filter(x=>x.endsWith('.mp3')).map(x=>[x,fs.readFileSync('dist/music/'+x).toString('base64')]))
const expected=['finale.mp3','toot.mp3',...originals.flatMap(s=>[s.slug+'.mp3',s.slug+'-ensemble.mp3']),...instrumentals.map(s=>s.slug+'.mp3')]
assert.deepEqual(Object.keys(clips).sort(),expected.sort())
let notices=['three-license.txt','fonts/lilita-one-license.txt','fonts/nunito-license.txt','fonts/hebrew-license.txt'].map(file).join('\n')
let html=file('index.html').replace(/^<link rel="preload".*$/gm,'').replace(/<link rel="stylesheet" href="style\.css\?v=\d+">/,()=>'<style>'+css+'</style>').replace(/<script src="game\.js\?v=\d+" defer><\/script>/,()=>'<script type="application/json" id="music-bank">'+JSON.stringify(clips)+'</script><script>'+bundle+'</script>\n<script type="text/plain" id="licenses">'+notices+'</script>')
assert.equal(html.match(/data:image\/webp/g).length,11)
assert.equal(html.match(/data:font\/woff2/g).length,2)
assert.ok(!html.includes('<script src='))
assert.ok(!html.includes('sets/village.webp'))
assert.ok(!html.includes('url(fonts/'))
assert.ok(!html.includes('<iframe'))
new Function(bundle)
fs.writeFileSync(process.argv[2],html)
