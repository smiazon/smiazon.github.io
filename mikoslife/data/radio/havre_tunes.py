"""Station 3, Cité du Havre (2026-12-27): three original harbour tunes with the water in between, played on the game's own recorded notes
(acoustic, clean electric and bass guitar: FreePats, CC0; an upright piano: VSCO 2 CE, CC0: audio/free/CREDITS.md). No synth, nobody else's song.
Writes audio/station3.m4a. Run from the game folder: ../data/.venv/bin/python data/radio/havre_tunes.py"""
import subprocess, numpy as np, os, sys, glob, re
SR = 44100; rng = np.random.default_rng(1967); D = 'audio/free/'
def load(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True); a = np.frombuffer(r.stdout, np.float32).astype(np.float64)
    k = np.argmax(np.abs(a) > 0.02 * np.abs(a).max()); return a[max(0, k - 60):] / np.abs(a).max()
def bank(p): return {int(re.search(r'_(\d+)\.', f)[1]): load(f) for f in sorted(glob.glob(f'{D}guitar/{p}_*.m4a'))}
N = {c: i for i, c in enumerate(['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'])}; N['F#'] = 6; N['C#'] = 1; N['G#'] = 8
mid = lambda s: N[s[:-1]] + 12 * (int(s[-1]) + 1)
def note(b, m, dur, vel, tail):
    k = min(b, key=lambda q: abs(q - m)); r = 2 ** ((m - k) / 12); a = b[k]; n = int(min(len(a) / r - 2, (dur + tail) * SR)); x = np.arange(n) * r; i = x.astype(int); y = a[i] * (1 - (x - i)) + a[i + 1] * (x - i)
    e = np.ones(n); s = int(dur * SR)
    if n > s: e[s:] = np.exp(-np.arange(n - s) / (tail * SR / 4))
    e[-min(n, 900):] *= np.linspace(1, 0, min(n, 900)); return y * e * vel
# a chord: bass note, then the four strings of the guitar from low to high
CH = {'G': 'G1 G2 D3 B3 G4', 'Em': 'E1 E3 G3 B3 E4', 'C': 'C2 C3 G3 C4 E4', 'D': 'D2 D3 A3 D4 F#4', 'Bm': 'B1 B2 F#3 D4 F#4', 'Am': 'A1 A2 E3 C4 E4', 'Cadd': 'C2 C3 G3 D4 E4', 'Dsus': 'D2 D3 A3 D4 G4', 'GB': 'B1 B2 D3 G3 D4',
      'Dm7': 'D2 A2 F3 C4 F4', 'Gm7': 'G1 G2 F3 Bb3 D4', 'C7': 'C2 C3 E3 Bb3 E4', 'Fmaj': 'F1 F2 E3 A3 C4', 'Bbm': 'Bb1 Bb2 F3 A3 D4', 'Em5': 'E2 E3 G3 Bb3 D4', 'A7': 'A1 A2 G3 C#4 E4', 'Dm': 'D2 A2 D3 A3 F4',
      'Cw': 'C2 C3 G3 C4 E4', 'Aw': 'A1 A2 E3 A3 C4', 'Fw': 'F1 F3 A3 C4 F4', 'Gw': 'G1 G2 B3 D4 G4', 'Ew': 'E1 E3 G#3 B3 E4', 'Dw': 'D2 D3 A3 D4 F4', 'CE': 'E1 E3 G3 C4 G4'}
# tunes: [bar, beat, note, beats]
def T(s):
    o = []
    for k, bar in enumerate(s.split('|')):
        b = 0.0
        for w in bar.split(): n, l = w.split(':'); l = float(l); (n != '-') and o.append((k, b, n, l)); b += l
    return o
