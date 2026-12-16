"""Check the exported MP3s without reading the renderer or the karaoke timings.
Run from the root with python3 -B tests/dreidel_audio.py, NumPy and ffmpeg.
"""
from pathlib import Path
import subprocess
import numpy as np

sr = 22050
step = 30 / 90
start = .12 + 15 * step
# Read as vocal phrases beginning on the upbeat, as in Beth's Notes.
# Each symbol is one eighth. An underscore sustains, a period releases.
phrases = ['GCCDDEC_', 'EGGFED_.', 'DDDEEFD_', 'DGFEDC_.',
           'EGEGEGE_', 'EGGFED_.', 'DFDFDFD_', 'DGFEDC_.']
notes = [60, 62, 64, 65, 67]
labels = 'CDEFG'
# Practice Space pp. 7–8. The chord changes on 'clay' and 'play'.
harmonies = 'C C C G7 G7 G7 G7 C C C C G7 G7 G7 G7 C'.split()


def energy(samples, t, pitches=notes, length=.125):
    x = samples[round(sr*t):round(sr*t)+round(sr*length)]
    w = np.hanning(len(x))
    freq = 440 * 2**((np.array(pitches)-69)/12)
    z = np.exp(-2j*np.pi*freq[:, None]*np.arange(len(x))/sr)
    return 20*np.log10(1e-9+np.abs(z @ (w*x))*2/w.sum())


for name in ['dreidel.mp3', 'dreidel-ensemble.mp3']:
    audio = subprocess.check_output(['ffmpeg', '-loglevel', 'error', '-i',
                                    str(Path('dist/music') / name), '-ac', '1',
                                    '-ar', str(sr), '-f', 'f32le', '-'])
    samples = np.frombuffer(audio, '<f4')
    assert abs(len(samples)/sr - (start + 64*step + 1.36)) < .0001
    hits = holds = rests = 0
    for i, letter in enumerate(''.join(phrases)):
        t = start + i*step
        volume = energy(samples, t+.025)
        if letter == '.':
            assert volume.max() < -27, (name, 'rest', t, volume)
            rests += 1
        elif letter == '_':
            assert -30 < volume[last] < -14, (name, 'sustain', t, volume)
            holds += 1
        else:
            last = labels.index(letter)
            assert volume.argmax() == last and volume[last] > -17, (name, t, letter, volume)
            # Test the actual attack, including repetitions of a single pitch.
            before = energy(samples, t-.11, length=.10)
            assert volume[last]-before[last] > 7, (name, 'attack', t, letter)
            hits += 1
    assert (hits, holds, rests) == (52, 8, 4)
    for j, chord in enumerate(harmonies):
        t = start + (4*j+1)*step
        # Check for a low C or G on the beat, plus the corresponding
        # inner voices. Check the chord quality separately from the root.
        root = energy(samples, t+.035, [36, 43], length=.22)
        assert root[int(chord=='G7')] > -36, (name, j, root)
        keys = energy(samples, t+step+.035, [48, 52, 55, 50, 53, 59], length=.137)
        contrast = keys[:3].mean() - keys[3:].mean()
        assert (contrast if chord=='C' else -contrast) > 7, (name, j, chord, keys)
    print(name, hits, 'notes,', holds, 'holds,', rests, 'rests and', len(harmonies), 'chords verified')
