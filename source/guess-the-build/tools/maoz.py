"""Prepare the 1979 Caltech Brass Quintet recording from IMSLP #1003153.
Run python3 tools/maoz.py <original.mp3> in the site root. The source and
arrangement are CC0. No quantization, tempo changes or splices in the music.
"""
import hashlib
from pathlib import Path
import subprocess as sp
import sys

import numpy as np
from scipy import signal

source = 'https://imslp.org/wiki/Maoz_Tzur_(Deutsch,_Leslie_Joseph)#IMSLP1003153'
rate = 44100

def prepare(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != '943c434bb7c9a380aef0520c7fa8458656b8fbaaee5fa6d6b1a62e39810ddeec':
        raise ValueError('Expected the original Caltech Brass Quintet MP3 from IMSLP.')
    pcm = sp.check_output(['ffmpeg','-v','error','-i',str(path),'-ac','2',
                           '-ar',str(rate),'-f','f32le','-'])
    x = np.frombuffer(pcm, '<f4').reshape(-1,2).astype(float)
    # Narrow, phase-neutral cuts on the two stationary mains tones. Do not
    # remove the low register of the tuba or gate quiet attacks.
    for hz, quality in [(60,95),(180,240)]:
        b, a = signal.iirnotch(hz, quality, fs=rate)
        x = signal.filtfilt(b, a, x, axis=0)
    x = x[round(1.27*rate):round(136.37*rate)]
    for edge, duration in [(x,.075),(x[::-1],.51)]:
        n = round(duration*rate)
        edge[:n] *= np.sin(np.linspace(0,np.pi/2,n))[:,None]**2
    x *= 10**(-2.55/20)
    assert len(x) == round(135.1*rate) and np.max(np.abs(x)) < .95
    tags = {'title':'Ma’oz Tzur (Rock of Ages)','composer':'Traditional',
            'artist':'Caltech Brass Quintet','date':'1979',
            'album':'Chanuka Rehearsal 12-12-1979',
            'copyright':'CC0 1.0 https://creativecommons.org/publicdomain/zero/1.0/',
            'comment':'Arranged by Leslie Joseph Deutsch. Trumpets, John Brugman and Dave Reezer. Horn, Ralph Deutsch. Trombone, Eric Kurzweil. Tuba, Les Deutsch. Hum reduced, edges trimmed and volume adjusted. '+source}
    meta = [arg for key,value in tags.items() for arg in ('-metadata',key+'='+value)]
    sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','2',
            '-i','-','-c:a','libmp3lame','-b:a','256k',*meta,
            'dist/music/maoz-tzur.mp3'],input=x.astype('<f4').tobytes(),check=True)

if __name__=='__main__':
    prepare(Path(sys.argv[1]))