QUAI_A = ('G D Em C G D C Dsus', T('B4:1 D5:1 G5:2 | F#5:1.5 E5:.5 D5:2 | E5:1 G5:.5 E5:.5 B4:2 | C5:1 D5:1 E5:2 | D5:1 B4:1 G4:1.5 A4:.5 | A4:1 F#4:1 D5:2 | E5:1 D5:.5 C5:.5 G4:1 E4:1 | G4:2 A4:2'))
QUAI_B = ('Em Bm C GB Am D C D', T('E5:1 G5:1 B5:2 | A5:.5 F#5:1.5 D5:2 | E5:1 D5:1 C5:1 E5:1 | D5:3 B4:1 | C5:1 E5:1 A5:1.5 G5:.5 | F#5:2 D5:2 | G5:1 E5:1 C5:1 E5:1 | D5:3 -:1'))
QUAI_E = ('C D G G', T('E5:1 D5:1 C5:1 G4:1 | A4:2 F#4:2 | G4:4 | -:4'))
PASS_A = ('Dm7 Gm7 C7 Fmaj Bbm Em5 A7 Dm', T('A4:1.5 F4:.5 A4:1 C5:1 | Bb4:2.5 G4:.5 F4:1 | E4:1.5 G4:.5 Bb4:1 D5:1 | C5:3 A4:1 | D5:1.5 C5:.5 A4:1 F4:1 | G4:2 Bb4:1 E4:1 | G4:1.5 E4:.5 C#5:2 | D5:3 -:1'))
PASS_B = ('Gm7 C7 Fmaj Bbm Em5 A7 Dm7 A7', T('D5:1 Bb4:1 G4:1.5 A4:.5 | Bb4:1.5 C5:.5 E4:2 | A4:1 C5:1 E5:2 | D5:2 A4:1 F4:1 | G4:1 Bb4:1 D5:1.5 Bb4:.5 | A4:1 G4:1 E4:2 | F4:1 A4:1 C5:2 | C#5:2 E5:1 -:1'))
PASS_E = ('Dm7 A7 Dm Dm', T('A4:1.5 F4:.5 C5:2 | A4:1 G4:1 E4:2 | D4:4 | -:4'))
NAV_A = ('Cw Gw Aw CE Fw Cw Dw Gw', T('E4:2 G4:1 | D5:2 B4:1 | C5:2 A4:1 | G4:3 | A4:1 C5:1 F5:1 | E5:2 C5:1 | D5:1 A4:1 F4:1 | G4:3'))
NAV_B = ('Aw Ew Fw Cw Fw CE Gw Gw', T('E5:2 C5:1 | B4:2 G#4:1 | A4:1 C5:1 F5:1 | G5:2 E5:1 | F5:1 C5:1 A4:1 | G4:2 C5:1 | B4:1 D5:1 G5:1 | D5:3'))
NAV_E = ('Fw Gw Cw Cw', T('A4:1 C5:1 F4:1 | G4:1 B4:1 D5:1 | C5:3 | -:3'))
def check():
    bad = []
    for nm, (c, t), bt in [(k, v, 3 if k[:3] == 'NAV' else 4) for k, v in globals().items() if re.match(r'(QUAI|PASS|NAV)_', k)]:
        cs = c.split(); pcs = [[mid(x) % 12 for x in CH[q].split()] for q in cs]
        for bar, b, n, l in t:
            if bar >= len(cs) or b + l > bt + .01: bad.append((nm, bar, b, n, 'length'))
            if l >= 1: # a held note never grinds a half step over a chord note, except a major seventh under the root
                for p in pcs[bar]:
                    if (mid(n) - p) % 12 == 1: bad.append((nm, bar + 1, n, cs[bar], 'half step'))
    return bad
if 'check' in sys.argv: print(check() or 'clean'); sys.exit()
AC, EL, BA = bank('ac'), bank('el'), bank('ba'); P = {m: load(f'{D}sfx/piano_{n}.m4a') for m, n in {48: 'c3', 55: 'g3', 60: 'c4', 67: 'g4', 72: 'c5', 79: 'g5', 84: 'c6'}.items()}
h = lambda s=.009: rng.normal(0, s)
class Tape:
    def __init__(s, sec): s.a = np.zeros((int(sec * SR), 2))
    def put(s, t, y, pan=0.):
        i = int(max(0, t) * SR); n = min(len(y), len(s.a) - i)
        if n > 0: s.a[i:i + n, 0] += y[:n] * np.cos((pan + 1) * np.pi / 4); s.a[i:i + n, 1] += y[:n] * np.sin((pan + 1) * np.pi / 4)
