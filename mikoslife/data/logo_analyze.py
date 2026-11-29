#!/usr/bin/env python3
"""Reads each logo in assets/logos (sanitised SVG or PNG <= 256 px) and writes data/logos_meta.json: its shape (aspect), its
colours (the brand colours, made bright enough for neon), and how the sign lights it (look):
  cut   - a lit cut-out in the logo's own colours (dark ink turns to the sign's tube colour, the rest is brightened)
  mono  - one colour logo: the shape lit in that colour (white inner details stay white-hot)
  tube  - one colour logo traced as glass tube: its outline lit, the inside faint
  plate - dark words on a light plate (the reverse)
  neg   - light words or marks on a dark plate: the light parts lit in the tint, the plate a faint glow
Needs Pillow and resvg-py (not in the system Python):  <venv>/bin/python -I data/logo_analyze.py
The logo files are untrusted downloads: they are only parsed as images here, never run."""
import os, io, json, colorsys, hashlib
from PIL import Image
import resvg_py
HERE = os.path.dirname(os.path.abspath(__file__)); LOGOS = os.path.join(HERE, '..', 'assets', 'logos')
Image.MAX_IMAGE_PIXELS = 20_000_000

def H(s, k=''): return int(hashlib.md5((s + '|' + k).encode()).hexdigest()[:8], 16) / 0xffffffff

def load(fp):
    if fp.endswith('.svg'):
        png = resvg_py.svg_to_bytes(svg_string=open(fp, encoding='utf-8').read(), width=256)
        im = Image.open(io.BytesIO(bytes(png))).convert('RGBA')
    else: im = Image.open(fp).convert('RGBA')
    bb = im.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox()
    return im.crop(bb) if bb else im

def hexc(r, g, b): return '#%02x%02x%02x' % (int(r), int(g), int(b))

def neon(rgb):
    """a brand colour made bright enough to read as lit glass"""
    h, s, v = colorsys.rgb_to_hsv(*[c / 255 for c in rgb])
    if s < 0.18: return '#f4f2ec'
    v = max(v, 0.92); s = min(s, 0.88) if v > 0.9 else s
    r, g, b = colorsys.hsv_to_rgb(h, s, v); return hexc(r * 255, g * 255, b * 255)

def analyse(fp):
    im = load(fp); W, Hh = im.size
    sm = im.copy(); sm.thumbnail((96, 96))
    px = [p for p in sm.getdata() if p[3] > 140]
    n = max(1, len(px))
    buckets = {}
    dark = light = 0
    for r, g, b, a in px:
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if v < 0.22: dark += 1; continue
        if s < 0.14 and v > 0.78: light += 1; continue
        if s < 0.14: key = 'grey'
        else: key = int(h * 12) % 12
        bk = buckets.setdefault(key, [0, 0, 0, 0]); bk[0] += 1; bk[1] += r; bk[2] += g; bk[3] += b
    cols = sorted(([k, c[0] / n, (c[1] / c[0], c[2] / c[0], c[3] / c[0])] for k, c in buckets.items()), key=lambda x: -x[1])
    hues = [c for c in cols if c[0] != 'grey' and c[1] > 0.06]
    fill = len(px) / max(1, sm.size[0] * sm.size[1])
    return {'dh': dhash(im), 'w': W, 'h': Hh, 'asp': round(W / max(1, Hh), 3), 'dark': round(dark / n, 3), 'light': round(light / n, 3), 'fill': round(fill, 3),
            'hues': [[c[0], round(c[1], 3), hexc(*c[2]), neon(c[2])] for c in hues[:4]], 'grey': round(sum(c[1] for c in cols if c[0] == 'grey'), 3)}

def dhash(im):
    """a 64-bit difference hash of the logo on mid grey (two files of one logo come out within a few bits)"""
    bg = Image.new("RGBA", im.size, (128, 128, 128, 255)); bg.alpha_composite(im)
    g = bg.convert('L').resize((9, 8), Image.LANCZOS); px = list(g.getdata()); v = 0
    for y in range(8):
        for x in range(8): v = v << 1 | (px[y * 9 + x] > px[y * 9 + x + 1])
    return '%016x' % v

LOOK_FIX = {'boutique-salmo-nature': 'plate', 'g-star-canada-inc': 'tube'}  # checked by eye on the preview sheets
def look(slug, m):
    if slug in LOOK_FIX: return LOOK_FIX[slug]
    nh = len(m['hues'])
    hs = sum(h[1] for h in m['hues'])
    if m['dark'] > 0.35 and m['light'] > 0.005 and m['fill'] > 0.6 and hs < 0.1: return 'neg'  # light words on a solid dark plate: the words lit, the plate a faint glow
    if m['light'] > 0.35 and m['dark'] > 0.06 and m['fill'] > 0.6 and hs < 0.15: return 'plate'  # dark words on a solid light plate: the words lit, the plate a faint glow
    if nh >= 2: return 'cut'
    one = nh == 1 and m['hues'][0][1] > 0.5
    if nh == 0 or one:
        if m['light'] > 0.12 and m['dark'] > 0.12: return 'cut'  # two tones (black and white): a cut-out, the black lit in the tube colour
        return 'tube' if H(slug, 'look') < 0.4 and m['fill'] < 0.55 else 'mono'
    return 'cut'

if __name__ == '__main__':
    out = {}
    for fn in sorted(os.listdir(LOGOS)):
        if not fn.endswith(('.svg', '.png')): continue
        slug = fn.rsplit('.', 1)[0]
        try:
            m = analyse(os.path.join(LOGOS, fn)); m['file'] = fn; m['look'] = look(slug, m); out[slug] = m
        except Exception as e: print('ERR', fn, e)
    json.dump(out, open(os.path.join(HERE, 'logos_meta.json'), 'w'), indent=0)
    from collections import Counter
    print(len(out), 'logos', Counter(v['look'] for v in out.values()), 'wide', sum(1 for v in out.values() if v['asp'] >= 1.25))
