"""Render the classroom ensemble layer from the included piano and marimba masters.
Requires NumPy, SciPy, FFmpeg, libfluidsynth and the TimGM6mb instrument bank.
Run from the project directory. Timing is relative to the first audible downbeat.
"""
import ctypes as ct
from ctypes.util import find_library
import json, os, math, subprocess as sp, sys
from pathlib import Path
import numpy as np
from scipy import signal
sr=44100
D=Path('dist/music')
songs=json.loads(Path('src/repertoire.js').read_text().strip().split('=',1)[1].rstrip(';'))
# A space begins a measure. A slash changes chord at half the measure.
# Use a comma to spell out each pulse of a waltz.
charts={
 'bells':'F C7 F F/Bb Gm/C7 C7/F F F/Bb Gm/C7 C7/F F F Bb/F G7/C7 F F Bb/F C7/F',
 'tree':'F C7 F,F,C7 F Gm,Gm,C7 C7,F,F F,F,C7 F Gm,Gm,C7 C7,F,F F,Bb,Bb C7 C7 F,F,C7 F,F,C7 F Gm,Gm,C7 C7,F,F',
 'holly':'D A7 D/A Bm/D A7/D A7/D D/A Bm/D A7/D A7/D A7 D/A D/Bm E7/A D/A Bm/D G/D A7/D',
 'roof':'D A7 D D G/D A7 D D G/D A7/D G D A7 D D G D A7/D',
 'ships':'G D G/D G/Am G D7 G/D G/Am G D7/G',
 'santa':'Bb F7 Bb F7 Gm Dm Eb Bb F F7 Bb F7 Gm Dm Eb Bb F7 Bb',
 'night':'Bb F7 Bb Bb Bb Bb F7 F7 Bb Bb Eb Eb Bb Bb Eb Eb Bb Bb F7 F7 Bb Gm Bb F7 Bb Bb',
 'gifts':'G D7 G C A7 D G Em C,D7,D7 G G D A7 D G G C,D7,D7 G'
}
# Close, lightly moving inner voices. No doubled lead in the singing range.
voicing={
'F':(41,53,57,60),'C7':(36,52,55,58),'F7':(41,51,57,60),'Bb':(34,53,58,62),
'Gm':(43,50,55,58),'G7':(43,53,55,59),'D7':(38,54,57,60),'A7':(33,52,55,61),
'D':(38,54,57,62),'A':(33,52,57,61),'Bm':(35,54,59,62),'G':(43,50,55,59),
'E7':(40,52,56,62),'Am':(33,52,57,60),'Cm':(36,51,55,60),'Eb':(39,51,55,58),
'Fm':(41,53,56,60),'Dm':(38,53,57,62),'C':(36,52,55,60),'Em':(40,52,55,59)}
F=ct.CDLL(find_library('fluidsynth'))
P,I,S,B=ct.c_void_p,ct.c_int,ct.c_char_p,ct.c_double
def api(name,r,*a):
 f=getattr(F,name);f.argtypes=a;f.restype=r;return f
settings=api('new_fluid_settings',P)()
for name,value in [(b'synth.reverb.active',0),(b'synth.chorus.active',0),(b'synth.cpu-cores',1)]:
 api('fluid_settings_setint',I,P,S,I)(settings,name,value)
