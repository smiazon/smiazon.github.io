#!/usr/bin/env python3
"""Photo | render side by side for the sweep's segments: data/raw/sweep/pairs/<seg>_<round>.jpg, and contact sheets of 3 pairs
(sheet_<round>_NN.jpg) for review. Usage: python -I data/sweep_pairs.py r1"""
import json, os, sys
from PIL import Image, ImageDraw
SW = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw', 'sweep'); rnd = sys.argv[1] if len(sys.argv) > 1 else 'r1'
V = json.load(open(os.path.join(SW, 'views.json'))); out = []
for v in V:
    r = os.path.join(SW, 'renders', f"{v['seg']}_{rnd}.jpg"); p = os.path.join(SW, 'photos', v['seg'] + '.jpg')
    if not os.path.exists(r): continue
    im = Image.new('RGB', (1280, 500), (20, 20, 20)); im.paste(Image.open(p).resize((640, 480)), (0, 20)); im.paste(Image.open(r).convert('RGB').resize((640, 480)), (640, 20))
    ImageDraw.Draw(im).text((6, 4), f"{v['seg']}  {v['name']}  photo {v['img']} | game render ({rnd})", fill=(255, 255, 0))
    q = os.path.join(SW, 'pairs', f"{v['seg']}_{rnd}.jpg"); im.save(q, quality=82); out.append(q)
for i in range(0, len(out), 3):
    ims = [Image.open(q).resize((960, 375)) for q in out[i:i + 3]]; S = Image.new('RGB', (960, 375 * len(ims)))
    for k, m in enumerate(ims): S.paste(m, (0, 375 * k))
    S.save(os.path.join(SW, 'pairs', f'sheet_{rnd}_{i // 3:02d}.jpg'), quality=80)
print(len(out), 'pairs')
