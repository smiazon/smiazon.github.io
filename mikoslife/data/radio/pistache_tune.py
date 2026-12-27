"""Pistache's station (2026-12-25): an original night tune, played on the game's own recorded notes (an upright piano, VSCO 2 CE, and a music box,
BigSoundBank, both CC0: audio/free/CREDITS.md). No synth, nobody else's song. Writes audio/station4.m4a.
Run from the game folder: ../data/.venv/bin/python data/radio/pistache_tune.py"""
import subprocess, numpy as np, os
SR = 44100; rng = np.random.default_rng(1108); D = 'audio/free/sfx/'
def load(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True); a = np.frombuffer(r.stdout, np.float32).astype(np.float64)
    k = np.argmax(np.abs(a) > 0.02 * np.abs(a).max()); return a[max(0, k - 60):] / np.abs(a).max()
PN = {48: 'c3', 55: 'g3', 60: 'c4', 67: 'g4', 72: 'c5', 79: 'g5', 84: 'c6'}; MB = {70: 'as', 72: 'c', 75: 'ds', 77: 'f', 79: 'g', 68: 'gs'}   # (the G sharp is the low one, measured)
P = {m: load(f'{D}piano_{n}.m4a') for m, n in PN.items()}; M = {m: load(f'{D}mbox_{n}.m4a') for m, n in MB.items()}
def note(bank, m, dur, vel, tail):
    k = min(bank, key=lambda q: abs(q - m)); r = 2 ** ((m - k) / 12); a = bank[k]; n = int(min(len(a) / r - 2, (dur + tail) * SR)); x = np.arange(n) * r; i = x.astype(int); y = a[i] * (1 - (x - i)) + a[i + 1] * (x - i)
    e = np.ones(n); s = int(dur * SR)
    if n > s: e[s:] = np.exp(-np.arange(n - s) / (tail * SR / 4))
    e[-min(n, 900):] *= np.linspace(1, 0, min(n, 900)); return y * e * vel
BEAT = 60 / 63; BAR = 4 * BEAT; N = {c: i for i, c in enumerate(['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'])}
def mid(s): return N[s[:-1]] + 12 * (int(s[-1]) + 1)
# the left hand: root, then the chord opened upward; four bars a line
CH = {'Eb': 'Eb2 Bb2 G3 D4', 'Cm': 'C3 G3 Eb4 Bb3', 'Ab': 'Ab2 Eb3 C4 G3', 'Bb': 'Bb2 F3 D4 Ab3', 'Gm': 'G2 D3 Bb3 F4', 'Fm': 'F2 C3 Ab3 Eb4', 'EbG': 'G2 Eb3 Bb3 G3', 'Bs': 'Bb2 F3 Eb4 C4'}
A = ['Eb', 'Cm', 'Ab', 'Bs', 'Eb', 'Gm', 'Ab', 'Bb']; B = ['Cm', 'Gm', 'Ab', 'EbG', 'Fm', 'Cm', 'Ab', 'Bs']; END = ['Eb', 'Ab', 'Eb', 'Eb']
# the tune: (bar, beat, note, length in beats)
T1 = [(0, 0, 'G4', 1.5), (0, 1.5, 'Bb4', .5), (0, 2, 'Eb5', 2), (1, 0, 'D5', 1), (1, 1, 'C5', 1), (1, 2, 'G4', 2), (2, 0, 'Ab4', 1.5), (2, 1.5, 'C5', .5), (2, 2, 'F5', 1.5), (2, 3.5, 'Eb5', .5), (3, 0, 'D5', 1), (3, 1, 'C5', 1), (3, 2, 'Bb4', 2),
      (4, 0, 'G4', 1.5), (4, 1.5, 'Bb4', .5), (4, 2, 'G5', 2), (5, 0, 'F5', 1), (5, 1, 'D5', 1), (5, 2, 'Bb4', 2), (6, 0, 'C5', 1), (6, 1, 'Eb5', 1), (6, 2, 'Ab4', 1), (6, 3, 'C5', 1), (7, 0, 'Bb4', 3)]
T2 = [(0, 0, 'Eb5', 1), (0, 1, 'D5', .5), (0, 1.5, 'Eb5', .5), (0, 2, 'G5', 2), (1, 0, 'F5', 1.5), (1, 1.5, 'D5', .5), (1, 2, 'Bb4', 2), (2, 0, 'C5', 1), (2, 1, 'Eb5', 1), (2, 2, 'Ab5', 2), (3, 0, 'G5', 1.5), (3, 1.5, 'Eb5', .5), (3, 2, 'Bb4', 2),
      (4, 0, 'Ab4', 1), (4, 1, 'C5', 1), (4, 2, 'F5', 1), (4, 3, 'G5', 1), (5, 0, 'Eb5', 3), (6, 0, 'C5', 1), (6, 1, 'D5', 1), (6, 2, 'Eb5', 1), (6, 3, 'F5', 1), (7, 0, 'D5', 1.5), (7, 1.5, 'C5', .5), (7, 2, 'Bb4', 1.5)]