def band(plan, bpm, bt, comp, solo):
    """plan: [(part, who sings, how full 0..2)]"""
    B = 60 / bpm; tp = Tape(sum(len(p[0].split()) for p, _, _ in plan) * bt * B + 6); t = .3
    for (chords, tune), who, full in plan:
        cs = chords.split()
        for k, c in enumerate(cs):
            ns = [mid(x) for x in CH[c].split()]; t0 = t + k * bt * B; last = tune[-1][0] < k and k == len(cs) - 1
            if last: continue
            for b, s, l, v in comp[min(full, len(comp) - 1)]:
                for j, q in enumerate(s if isinstance(s, tuple) else (s,)): tp.put(t0 + (b + j * .025) * B + h(), note(AC, ns[q], l * B, v * (1 + h(.09)), .5), -.30)
            if full:
                r = ns[0]; r += 12 if r < 28 else 0; tp.put(t0 + h(.006), note(BA, r, bt * .55 * B, .38, .25), 0); fifth = r + 7 if r + 7 <= 43 else r - 5
                if full > 1: tp.put(t0 + (bt / 2 if bt == 4 else 2) * B + h(.006), note(BA, fifth, B * .8, .28, .2), 0)
        for bar, b, n, l in tune:
            sw = .04 * B if b % 1 else 0; m = mid(n); t0 = t + (bar * bt + b) * B + sw
            for w in who: bk, up, v, pan, tl = solo[w]; tp.put(t0 + h(.012), note(bk, m + up, l * B * .96, v * (1 + h(.1)) * (1.08 if b == 0 else 1), tl), pan)
        t += len(cs) * bt * B
    a = tp.a; ir = rng.normal(0, 1, (int(1.8 * SR), 2)) * np.exp(-np.arange(int(1.8 * SR)) / (.36 * SR))[:, None]; ir /= np.sqrt((ir ** 2).sum(0)); nf = 1 << int(np.ceil(np.log2(len(a) + len(ir)))); F = np.fft.rfftfreq(nf, 1 / SR); W = 1 / np.sqrt(1 + (260 / np.maximum(F, 1)) ** 4) / np.sqrt(1 + (F / 4200) ** 4)
    for c in (0, 1): a[:, c] += .17 * np.fft.irfft(np.fft.rfft(a[:, c], nf) * np.fft.rfft(ir[:, c], nf) * W, nf)[:len(a)]
    a = a / np.sqrt((a ** 2).mean()) * .1; f = int(2.5 * SR); a[-f:] *= np.linspace(1, 0, f)[:, None]; return a
