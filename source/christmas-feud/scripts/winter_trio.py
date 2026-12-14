"""The Christmas Feud writing music. This score also supplies the printed lead sheet.
Run with Python 3, NumPy, SciPy, pyFluidSynth, TimGM6mb and FFmpeg.
"""
from pathlib import Path
import os

OUT = Path(__file__).resolve().parents[1] / 'dist' / 'assets'
TITLE = 'Snow on the Keys'
BPM = 96
BEAT = 60 / BPM
RATE = 44100
BANK = os.environ.get('FEUD_SOUNDFONT', '/usr/share/sounds/sf2/TimGM6mb.sf2')

# Melody lengths in eighths. A second chord falls on beat 3, except in the
# waltz where it comes on beat 2. The bass part is in beats, with _ for ties.
# Each line ends in a chosen left-hand comping rhythm and a phrase dynamic.
SCORE = [
# Two bars of rubato-sounding fills with the brushes setting the pulse.
('F69 Ab13',   'R1 A41 C52 Eb51 D51 C52',     'F2 _ Ab2 _', 'a',.79),
('Gm9 C13',   'Bb41 A41 G42 R1 D41 G41 A41', 'G2 D3 C3 E2', 'b',.81),

# Deck the Halls. Piano leads in two, bass starts walking on the repeat.
('Fmaj9',     'C53 Bb41 A42 G42',             'F2 _ C3 E2', 'c',.97),
('F6/A D7#9', 'F42 G42 A42 F42',              'A2 _ D3 Db3', 'd',.89),
('Gm9 C13',   'G41 A41 Bb41 G41 A42 G42',     'G2 D3 C3 Bb2', 'a',.94),
('F69 C9sus', 'F42 E42 F42 R1 G41',           'A2 _ C3 E2', 'b',.81),
('F69',       'C53 Bb41 A42 G42',             'F2 A2 C3 Bb2', 'e',.91),
('Am7 D7#9',  'F42 G42 A42 F42',              'A2 E2 D2 F#2', 'a',.88),
('Gm9 C13',   'G41 A41 Bb41 G41 A42 G42',     'G2 A2 Bb2 C3', 'd',.95),
('Fmaj9 F13', 'F42 E42 F43 R1',               'F2 G2 A2 F2', 'f',.84),
# Lift into the bridge, a brief secondary dominant, then a softer return.
('Bbmaj9',    'A42 Bb42 C52 A42',             'Bb2 D3 C3 B2', 'g',.97),
('Gm9 D7b9',  'Bb42 C52 D52 A42',             'G2 Bb2 D3 Ab2', 'b',1.0),
('G13',       'B41 C51 D51 E51 F52 E52',      'G2 A2 B2 E2', 'e',1.01),
('Gm9 C13',   'D52 C52 C53 R1',              'G2 D3 C3 E2', 'a',.85),
('Fmaj9',     'C53 Bb41 A42 G42',             'F2 _ E2 Eb2', 'c',.90),
('Dm9 D7#9',  'F42 G42 A42 F42',              'D2 A2 D3 Ab2', 'b',.84),
('Gm9 C9sus', 'D51 D51 D51 D51 C52 Bb42',     'G2 _ C3 Bb2', 'a',.94),
('F69',       'A42 G42 F42 C42',              'F2 _ _ C3', 'h',.81),

# We Wish You a Merry Christmas. Same quarter note, now a jazz waltz.
('F69',       'F42 F41 G41 F41 E41',          'F2 _ A2', 'i',.92),
('Bbmaj9',    'D42 D42 D42',                  'Bb2 _ A2', 'j',.82),
('Gm9',       'G42 G41 A41 G41 F41',          'G2 _ D3', 'k',.95),
('C13',       'E42 C42 C42',                  'C3 _ Bb2', 'l',.80),
('A7b9',      'A42 A41 Bb41 A41 G41',         'A2 _ C#3', 'i',.97),
('Dm9',       'F42 D42 C41 C41',              'D3 _ A2', 'j',.87),
('Gm9 C13',   'D42 G42 E42',                  'G2 C3 E2', 'm',.88),
('F69',       'F44 C42',                      'F2 A2 C3', 'n',.77),

('Fmaj9',     'F42 F42 F42',                  'F2 G2 A2', 'j',.90),
('Am7',       'E44 E42',                      'A2 C3 E3', 'k',.81),
('Bbmaj9',    'F42 E42 D42',                  'Bb2 A2 G2', 'i',.90),
('C9sus',     'C44 G42',                      'C3 Bb2 G2', 'l',.81),
('F6/A',      'A42 G42 F42',                  'A2 C3 A2', 'k',.96),
('Bbmaj9',    'C52 C42 C41 C41',              'Bb2 D3 Ab2', 'n',.89),
('Gm9 C13',   'D42 G42 E42',                  'G2 C3 E2', 'm',.90),
('F69 C9sus', 'F44 C42',                      'F2 C3 E2', 'o',.81),

('Fmaj9',     'F42 F41 G41 F41 E41',          'F2 _ A2', 'k',.89),
('Bbmaj9',    'D42 D42 D42',                  'Bb2 D3 Ab2', 'l',.79),
('G13',       'G42 G41 A41 G41 F41',          'G2 _ Db3', 'i',.92),
('C13',       'E42 C42 C42',                  'C3 E2 G2', 'j',.82),
('A7b9',      'A42 A41 Bb41 A41 G41',         'A2 _ C#3', 'n',.94),
('Dm9 D7#9',  'F42 D42 C41 C41',              'D3 D2 F#2', 'o',.83),
('Gm9 C13',   'D42 G42 E42',                  'G2 C3 _', 'm',.82),
('F69',       'F46',                          'F2 _ _', 'p',.77)
]

