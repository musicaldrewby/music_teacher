"""Render the game's original short cues with FluidSynth, TimGM6mb and ffmpeg."""
import ctypes as ct
from ctypes.util import find_library
import os
from pathlib import Path
import subprocess
import numpy as np

ASSETS = Path(__file__).resolve().parents[1]/'dist/assets'
BANK = os.environ.get('FEUD_SOUNDFONT', '/usr/share/sounds/sf2/TimGM6mb.sf2')
RATE = 44100
lib = ct.CDLL(find_library('fluidsynth'))
ptr, num, string = ct.c_void_p, ct.c_int, ct.c_char_p

def api(name, returns, *args):
    m = getattr(lib, name)
    m.argtypes, m.restype = args, returns
    return m

settings = api('new_fluid_settings', ptr)()
api('fluid_settings_setnum',num,ptr,string,ct.c_double)(settings,b'synth.sample-rate',RATE)
api('fluid_settings_setint',num,ptr,string,num)(settings,b'synth.chorus.active',0)
new_synth = api('new_fluid_synth',ptr,ptr)
sfload = api('fluid_synth_sfload',num,ptr,string,num)
select = api('fluid_synth_program_select',num,ptr,num,num,num,num)
start = api('fluid_synth_noteon',num,ptr,num,num,num)
stop = api('fluid_synth_noteoff',num,ptr,num,num)
render = api('fluid_synth_write_s16',num,ptr,num,ptr,num,num,ptr,num,num)
delete = api('delete_fluid_synth',None,ptr)
instruments = [9, 45, 60, 56, 48, 73, 14, 47, 11, 0]  # glock, pizz., horns, trumpet, strings, flute, chimes, timpani, vibes, drums
events = []

def play(ch, notes, t=0., length=.23, v=94):
    for n in [notes] if type(notes) is int else notes:
        events.extend([(round(t*RATE),ch,n,v), (round((t+length)*RATE),ch,n,0)])

def save(cue, seconds, level=.86):
    synth = new_synth(settings)
    bank = sfload(synth, os.fsencode(BANK), 1)
    assert bank>=0
    for ch, program in enumerate(instruments):
        assert select(synth,ch,bank,128 if ch==9 else 0,program)==0
    out = np.zeros((round(RATE*seconds),2),dtype=np.int16)
    offset = 0
    for pos,ch,n,v in sorted(events)+[(len(out),-1,0,0)]:
        assert pos<=len(out)
        if pos>offset:
            buf = out.ctypes.data+offset*4
            render(synth,pos-offset,buf,0,2,buf,1,2)
        if ch>=0:
            if v: start(synth,ch,n,v)
            else: stop(synth,ch,n)
        offset = pos
    delete(synth)
    events.clear()
    x = out.astype(float)/32768.
    assert np.max(np.abs(x))>.001
    x *= level/np.max(np.abs(x))
    tail = int(RATE*min(.25,seconds*.22))
    x[-tail:] *= np.linspace(1.,0.,tail)[:,None]**1.4
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(RATE),'-ac','2','-i','pipe:0','-ac','1','-ar','32000','-b:a','96k',str(ASSETS/(cue+'.mp3'))], input=x.astype('<f4').tobytes(),check=True)
    print(cue, 'peak', round(abs(x).max(),3), 'rms', round(np.mean(x**2)**.5,3))

# Rising, related replies in D major, with lightly staggered attacks.
for k,(bass,line) in enumerate([(50,[66,69,74]),(43,[67,71,74,78]),(45,[64,69,73,76])]):
    play(1,[bass,bass+12],0,.25,110)
    for j,n in enumerate(line):
        t = j*.093
        play(0,n,t,.32,81+j*5)
        play(5,n,t+.011,.099,80)
        play(1,n-12,t+.005,.13,92)
    play(8,line[-1],t,.28,92)
    play(9,54,t,.15,72)
    save('answer-'+str(k+1),1.05)

# Brass pickup and a broad D major landing for the number one answer.
for t,mel,length in [(0,69,.11),(.132,69,.10),(.265,73,.14),(.44,74,.43)]:
    play(3,mel,t,length,91)
    play(2,mel-12,t+.008,length,106)
    play(0,mel+12,t,.25,79)
play(7,45,0,.25,86)
play(7,38,.44,.50,95)
play(4,[50,57,66,69],.42,.47,104)
play(9,49,.44,.38,77)
play(1,[38,50],.44,.35,123)
save('top-answer',1.68)

# A two-note, gentle "time" signal, distinct from a strike.
play(8,81,0,.27,88)
play(8,74,.19,.33,94)
play(0,74,.19,.22,70)
save('thinking-bell',1.,.62)

# A snare crescendo with changing strength and a settling timpani.
for j in range(28):
    t=.035*j+(.002 if j%2 else 0)
    play(9,38 if j%2 else 40,t,.024,42+int(2.5*j)+[6,0,-4,1][j%4])
play(7,45,0,.45,70)
play(7,45,.50,.28,80)
play(7,50,.77,.22,89)
save('drumroll',1.09,.75)

# A short curtain call with a climbing brass fanfare and bell descant.
for t,n,bass,l in [(0,62,38,.14),(.17,66,42,.14),(.34,69,45,.14),(.52,74,50,.32),(.94,71,43,.17),(1.16,73,45,.17),(1.39,74,38,.66)]:
    play(3,n,t,l,99)
    play(2,n-12,t+.01,l,107)
    play(1,[bass,bass+12],t,.22,117)
    play(7,bass if bass<=48 else bass-12,t,.18,89)
    play(0,n+12,t+.014,.23,81)
    play(9,54,t,.1,80)
play(4,[55,62,67],.89,.21,100)
play(4,[57,64,69],1.11,.22,100)
play(4,[50,57,62,66,69],1.34,.78,110)
play(9,49,1.39,.52,92)
play(6,74,1.42,.551,83)
save('champions',2.95,.82)
api('delete_fluid_settings',None,ptr)(settings)
