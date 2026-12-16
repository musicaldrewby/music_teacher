"""Build the recorded arrangements and word cues with python3 -B tools/dreidel.py.

The vocal line follows Beth's Notes (C, eight bars with an eighth pickup).
The chords are from Practice Space, Holiday Music Collection, pp. 7–8.
Their quarter notes correspond to eighth notes in the vocal chart. Only
the chord symbols are used from that edition. Keep the game's sung text.
"""
from pathlib import Path
import json, math, subprocess as sp
import numpy as np
from scipy import signal
if __package__: from . import arrange as a
else: import arrange as a

MELODY_SOURCE='https://www.bethsnotesplus.com/2011/12/dreidel-song.html'
CHORD_SOURCE=('https://static1.squarespace.com/static/5c16d27a372b964a03cf20ed/'
              't/657a2cb4125a4947add43384/1702505659852/'
              'Holiday%2BMusic%2BCollection%2B2023%2B-%2BPS.pdf#page=9')
sr=a.sr
bpm=90
step=30/bpm
def sec(e): return .12+e*step
def cue(e): return round(sec(e),5)

# Each cell is one eighth note. '-' is a tie, '.' a rest. The first G is
# on the & of 4. The last bar is short by the same eighth as that pickup.
# The next line's pickup is always the last note of the preceding bar.
pitches={'C':60,'D':62,'E':64,'F':65,'G':67}
bars=(
    'CCDDEC-E', 'GGFED-.D', 'DDEEFD-D', 'GFEDC-.E',
    'GEGEGE-E', 'GGFED-.D', 'FDFDFD-D', 'GFEDC-.',
)
assert [len(b) for b in bars]==[8]*7+[7]
intro=16
pickup=intro-1
score='G'+''.join(bars)
end=pickup+len(score)
lead=[]
for i,n in enumerate(score):
    if n in pitches:
        d=1
        while i+d<len(score) and score[i+d]=='-': d+=1
        lead.append((pickup+i,pitches[n],d))
    else:
        assert n in '.-'
cadence=lead[-1][0]
chorus=intro+4*8
song=next(s for s in a.songs if s['slug']=='dreidel')

def lyrics():
    rows=[]
    idx=0
    for m,old in enumerate(song['lines']):
        row=[]
        assert lead[idx][0]==pickup+m*8
        for word,*_ in old:
            e,_,d=lead[idx]
            entry=[word,cue(e)]
            idx+=1
            split={'little':3,'ready':4,'dreidel':4}.get(word.rstrip('.,!').lower())
            if split:
                e,_,d=lead[idx]
                entry.extend([None,dict(index=split,at=cue(e))])
                idx+=1
            if idx==len(lead) or e+d<lead[idx][0]:
                # End the highlight on the printed rest, before the next pickup.
                entry[2:3]=[cue(e+d)]
            row.append(entry)
        rows.append(row)
    assert idx==len(lead)
    return rows

# One symbol per half bar. In each half the move to G7 is ON 'clay'
# and the return to C is ON 'play'. Bass alternates root and fifth.
changes=('C','C','C','G7', 'G7','G7','G7','C')*2
chart=('C','C','C','G7')+changes
assert len(chart)*4==end+1
chords=[c for c in chart for _ in range(2)]
voicing={'C':(36,43,(48,52,55)), 'G7':(43,38,(50,53,59))}