VOICES = {
 'F69':    'A3 D4 G4', 'Fmaj9':'A3 C4 E4 G4', 'F6/A':'C4 D4 A4',
 'Ab13':   'Gb3 Bb3 C4 F4', 'F13':'A3 D4 Eb4 G4',
 'Bbmaj9': 'D3 A3 C4 F4', 'C13':'Bb3 D4 E4 A4', 'C9sus':'Bb3 D4 F4 G4',
 'Am7':    'G3 C4 E4', 'A7b9':'G3 Bb3 C#4 E4',
 'Dm9':    'F3 C4 E4 A4', 'D7#9':'F#3 C4 F4', 'D7b9':'F#3 C4 Eb4 A4',
 'Gm9':    'Bb3 D4 F4 A4', 'G13':'F3 B3 E4 A4'
}

def key(name):
    p = {'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}[name[0]]
    return 12*(int(name[-1])+1)+p+name.count('#')-name.count('b')

def form():
    pos=0
    for j,(chords,pattern,bass,comp,dyn) in enumerate(SCORE):
        meter=4 if j<18 else 3
        notes=[(x[:-1],int(x[-1])) for x in pattern.split()]
        assert sum(n for _,n in notes)==2*meter and len(bass.split())==meter,j
        yield j,pos,meter,chords.split(),notes,bass.split(),comp,dyn
        pos+=meter
    assert pos*BEAT==90

# Individual rhythms, in quarter notes. Swung eighths are written straight.
COMP = {
 'a':[(0,1.15),(2.5,1.22)], 'b':[(.5,1.10),(2,1.64)],
 'c':[(0,1.85),(2.5,.7)],'d':[(0,.85),(1.5,.31),(2,1.69)],
 'e':[(.5,1.9),(3,.59)], 'f':[(0,1.51),(2.5,.95)],
 'g':[(0,.7),(1.5,1.5)], 'h':[(0,2.69)],
 'i':[(0,1.38),(2,.49)], 'j':[(.5,1.8)],
 'k':[(0,1.73)], 'l':[(0,.7),(1.5,1.09)],
 'm':[(0,.83),(1,1.62)], 'n':[(.5,1.36),(2.5,.34)],
 'o':[(0,.80),(1.5,1.04)], 'p':[(0,2.32)]
}

# Small, improvised replies in space the melody leaves open.
FILLS = {
 5:[(2.55,'A4',.31),(3,'C5',.38)],9:[(2.5,'A4',.43),(3,'D5',.38),(3.5,'C5',.31)],
 13:[(2.5,'G4',.29),(3,'A4',.54),(3.5,'Bb4',.35)],
 17:[(2.5,'C5',.82)],19:[(1.5,'A4',.24),(2,'Bb4',.61)],
 21:[(1.44,'G4',.53),(2,'A4',.38),(2.5,'G4',.38)],25:[(1,'A4',.5),(1.5,'G4',.4)],
 27:[(1,'G4',.66),(1.5,'C5',.38)],29:[(1,'D4',.5),(1.5,'F4',.31)],
 33:[(1,'C5',.42),(1.5,'Bb4',.32),(2,'G4',.54)],
 35:[(1.5,'F4',.39),(2,'Bb4',.67)],37:[(1.5,'G4',.32),(2,'C5',.60)],
 41:[(.18,'A4',1.94),(.30,'C5',1.83),(.51,'G5',1.46)]
}


def render():
    import subprocess
    import numpy as np
    from scipy import signal as sg
    import fluidsynth
    from functools import lru_cache
    rng=np.random.default_rng(4711)
    N=90*RATE
    def band(x,lo,hi):
        return sg.sosfilt(sg.butter(2,[lo,hi],btype='bandpass',fs=RATE,output='sos'),x)
    def rms(x):
        return np.sqrt(np.mean(x*x))
    def white(n):
        return rng.standard_normal(n).astype('f')
    def noise(n,lo,hi):
        x=band(white(n),lo,hi)
        return x/rms(x)
    # Isolate dry acoustic notes, then revoice the keyboard and vary the
    # damper, bass release, unison-string tuning and microphone perspective.
    synth=fluidsynth.Synth(gain=.65,samplerate=RATE,channels=16,**{'synth.reverb.active':0,'synth.chorus.active':0})
    bank=synth.sfload(BANK)
    assert bank>=0
    for ch,program in enumerate((0,32)):
        assert synth.program_select(ch,bank,0,program)==0
    @lru_cache(None)
    def sample(n,bass):
        ch=int(bass)
        synth.noteon(ch,n,77 if bass else 68)
        x=synth.get_samples(RATE*4).astype(float)[::2]/32768
        synth.noteoff(ch,n)
        synth.get_samples(RATE*2)
        assert .0001<rms(x[:10000]) and max(abs(x))<.999,(n,bass)
        return x/rms(x[:8200])
    mix={k:np.zeros((N,2),dtype='f') for k in ('lead','chord','bass','brush','fill')}
    def put(name,t,sound,pan=0):
        i=round(RATE*t)
        if i<0:
            sound=sound[-i:]
            i=0
        sound=sound[:N-i]
        mix[name][i:i+len(sound),0]+=sound*np.sqrt(1-pan)
        mix[name][i:i+len(sound),1]+=sound*np.sqrt(1+pan)
    def note(part,k,t,d,amp,release=.118):
        bass=part=='bass'
        n=key(k) if isinstance(k,str) else k
        dry=sample(n,bass)
        L=min(len(dry)-600,round((d+release*5)*RATE))
        tm=np.arange(L)/RATE
        amp*=rng.uniform(.937,1.055)
        # A small finger slide on the double bass. The piano's upper
        # strings beat very lightly against their unisons after the attack.
        shift=rng.uniform(-2,2) if bass else rng.normal(0,.6)
        speed=2**(shift/1200)
        idx=np.arange(L)*speed
        if bass:idx+=RATE*.00027*(1-np.exp(-tm/.046))
        track=np.arange(len(dry))
        x=np.interp(idx,track,dry)
        if not bass:
            partner=np.interp(idx*(1+.00078*np.sin(n*2.4)),track,dry)
            x=.82*x+.18*partner
        x=band(x,34 if bass else 85, rng.uniform(1160,1610) if bass else 1950+1470*min(1,amp))
        x*=np.exp(-np.maximum(tm-d,0.)/release)*np.minimum(tm/(.0015 if bass else .0025),1)
        if bass:
            freq=440*2**((n-69)/12)
            x+=.18*np.sin(2*np.pi*freq*tm)*np.exp(-tm*4)*np.exp(-np.maximum(tm-d,0.)/.04)
            x+=.032*noise(L,500,2600)*np.exp(-tm/.022)
        else:
            # Soundboard bloom and the soft mechanical return of a key.
            x+=.06*band(x,300,910)*np.exp(-tm*1.2)
            x+=noise(L,140,590)*.012*np.exp(-abs(tm-d)/.009)
        pan=-.045 if bass else min(.33,max(-.33,(n-64)/61))-.04
        put(part,t,x*amp,pan)
    # Circular wire-brush strokes. Independent textures keep the two hands
    # distinct. No repeated percussion samples or metronome clicks.
    sweep1=noise(N,880,4850)
    sweep2=noise(N,1100,6700)
    senv=np.zeros(N)
    def brush(t,level,side,life):
        L=int(.54*RATE)
        a=np.arange(L)/RATE
        tap=(noise(L,620,5750)*.64+noise(L,220,1000)*.39)*np.exp(-a/life)
        tap+=np.sin(2*np.pi*(170+58*np.exp(-a/.022))*a)*np.exp(-a/.038)*.31
        put('brush',t,tap*level*np.minimum(1,a/.003),side)

    for j,pos,meter,chords,notes,bass,comp,dyn in form():
        w=meter==3
        ratio=(.557 if w else .614)+.016*np.cos(j*1.87)
        def at(b):
            frac=b%1
            u=frac*ratio*2 if frac<.5 else ratio+(frac-.5)*(1-ratio)*2
            return (pos+int(b)+u)*BEAT
        offset=0
        line=[]
        for pitch,length in notes:
            b=offset/2
            if pitch!='R':
                n=key(pitch)
                line.append((b,b+length/2,n))
                # Right hand sits behind the bass. Repeated notes get a fresh attack.
                lag=.028+.009*np.sin(j*1.731)+rng.normal(0,.008)
                if j==41:lag=.050
                duration=at(b+length/2)-at(b)
                dur=duration*(.83 if length==1 else .916)
                if length>=3:dur=duration*.867
                if j==41:dur=1.23
                stress=1.04 if not b else .80 if b%1 else .936
                if j==16 and b<2:stress*=1-(b*.105)
                note('lead',n,at(b)+lag,dur,dyn*stress,release=.116 if length>1 else .084)
            offset+=length
        for b,name,d in FILLS.get(j,[]):
            note('fill',name,at(b)+rng.normal(.026,.005),d*BEAT,.47*dyn,.145)
        for b,d in COMP[comp]:
            chord=chords[-1] if b>=(1 if w else 2) else chords[0]
            voices=[key(k) for k in VOICES[chord].split()]
            limit=min([n for start,stop,n in line if start<b+d and stop>b]+[78])-3
            voices=sorted(set(n if n<=limit else n-12 for n in voices))
            # Leave a natural hand span and thin out low, muddy intervals.
            voices=[n for i,n in enumerate(voices) if not (i and n-voices[i-1]<3 and n<53)]
            if j==41:voices=[48,55,57,62]
            delay=max(.003,rng.normal(.004,.010))
            for k,n in enumerate(voices):
                delay+=rng.uniform(.004,.014) if j!=41 else .018
                note('chord',n,at(b)+delay,d*BEAT*rng.uniform(.96,1.06),
                     dyn*(.52 if not b else .434)*(3/len(voices))**.4,.132)
        # A written bass line, with rests for the fingers to come off the string.
        for i,k in enumerate(bass):
            if k=='_':continue
            length=1
            while i+length<len(bass) and bass[i+length]=='_':length+=1
            elastic=.78 if length==1 else .878
            d=BEAT*length*min(.92,elastic+rng.normal(0,.056))
            if j==41:d=1.18
            note('bass',k,max(.004,at(i)+rng.normal(-.003,.008)),d,
                 dyn*(.91 if i==0 else .72),release=.079)
        for i in range(meter):
            if j==41 and i:continue
            a=round(at(i)*RATE)
            z=min(N,a+int(BEAT*RATE))
            frac=np.linspace(0,1,z-a,endpoint=False)
            strong=(i==1 if w else i in (1,3))
            senv[a:z]=(.39+.61*(np.sin(np.pi*(frac+.22))**2))*(1.10 if strong else .86)*dyn
            brush(at(i)+rng.uniform(.003,.019),(.93 if strong else .44)*dyn,
                  .26 if strong else -.31,rng.uniform(.037,.067))
            if (strong and (j*3+i)%4!=0) or (i==meter-1 and j in [1,9,17,25,33,39]):
                brush(at(i+.5)+.009,.264*dyn,-.31,.041)
        if j==41:senv[a:z]*=np.linspace(1.,0.,z-a)**2
    synth.delete()
    move=np.arange(N)/RATE
    senv=sg.sosfilt(sg.butter(2,25,fs=RATE,output='sos'),senv)
    for s,p in [(sweep1,-.38),(sweep2,.36)]:
        put('brush',0,s*senv*(.113+.046*np.sin(move*(2*np.pi/BEAT)+p*6)),p)
    del sweep1,sweep2,move,senv
    # Close microphones in a small, warm room. Bass is centered and drier.
    dry=np.zeros((N,2),dtype='f')
    wet=np.zeros_like(dry)
    for name,ratio,send in [('lead',1,.184),('chord',.71,.194),('bass',.80,.085),('brush',.106,.135),('fill',.246,.22)]:
        x=mix[name]
        x*=ratio/rms(x)
        dry+=x
        wet+=send*x
    master=dry.copy()
    for channel in (0,1):
        u=np.arange(int(1.85*RATE))/RATE
        ir=band(white(len(u)),180,5500)*np.exp(-u*4.64)*np.clip((u-.017)/.023,0,1)
        ir/=np.linalg.norm(ir)
        for sec,v in zip([.013,.020,.037,.042,.059,.086],[.66,-.42,.39,.45,-.24,.21]):
            ir[round((sec+channel*.0028)*RATE)]+=v
        master[:,channel]+=sg.oaconvolve(wet[:,channel]+.29*wet[:,1-channel],ir)[:N]
    x=master/rms(master)
    x=sg.sosfilt(sg.butter(2,38,'highpass',fs=RATE,output='sos'),x,axis=0)
    # Gentle peak control and a natural room release inside the last beat.
    x=np.tanh(x*.186)*.86
    x[:440]*=np.linspace(0,1,440)[:,None]
    tail=int(.32*RATE)
    x[-tail:]*=np.cos(np.linspace(0,np.pi/2,tail))[:,None]**2
    assert x.shape==(90*RATE,2)
    dest=OUT/'Snow-on-the-Keys.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(RATE),'-ac','2','-i','pipe:0',
      '-metadata','title='+TITLE,'-metadata','album=Christmas Feud','-metadata','artist=Christmas Feud',
      '-metadata','comment=Deck the Halls and We Wish You a Merry Christmas. Traditional melodies. Piano, double bass and brushes.',
      '-map_metadata','-1','-c:a','libmp3lame','-b:a','128k',str(dest)],input=x.astype('<f4').tobytes(),check=True)
    print('Rendered',dest.name,len(x)/RATE,'seconds, peak',np.round(np.max(abs(x)),3),'RMS',round(20*np.log10(rms(x)),1),'dB')

if __name__=='__main__':
    render()
