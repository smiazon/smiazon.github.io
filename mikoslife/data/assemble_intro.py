#!/usr/bin/env python3
"""Stitch the intro frames rendered by the game (?record) into assets/intro.mp4 at a steady 60 fps.
Frames arrive in data/raw/introframes/00000.jpg … ; run with the data venv (OpenCV)."""
import cv2, glob, os, sys, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'data', 'raw', 'introframes')
fps = float(sys.argv[1]) if len(sys.argv) > 1 else 60.0
files = sorted(glob.glob(os.path.join(SRC, '*.jpg')))
if not files: print('no frames'); sys.exit(1)
h, w = cv2.imread(files[0]).shape[:2]
out = os.path.join(ROOT, 'assets', 'intro.mp4')
vw = cv2.VideoWriter(out, cv2.VideoWriter_fourcc(*'avc1'), fps, (w, h))
for f in files:
    im = cv2.imread(f)
    if im is not None: vw.write(im)
vw.release()
shutil.rmtree(SRC, ignore_errors=True)
# re-encode with macOS's built-in encoder at a sane bitrate (the raw OpenCV file is huge)
import subprocess
tmp = out.replace('.mp4', '.tmp.mp4')
r = subprocess.run(['/usr/bin/avconvert', '--source', out, '--preset', 'Preset1280x720', '--output', tmp, '--replace'], capture_output=True, text=True)
if r.returncode == 0 and os.path.exists(tmp) and os.path.getsize(tmp) > 100000: os.replace(tmp, out)
else: print('avconvert failed', r.stderr[-400:])
print('wrote', out, len(files), 'frames', f'{w}x{h}', os.path.getsize(out) // 1024, 'KB')
