"""Repair the pickup and one bar of the final refrain.

Run python3 -B tools/tidings.py <original-masters> from the site root. Use
the two original gifts MP3s from dist/music in revision 6d264458, not the
corrected exports. The source score is linked by the song's src field.
"""
from pathlib import Path
import hashlib, sys, subprocess
import numpy as np
if __package__: from . import arrange as a
else: import arrange as a

song = next(s for s in a.songs if s['slug'] == 'gifts')
sr = a.sr
quarter = 60 / song['bpm']

def sample(beat):
    return round(sr * (.12 + beat * quarter))

def replace_beats(dest, pos, source, start, end, gain=1., fade=.046):
    # Crossfade in the decays only. Finish before the next hammer attack.
    n = round(fade * sr)
    edge = round(.004 * sr)
    first = sample(pos) - edge - n
    last = sample(end) - edge
    offset = sample(start) - sample(pos)
    env = np.ones((last - first, 1))
    ramp = np.sin(np.linspace(0, np.pi/2, n))**2
    env[:n, 0] = ramp
    env[-n:, 0] = 1-ramp
    dest[first:last] *= 1-env
    dest[first:last] += source[first+offset:last+offset] * (gain * env)

def repair(piano):
    fixed = piano.copy()
    # G major, pickup on beat 3. Good | ti- dings for | Christ- mas ...
    # Use the pianist's D and G chords from two beats without a new melody
    # attack, and the complete B and G quarter notes from this same take.
    # Sources 18 and 32 already have the correct piano bass and voicing.
    # Each cell ends at its next beat, irrespective of source rounding.
    for b, src, gain in [(41,40,.90),(42,18,.954),(43,28,1.),(44,32,1.)]:
        replace_beats(fixed,b,piano,src,b+1,gain)
    # Both As use the same TimGM marimba and stereo balance as the other
    # quarters. Let the keys ring, then release before the following attack.
    for b, level in [(41,.154),(43,.157)]:
        start = sample(b)
        t = np.arange(sample(b+1)-start) / sr
        release = np.clip((quarter-.006-t)/.090,0,1)
        note = a.take(12,69)[:len(t)] * level * np.sin(release*np.pi/2)**2
        fixed[start:start+len(t)] += note[:,None]*[.9,1.1]
    return fixed

def load(folder,name,digest):
    file = folder / name
    if hashlib.sha256(file.read_bytes()).hexdigest() != digest:
        raise ValueError('Expected the original piano or ensemble master for '+name)
    return a.read(file)

def export(name,samples):
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),
                    '-ac','2','-i','-','-codec:a','libmp3lame','-b:a','256k',
                    '-metadata','title='+song['title'],'-metadata',
                    'album=Guess the Build! Holiday Edition',str(a.D/name)],
                   input=samples.astype('<f4').tobytes(),check=True)

def main(folder):
    piano=load(folder,'gifts.mp3','4a3e4eb8546e6eba3854f1fba0d1c01d10a979a20867cf08d63c25dedd69161b')
    ensemble=load(folder,'gifts-ensemble.mp3','479f16b041ff00d55790ef2e655b272e5bd3ed9afac48d61371d02b77962d34b')
    fixed=repair(piano)
    mix=a.render_mix(song,fixed)
    # Include the strings' anticipation and decay across the bar lines.
    # Keep the original ensemble performance on both sides of this edit.
    replace_beats(ensemble,41,mix,41,46,fade=.125)
    export('gifts.mp3',fixed)
    export('gifts-ensemble.mp3',ensemble)

if __name__=='__main__':
    main(Path(sys.argv[1]))
