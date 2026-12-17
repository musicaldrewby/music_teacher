"""Render the 20-second village medley and the toy train's two whistle calls.
Uses the game's orchestral samples and its recorded CC0 sleigh bell.
Rebuild with python3 -B tools/finale.py at the project root.
"""
from pathlib import Path
import base64, re, math, subprocess
import numpy as np
import arrange as a
from scipy import signal
sr=a.sr
pulse=60/112.5
rng=np.random.default_rng(525)
def buf(seconds):return np.zeros((round(seconds*sr),2))
mix=buf(20.6)
def add(v,at,level,pan):
    i=round(max(0,at)*sr)
    n=min(len(v),len(mix)-i)
    if n>0:mix[i:i+n]+=v[:n,None]*level*np.array([math.sqrt(1-pan),math.sqrt(1+pan)])
def play(inst,note,b,d,amp,pan=0,release=.14):
    src=a.take(inst,note)[:round(sr*(d*pulse+release))].copy()
    dur=min(len(src),round(release*sr))
    src[-dur:]*=np.cos(np.linspace(0,np.pi/2,dur))**2
    add(src,b*pulse+rng.uniform(-.006,.006),amp*rng.uniform(.96,1.04),pan)
def bounce(name,level):
    # Crossed early reflections and a short, diffuse hall tail.
    for c in range(2):
        t=np.arange(round(sr*1.4))/sr
        ir=rng.normal(0,1,len(t))*np.exp(-5.13*t)*np.clip((t-.022)*120,0,1)
        ir=a.filterband(ir,6500);ir*=.17/np.linalg.norm(ir)
        for dt,gain in [(.037,.099),(.051,.055),(.089,.066)]:ir[round((dt+.004*c)*sr)]+=gain
        mix[:,c]+=signal.fftconvolve(mix[:,c],ir)[:len(mix)]
    mix[:190]*=np.linspace(0,1,190)[:,None]
    mix[-int(sr*.49):]*=np.linspace(1,0,int(sr*.49))[:,None]
    x=a.filterband(mix,52,'high')
    x*=min(10**((level-a.db(x))/20),.82/np.max(abs(x)))
    print(name,round(a.db(x),2),abs(x).max(),len(x)/sr)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-codec:a','libmp3lame','-b:a','176k','dist/music/'+name+'.mp3'],input=x.astype('<f4').tobytes(),check=True)

# Clarinet carries the four-bar dreidel refrain with an eighth pickup.
# Flute and sleigh bells take over for the final phrase of Jingle Bells.
notes=dict(zip('CDEFGABc',[60,62,64,65,67,69,71,72]))
line='E'+'GEGEGE-E'+'GGFED-.D'+'FDFDFD-D'+'GFEDC--.'
# Jingle Bells in the same pulse. Two cells per quarter.
line+='EEE-EEE-'+'EGCDE---'+'FFFFFEEE'+'GGFDC---'
assert len(line)==65
for i,ch in enumerate(line):
    if ch not in notes:continue
    b=.5+i*.5
    n=notes[ch]
    d=.5
    while i+round(d*2)<len(line) and line[i+round(d*2)]=='-':d+=.5
    play(71 if b<17 else 56,n+12,b,d*.78,.55 if b<17 else .39,-.16,.098)
    play(8 if b<17 else 73,n+12,b,d*.87,.22 if b<17 else .35,.22,.18)
    if b>=9:play(48,n,b-.056,d*.91,.21,.25,.15)
    if d>=1:play(10,n+12,b,d,.116,.38,.29)
# Two-beat harmony changes, bass on strong beats, offbeat pizzicato.
chords={'C':(36,52,55,60),'G':(43,50,53,59),'F':(41,53,57,60)}
for i,ch in enumerate('CCCGGGGC'+'CCCCFCGC'):
    b=1+i*2
    bass,*v=chords[ch]
    play(42,bass+12,b,1.21,.28,-.08,.19)
    play(45,bass+(7 if i%2 and ch=='C' else 0),b,.77,.39,-.16)
    for j,n in enumerate(v):
        play(45,n,b+1,.43,.21,j*.36-.36,.12)
        play(48,n,b-.052,1.94,.112+.003*i,j*.53-.54,.21)
    if i in [3,7,11,15]:
        for j,n in enumerate(v+[v[0]+12]):play(46,n+12,b+j*.25,.5,.133,.29,.36)
# Bass, brass and bells answer the final cadence with a G7 to C tag.
for b,ns,d in [(33,[55,60,64],.44),(33.5,[57,60,65],.39),(34,[55,59,65],.65),(35,[52,55,60],1.59)]:
    for i,n in enumerate(ns):
        play(60,n,b,d,.25,-.4+i*.33,.21)
        play(48,n+12,b-.03,d,.17,.43-i*.44,.31)
    play(42,ns[0]-12 if b!=35 else 36,b,d,.47,-.06,.12)
    lead={33:67,33.5:69,34:71,35:72}[b]
    play(56,lead,b,d,.36,0,.15);play(10,lead+12,b,d,.27,.08,.54)
    play(47,43 if b!=35 else 36,b,d,.32,0,.4)
text=Path('src/finish-audio.js').read_text()
bell=np.frombuffer(base64.b64decode(re.search("finishBell='([^']+)",text)[1]),'<i2').astype(float)/32768.
bell=signal.resample_poly(bell,441,320);bell/=max(.001,np.std(bell))
for i in range(17,36,2):add(bell,(i-.025)*pulse,.15 if i!=35 else .24,-.19)
bounce('finale',-18.8)
# Two tiny three-pitch calls on sampled open flutes, with a breath release.
mix=buf(2.5)
for start,d in [(.16,.41),(.81,1.24)]:
    for i,n in enumerate([72,76,81]):
        play(78,n,start+.019*i,d,.21,-.22+i*.22,.138)
        play(73,n-12,start+.03*i,d,.23,.04,.17)
bounce('toot',-24.6)