def render():
 lines=lyrics()
 length=round((sec(end)+1.36)*sr)
 parts={k:np.zeros((length,2),np.float32) for k in ['mallet','keys','bass','winds','strings','brush']}
 rng=np.random.default_rng(129)
 def mix(bus,e,snd,level,pan,offset=0):
  start=round((sec(e)+offset)*sr)
  size=min(len(snd),length-start)
  if size>0:parts[bus][start:start+size]+=snd[:size,None]*level*np.sqrt([1-pan,1+pan])
 def play(bus,prog,n,e,d,level,pan=0,tail=.085,offset=0):
  sustain=round(d*sr*30/bpm)
  length=round(sr*tail)
  v=a.take(prog,n)[:sustain+length].copy()
  v[-length:]*=np.cos(np.linspace(0,math.pi/2,length))**2
  mix(bus,e,v,level,pan,offset)
 def keys(n,e,d,level,pan=-.08,tail=.11):
  play('keys',0,n,e,d,level,pan,tail,rng.uniform(-.003,.003))
 # Two bars of piano to establish the beat. Leave the top part
 # clear before the sung pickup and save the marimba for the melody.
 for e,n,d in [(0,64,1.7),(2,67,.8),(3,64,.8),(4,72,1.7),(6,67,1.6),
               (8,64,1.7),(10,60,1.6),(12,62,1.75)]:
  keys(n,e,d,.87,.08)
 # Align the sampled unisons within one waveform cycle. Random jitter
 # here can make the second note of a repeated pitch almost disappear.
 def aligned(inst,n):
  f=440.*2**((n-69)/12)
  span=slice(round(sr*.10),round(sr*.28))
  ref=np.exp(-2j*np.pi*f*np.arange(span.start,span.stop)/sr)
  def phase(p):return np.sum(a.take(p,n)[span]*ref)
  return np.angle(phase(inst)/phase(12))/(2*np.pi*f)
 # Make the repeated notes distinct, but let the long notes sound right
 # up to the next pickup. The wind part reinforces pitch as the mallet fades.
 for e,n,d in lead:
  # Beat 3 and its offbeat are separate attacks. Leave space to
  # rearticulate repeated pitches, especially on 'ready, Then'.
  weight=[1.02,.87,.95,.86,1.00,.90,.89,.78][e%8]
  play('mallet',12,n,e,d-.22,weight,.02,.066)
  play('keys',0,n,e,d-(.31 if d==1 else .24),weight*(.45 if d==1 else .62),.075,.079,aligned(0,n))
  play('winds',71,n,e,d-(.34 if d==1 else .26),weight*(.58 if d==1 else .79),-.13,.076,aligned(71,n))
 for i,code in enumerate(chords):
  e=2*i
  if e>=cadence: break
  root,fifth,upper=voicing[code]
  bass=root if not i%2 else fifth
  # Approach G7 through the third of C so its downbeat is distinct.
  if code=='C' and chords[i+1]=='G7': bass=40
  weight=(.86 if e<intro else .99)*[1.04,.88,1,.90][i%4]
  # Tuck the bass under the held syllable. Leave the short breath before
  # the refrain clear so the high partial of the bass isn't a false pickup.
  low=weight*(.65 if e>=intro and e%8==6 else 1)
  if e!=chorus-2:
   keys(bass,e,.92,low,-.14)
   play('bass',45,bass,e,1.06,.85*low,-.05,.12,-.002)
  # The offbeat piano stays below middle C and softens on pickups.
  chordlevel=.29 if e%8!=6 else .19
  for j,n in enumerate(upper):
   keys(n,e+1+.011*j,.44,weight*chordlevel,.06+j*.075,.083)
  if e>=chorus and (e==chorus or chords[i-1]!=code or not e%8):
   stop=e+2
   while stop<cadence and stop%8 and chords[stop//2]==code: stop+=2
   for j,n in enumerate(upper):
    play('strings',48,n,e,stop-e-.45,.58,[-.32,.34,.19][j],.16,-.022)
  if e>=8:
   t=np.arange(round(sr*.17))/sr
   noise=a.filterband(rng.standard_normal(len(t)),[2100,7800],'band')
   wave=noise*(1-np.exp(-t*196))*np.exp(-t*30)
   mix('brush',e+1,wave,weight*(1 if i%2 else .7),.25,.003)
 # Resolve on the downbeat of 'play'. Let the accompaniment ring
 # through the release while the voice respects the last eighth rest.
 for j,n in enumerate([36,43,48,52,55]):
  keys(n,cadence+.012*j,2.55,.69-.045*j,-.19+.09*j,.46)
  play('strings',48,n,cadence,2.15,.46,-.22+.10*j,.36,-.018)
 play('bass',43,36,cadence,2.16,.78,-.04,.36)
 levels={'mallet':0,'keys':-2.8,'bass':-11.5,'winds':-9.4,'strings':-15.6,'brush':-25}
 for bus,x in parts.items():
  if bus in ['strings','mallet','winds']:x[:]=a.filterband(x,7300 if bus=='mallet' else 5100)
  x*=10**((levels[bus]-a.db(x)-21)/20)
  for c in range(2):
   t=np.arange(round(.8*sr))/sr
   ir=a.filterband(rng.standard_normal(len(t))*np.exp(-6.4*t)*(t>.018),4850)
   ir*=(.10 if bus=='mallet' else .122)/np.linalg.norm(ir)
   x[:,c]+=signal.fftconvolve(x[:,c],ir)[:len(x)]
 for ensemble in [False,True]:
  x=parts['mallet']+parts['keys']
  if ensemble:
   for bus in ('bass','winds','strings','brush'):x+=parts[bus]
  x*=10**((-18.85-a.db(x))/20)
  x=.935*np.tanh(x*1.08)
  x[-sr//2:]*=np.linspace(1.,0.,sr//2)[:,None]
  file=a.D/('dreidel-ensemble.mp3' if ensemble else 'dreidel.mp3')
  sp.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-',
          '-codec:a','libmp3lame','-b:a','160k' if ensemble else '192k','-metadata','title='+song['title'],
          '-metadata','album=Guess the Build! Holiday Edition',str(file)],input=x.astype('<f4').tobytes(),check=True)
  print(file,len(x)/sr,round(a.db(x),2))
 song.update(key='C',lines=lines,cueLead=0,audioRevision=8,src=MELODY_SOURCE,
             chordSource=CHORD_SOURCE,secs=round(length/sr,5),pulse=round(60/bpm,8),bpm=bpm,again=[cue(pickup)])
 Path('src/repertoire.js').write_text('export const songs='+json.dumps(a.songs,separators=(',',':'),ensure_ascii=False)+';\n')
 print(len(lead),'notes,',len(changes),'half bars')
if __name__=='__main__':render()