api('fluid_settings_setnum',I,P,S,B)(settings,b'synth.sample-rate',sr)
synth=api('new_fluid_synth',P,P)(settings)
bank=api('fluid_synth_sfload',I,P,S,I)(synth,os.getenv('GM_BANK','/usr/share/sounds/sf2/TimGM6mb.sf2').encode(),1)
assert bank>=0
select=api('fluid_synth_program_select',I,P,I,I,I,I)
stop=api('fluid_synth_all_sounds_off',I,P,I)
on=api('fluid_synth_noteon',I,P,I,I,I)
write=api('fluid_synth_write_float',I,P,I,P,I,I,P,I,I)
cache={}
def take(inst,n):
 if (inst,n) not in cache:
  stop(synth,0);select(synth,0,bank,0,inst)
  on(synth,0,n,79 if inst!=48 else 62)
  v=np.zeros((int(sr*3.85),2),np.float32)
  write(synth,len(v),v.ctypes.data,0,2,v.ctypes.data,1,2)
  v=v.mean(axis=1)
  time=np.arange(len(v))/sr
  if inst in [48,49]:v*=1-np.exp(-time/.094)
  power=max(1e-7,np.max(np.sqrt(np.mean(v[:(len(v)//2205)*2205].reshape(-1,2205)**2,axis=1))))
  cache[inst,n]=v/power
 return cache[inst,n]
def read(f):
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(f),'-ar',str(sr),'-ac','2','-f','f32le','-']),dtype='<f4').reshape(-1,2).astype(float)
def filterband(x,cut,kind='low'):
 return signal.sosfilt(signal.butter(2,cut,fs=sr,btype=kind,output='sos'),x,axis=0)
def db(a):return 20*math.log10(max(1e-7,np.mean(a*a)**.5))
# Freeze each backing track's original performance seed independently of list order.
mix_seed={'bells':0,'tree':1,'holly':3,'roof':4,'ships':5,'santa':7,'night':8,'gifts':9}
def arrange(song):
 slug=song['slug']
 if slug=='dreidel':
  return sp.run([sys.executable,'-B',str(Path(__file__).with_name('dreidel.py'))],check=True)
 mix=render_mix(song,read(D/(slug+'.mp3')))
 sp.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-codec:a','libmp3lame','-b:a','160k','-metadata','title='+song['title'],'-metadata','album=Guess the Build! Holiday Edition',str(D/(slug+'-ensemble.mp3'))],input=mix.astype('<f4').tobytes(),check=True)

def render_mix(song,base):
 slug=song['slug']
 rng=np.random.default_rng(mix_seed[slug]+212)
 pulse=60/song['bpm']; num=song['count']
 bars=[]
 for s in charts[slug].split():
  if '/' in s:v=[q for chord in s.split('/') for q in [chord]*(num//2)]
  elif ',' in s:v=s.split(',')
  else:v=[s]*num
  assert len(v)==num
  bars.append(v)
 beats=len(bars)*num
 layer=np.zeros_like(base)
 level=10**((db(base)-1.2)/20)
 def put(sound,b,gain,pan=0,delay=0):
  i=max(0,round((.12+b*pulse+delay)*sr));l=min(len(sound),len(layer)-i)
  if l>0:layer[i:i+l]+=sound[:l,None]*np.array([math.sqrt(1-pan),math.sqrt(1+pan)])*(gain*level)
 def play(inst,n,b,d,level,pan=0,delay=0,tail=.09):
  src=take(inst,n);size=min(len(src),int(sr*(d*pulse+tail)))
  nrel=min(size,int(tail*sr))
  v=src[:size].copy()
  v[-nrel:]*=np.linspace(1,0,nrel)**2
  put(v,b,level*rng.uniform(.94,1.04),pan,delay+rng.uniform(-.006,.006))
 def hit(b,fam,level,pan=0):
  t=np.arange(int(sr*.55))/sr;noise=rng.normal(size=len(t))
  filt=filterband(noise,3200,'high')
  if fam=='jingles':
   v=np.zeros_like(t)
   for j in range(6):
    u=np.maximum(t-(j*.006+rng.uniform(0,.003)),0)
    f=rng.uniform(3480,6350)
    v+=(np.sin(2*math.pi*f*u)+.31*np.sin(2*math.pi*f*1.37*u))*np.exp(-u*rng.uniform(18,31))
   v=v*.52+.7*filt*np.exp(-t*23)
  if fam=='chuff':v=filterband(noise,[450,2850],'band')*(1-np.exp(-t*46))*np.exp(-t*17)*4
  if fam=='brush':v=filt*(1-np.exp(-t*160))*np.exp(-t*22)
  if fam=='snare':
   v=filterband(noise,[640,5850],'band')*np.exp(-t*21)+np.sin(t*2*math.pi*(181+60*np.exp(-t*58)))*np.exp(-t*35)
  if fam=='skin':
   v=np.sin(2*math.pi*(131+69*np.exp(-t*25))*t)*np.exp(-t*17)+.42*filterband(noise,3900)*np.exp(-t*42)
  if fam=='click':v=(np.sin(t*2*math.pi*rng.uniform(900,1170))+.6*np.sin(t*2*math.pi*2250))*np.exp(-t*56)
  put(v,b,level,pan,rng.uniform(-.006,.004))
 for m,bar in enumerate(bars):
  at=m*num;last=m==len(bars)-1;intro=m<2; c=bar[0];root,*ch=voicing[c]
  w=.59 if intro else 1+.048*math.sin(.93*m)
  # Bass support follows the original pianist's changes and leaves breathing space.
  if slug=='night':
   if m%2==0 or bars[m-1][0]!=c:play(43,root+12,at,4.46,.098*w,-.06,.02,.44)
  else:
   play(32 if slug in ('bells','santa','gifts') else 45,root,at,1.52 if last else .87,.32*w,-.055,-.003,.16)
   if num==4 and not (slug=='roof' and m==15):
    r=voicing[bar[2]][0] if bar[2]!=c else root+7
    if r>48:r-=12
    play(32 if slug in ('bells','santa') else 45,r,at+2,1.57 if last else .62,.25*w,-.03,0,.14)
   if num==2:play(45,voicing[bar[1]][0],at+1,.55,.22*w,.06)
  if slug in ('tree','night','santa','gifts','bells','roof'):
   strings=(slug=='night' or (slug=='tree' and m>=2) or (slug in ('santa','gifts','bells') and m>=10) or (slug=='roof' and 10<=m<14))
   if strings:
    gain={'night':.166,'tree':.151,'santa':.129,'gifts':.12,'bells':.095,'roof':.088}[slug]
    for j,name in enumerate(bar):
     if j and name==bar[j-1]:continue
     duration=next((q-j for q in range(j+1,num) if bar[q]!=name),num-j)
     for t,n in enumerate(voicing[name][1:]):
      play(48,n,at+j,duration-.04,gain*w*[.88,.86,.84][t],[-.47,.41,.16][t],-.026,.32)
  if slug in ('tree','night'):
   # Quiet harp figures pass from left to right around the vocal line.
   for i in range(6):
    if last and i>1:continue
    if slug=='tree' and i in (0,4) and m%4!=0:continue
    if slug=='night' and m>1 and m%2 and i in (1,3):continue
    n=voicing[bar[i//2]][[1,2,3,2,3,2][i]]
    play(46,n+(12 if i in (3,4) and m%2 else 0),at+i*.5,.9,.137 if slug=='night' else .123,.39-i*.094,.003,.32)
   if m in (0,6,10,14,len(bars)-2):play(8,ch[2]+12,at,1.75,.094,-.33,.014,.39)
  if slug in ('santa','gifts','ships','bells','holly'):
   for beat in ([1,2] if num==3 else [1/3,2/3,4/3,5/3] if num==2 else [1,3]):
    if last and beat>=num-1:continue
    if slug=='santa' and m%2:continue
    for k,n in enumerate(voicing[bar[int(beat)]][1:]):
     play(24,n,at+beat,.44 if num>2 else .28,.142*w*(.72 if num==2 else 1),-.38,.009*k,.10)
  if slug in ('bells','roof'):
   for j in range(num):
    if (last and j>1) or (slug=='roof' and m==15):continue
    if m==0 and j<2:continue
    hit(at+j,'jingles',(.105 if j%2==0 else .158)*w,-.32)
    if (slug=='bells' and m>=10 or slug=='roof' and m in [10,12]) and j%2:
     hit(at+j+.5,'jingles',.081,.3)
   if slug=='roof' and m==15:
    for b in [0,1,2]:hit(at+b,'click',.39,.15)
  if slug=='holly':
   # Rudimental pickups lead to the next statement, leaving the last cadence clear.
   for j in [0,2]:
    hit(at+j,'skin',.205*w,-.09)
    if not last:hit(at+j+1,'snare',.195*w,.28)
   if m in (1,5,9,13):
    for j in [3.25,3.5,3.75]:hit(at+j,'snare',.116+(.036 if j==3.5 else 0),.27)
   if m>=2 and m%4 in [0,1]:
    play(45,ch[1]+12,at,.78,.13,.3)
  if slug=='ships':
   for j in range(6):
    if not last or j<4:hit(at+j/3,'chuff',(.26 if j%3==0 else .099)*w,-.18)
   if m in [0,4,8]:
    play(73,ch[-1]+12,at,.65,.097,-.47,.006,.2)
    play(73,ch[1]+12,at+1,.49,.075,-.47,.007,.2)
  if slug=='santa' and m%2==0 and not intro:
   play(8,ch[-1]+12,at,1.1,.064,.42,.017,.27)
  if slug=='gifts' and m%4 in (1,3) and not last:
   for j in [1,2]:hit(at+j,'jingles',.092,.31)
 # A short ringing tonic on the last sung note, with an open fifth for the carols.
 end=(song['lines'][-1][-1][1]-.12)/pulse
 tonic=voicing[bars[-1][-1]][0]
 while tonic<60:tonic+=12
 if slug not in ['night','tree']:play(8,tonic+12,end,.95,.118,-.23,.007,.62)
 else:
  for i,n in enumerate([tonic-12,tonic-5,tonic,tonic+12]):
   play(46,n,end+.17*i,2,.124,-.5+i*.27,.02,.5)
 # Small stereo room: first reflections, then a diffuse tail.
 layer=filterband(filterband(layer,46,'high'),10100)
 for ch in range(2):
  t=np.arange(int(.89*sr))/sr
  impulse=rng.standard_normal(len(t))*np.exp(-t*6.18)*(t>.027)
  impulse=filterband(impulse,5300);impulse*=.182/np.linalg.norm(impulse)
  layer[:,ch]+=signal.fftconvolve(layer[:,ch],impulse)[:len(layer)]
 layer[-int(.41*sr):]*=np.linspace(1,0,int(.41*sr))[:,None]
 target={'night':-10.8,'tree':-10.2,'bells':-10.4,'roof':-10.4,'santa':-11.8,'ships':-10,'holly':-10.3,'gifts':-11.4}[slug]
 lift=(db(base)-db(layer)+target)
 mix=base+layer*10**(lift/20)
 if slug=='holly':
  # The third phrase asks for tiptoe marching. Bring the full band back
  # for the fourth phrase and let the response grow toward the cadence.
  pulse_pos=(np.arange(len(base))/sr-.12)/pulse
  mix*=np.interp(pulse_pos,[0,39.6,40,48,54.4,56,62,64,70,72],
                [1,1,.8,.68,.68,.92,1,1.05,1.05,1])[:,None]
 mix*=min(10**((db(base)-db(mix))/20),.82/np.max(np.abs(mix)))
 print(slug,'RMS',round(db(base),1),round(db(mix),1),'dB peak',round(20*np.log10(np.abs(mix).max()),1),'additional ensemble',target,'trim',round(lift,1),flush=True)
 return mix

if __name__=='__main__':
 for s in songs:arrange(s)