T3 = [(0, 0, 'G4', 1.5), (0, 1.5, 'Bb4', .5), (0, 2, 'Eb5', 2), (1, 0, 'C5', 1), (1, 1, 'Eb5', 3), (2, 0, 'Bb4', 1), (2, 1, 'G4', 1), (2, 2, 'Eb4', 2), (3, 0, 'Eb5', 4)]
CALL = [(0, 'Bb5'), (.5, 'Eb5'), (1, 'G5')]   # the station's three notes
plan = [('call',), ('lh', A[:4], .5), ('box', A, T1), ('pno', A, T1), ('both', B, T2), ('call',), ('pno', B, T2), ('box', A, T1), ('both', A, T1), ('end', END, T3), ('rest',)]
L = sum({'call': 2, 'rest': 1}.get(p[0], len(p[1]) if len(p) > 1 else 0) for p in plan) * BAR + 4; out = np.zeros((int(L * SR), 2))
def put(t, y, pan):
    t = max(0, t); i = int(t * SR); n = min(len(y), len(out) - i); out[i:i + n, 0] += y[:n] * np.cos((pan + 1) * np.pi / 4); out[i:i + n, 1] += y[:n] * np.sin((pan + 1) * np.pi / 4)
h = lambda s=.012: rng.normal(0, s)   # a hand, not a clock
t = 0.6
for p in plan:
    if p[0] == 'call':
        for b, n in CALL: put(t + b * BEAT + h(.006), note(M, mid(n), 2.5, .34, 1.5), .1)
        for b, n in CALL[::-1]: put(t + (4 + b) * BEAT + h(.006), note(M, mid(n), 2.5, .2, 1.5), -.1)
        t += 2 * BAR; continue
    if p[0] == 'rest': t += BAR; continue
    for k, c in enumerate(p[1]):
        ns = [mid(x) for x in CH[c].split()]; last = p[0] == 'end' and k == len(p[1]) - 1
        for j, (b, q) in enumerate([(0, 0), (1, 1), (1.5, 2), (2, 3), (3, 2)] if not last else [(0, 0), (.12, 1), (.24, 2), (.4, 3)]): put(t + (k * 4 + b) * BEAT + h(), note(P, ns[q], (4 - b) * BEAT * (.95 if not last else 2), (.30 if j == 0 else .19) * (1 + h(.08)) * (1 if p[0] != 'box' else .8), .5), -.28 + .05 * q)
    if len(p) > 2 and not isinstance(p[2], float):
        for bar, b, n, l in p[2]:
            at = t + (bar * 4 + b) * BEAT
            if p[0] in ('box', 'both', 'end'): put(at + h(.007), note(M, mid(n) + (12 if p[0] == 'both' else 0 if mid(n) >= 66 else 12), l * BEAT + 1.2, .30 if p[0] != 'both' else .16, 1.2), .3)
            if p[0] in ('pno', 'both'): put(at + h(.014), note(P, mid(n), l * BEAT * .97, .40 * (1 + h(.1)), .35), .12)
    t += len(p[1]) * BAR
# a small room, then the little transmitter on the roof: no deep bass, no bright top, a few crackles, the wind
ir = rng.normal(0, 1, (int(1.5 * SR), 2)) * np.exp(-np.arange(int(1.5 * SR)) / (.34 * SR))[:, None]; ir /= np.sqrt((ir ** 2).sum(0)); nf = 1 << int(np.ceil(np.log2(len(out) + len(ir))))
for c in (0, 1): out[:, c] += .20 * np.fft.irfft(np.fft.rfft(out[:, c], nf) * np.fft.rfft(ir[:, c], nf), nf)[:len(out)]
CR = [load(f'{D}crackle_{i}.m4a') for i in (1, 2, 3, 4)]; g = 1.0
while g < L - 2: put(g, CR[rng.integers(4)] * rng.uniform(.008, .03), rng.uniform(-.4, .4)); g += rng.exponential(2.2)
w = load('audio/free/ambience/wind.m4a'); w = np.tile(w, int(np.ceil(len(out) / len(w))))[:len(out)]; out += (w * .02)[:, None]
F = np.fft.rfftfreq(nf, 1 / SR); G = 1 / np.sqrt(1 + (95 / np.maximum(F, 1)) ** 4) / np.sqrt(1 + (F / 6200) ** 4)
for c in (0, 1): out[:, c] = np.fft.irfft(np.fft.rfft(out[:, c], nf) * G, nf)[:len(out)]
f = int(.5 * SR); out[:f] *= np.linspace(0, 1, f)[:, None]; out[-2 * f:] *= np.linspace(1, 0, 2 * f)[:, None]; out = np.tanh(out / np.abs(out).max() * 1.15) * .8
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', str(SR), '-c:a', 'aac', '-b:a', '128k', 'audio/station4.m4a'], input=out.astype(np.float32).tobytes(), check=True)
print('station4.m4a', round(len(out) / SR), 's', os.path.getsize('audio/station4.m4a') // 1024, 'KB', 'peak bars', round(t))