SOLO = {'p': (P, 0, .42, .16, .5), 'P': (P, 12, .2, .3, .6), 'e': (EL, 0, .4, .26, .35), 'a': (AC, 0, .5, .1, .4)}
PICK = [[(0, 1, 2, .3), (1, 3, 1, .2), (2, 2, 2, .2), (3, 4, 1, .2)], [(0, 1, 2, .32), (.5, 3, 1, .17), (1, 4, 1, .2), (1.5, 3, 1, .16), (2, 2, 2, .24), (2.5, 3, 1, .17), (3, 4, 1, .2), (3.5, 3, .5, .15)]]
BOSSA = [[(0, 1, 1.5, .28), (0, (2, 3, 4), .8, .15), (1.5, (2, 3, 4), .5, .17), (3, (2, 3, 4), .7, .16)], [(0, 1, 1, .26), (0, (2, 3, 4), .7, .16), (1.5, (2, 3, 4), .4, .19), (2.5, (2, 3, 4), .4, .15), (3.5, (2, 3, 4), .4, .17)]]
WALTZ = [[(0, 1, 2.4, .3), (1, (2, 3), 1, .16), (2, (3, 4), .9, .15)], [(0, 1, 2.4, .32), (1, 2, 1, .2), (1.5, 3, 1, .16), (2, 4, .9, .2), (2.5, 3, .4, .15)]]
intro = lambda x, n: (' '.join(x[0].split()[:n]), [(-1, 0, 'G4', 0)][:0] or [(0, 0, x[1][0][2], .01)])
quiet = lambda x, n: (' '.join(x[0].split()[:n]), [(n - 1, 0, x[1][0][2], 0.)])
t1 = band([(quiet(QUAI_A, 4), '', 0), (QUAI_A, 'p', 1), (QUAI_A, 'p', 2), (QUAI_B, 'e', 2), (QUAI_A, 'pP', 2), (QUAI_B, 'p', 2), (QUAI_A, 'e', 1), (QUAI_E, 'p', 1)], 92, 4, PICK, SOLO)
t2 = band([(quiet(PASS_A, 4), '', 0), (PASS_A, 'e', 1), (PASS_A, 'e', 2), (PASS_B, 'p', 2), (PASS_A, 'e', 2), (PASS_B, 'pP', 2), (PASS_A, 'p', 1), (PASS_E, 'e', 1)], 108, 4, BOSSA, SOLO)
t3 = band([(quiet(NAV_A, 4), '', 0), (NAV_A, 'p', 0), (NAV_A, 'p', 1), (NAV_B, 'p', 2), (NAV_A, 'e', 1), (NAV_B, 'pP', 2), (NAV_A, 'pP', 1), (NAV_E, 'p', 0)], 84, 3, WALTZ, SOLO)
gap = 7 * SR; parts = [t1, t2, t3]; total = sum(map(len, parts)) + gap * 3; out = np.zeros((total, 2)); i = int(3.5 * SR); marks = []
for p in parts: out[i:i + len(p)] += p; marks.append(round(i / SR)); i += len(p) + gap
s = load(D + 'ambience/marina.m4a'); f = 2 * SR; s = s / np.sqrt((s ** 2).mean()); lp = s[:-f].copy(); lp[:f] = lp[:f] * np.sqrt(np.linspace(0, 1, f)) + s[-f:] * np.sqrt(np.linspace(1, 0, f)); w = np.tile(lp, total // len(lp) + 1)[:total]
g = np.full(total, .004); 
env = np.abs(out).sum(1); k = SR // 10; e = env[:len(env) // k * k].reshape(-1, k).max(1); on = np.convolve(e > .01, np.ones(15), 'same') > 0; g2 = np.repeat(np.where(on, .0035, .022), k); g[:len(g2)] = g2; c = np.cumsum(np.insert(g, 0, 0)); m = 2 * SR; g = np.concatenate([(c[m:] - c[:-m]) / m, np.full(m - 1, g[-1])]); out += (w * g)[:, None]
nf = 1 << int(np.ceil(np.log2(total))); F = np.fft.rfftfreq(nf, 1 / SR); G = 1 / np.sqrt(1 + (58 / np.maximum(F, 1)) ** 4) / np.sqrt(1 + (F / 9500) ** 4)
for c in (0, 1): out[:, c] = np.fft.irfft(np.fft.rfft(out[:, c], nf) * G, nf)[:total]
f = SR; out[:f] *= np.linspace(0, 1, f)[:, None]; out[-f:] *= np.linspace(1, 0, f)[:, None]; out = np.tanh(out * 2.4) / 1.3
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', str(SR), '-c:a', 'aac', '-b:a', '128k', 'audio/station3.m4a'], input=out.astype(np.float32).tobytes(), check=True)
print('station3.m4a', round(total / SR), 's', os.path.getsize('audio/station3.m4a') // 1024, 'KB', 'tunes start at', marks)
