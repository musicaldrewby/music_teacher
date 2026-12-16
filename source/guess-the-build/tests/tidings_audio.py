"""Check both saved performances against the G-major score, systems 3 and 4.
Source: https://www.christmasmusicsongs.com/PDFleadsheets/we-wish-you-a-merry-christmas-lead-sheet.pdf
Run python3 -B tests/tidings_audio.py from the site root. No synth required.
"""
from pathlib import Path
import subprocess
import numpy as np

sr = 44100
quarter = 60/130
# The refrain follows two bars of intro and eight bars of verse.
# Uppercase D is D4, lowercase d is the high D5. F is F sharp.
scale = 'DEFGABCd'
midi = [62, 64, 66, 67, 69, 71, 72, 74]
# Read as eighth-note slots. Hyphens sustain the preceding pitch.
bars = 'D- G-G-G- F---F- G-F-E- D---A- B-A-G- d-D-DD E-A-F- G---'

def levels(audio,beat,notes=midi,offset=.014,duration=.115):
    start = round((.12+beat*quarter+offset)*sr)
    x = audio[start:start+round(sr*duration)]
    window = np.hanning(len(x))
    hz = 440*2**((np.array(notes)-69)/12)
    basis = np.exp((-2j*np.pi/sr)*hz[:,None]*np.arange(len(x)))
    return 20*np.log10(1e-9+2*np.abs(basis@(window*x))/window.sum())

for file in ('gifts.mp3','gifts-ensemble.mp3'):
    data = subprocess.check_output(['ffmpeg','-loglevel','error','-i',
        str(Path('dist/music')/file),'-ac','1','-ar',str(sr),'-f','f32le','-'])
    audio = np.frombuffer(data,'<f4')
    assert len(audio)==1174959 and np.max(np.abs(audio))<.9
    notes = []
    for i,ch in enumerate(bars.replace(' ','')):
        if ch=='-': continue
        beat = 29+i/2
        amps = levels(audio,beat)
        k = scale.index(ch)
        assert amps.argmax()==k and amps[k]>-20,(file,beat,ch,amps)
        # Differentiate consecutive strikes, including the two eighths on D.
        before = levels(audio,beat,offset=-.093,duration=.081)
        assert amps[k]-before[k]>3,(file,beat,'onset',ch,amps[k]-before[k])
        notes.append(ch)
    assert len(notes)==22
    # D under the pickup, then G on "tidings", including its major third.
    for beat,root in [(39,38),(42,43),(45,43)]:
        bass = levels(audio,beat,[38,43],duration=.22)
        assert bass[[38,43].index(root)] > -37 and np.ptp(bass)>10,(file,beat,bass)
    for beat in (43,44):
        g,b,c = levels(audio,beat,[55,59,60],duration=.19)
        assert min(g,b)>-32 and b-c>12,(file,beat,g,b,c)
    print(file, len(notes),'refrain notes, onsets and D to G checked. Last phrase',' '.join(notes[-12:]))
