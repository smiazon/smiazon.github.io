#!/usr/bin/env python3
"""Write data/media.json: every file under audio/ and assets/ that is in git, so a copy of the game on a static web host
(GitHub Pages) knows which optional media it has and never asks for the owner's personal files (they stay out of git).
Run it after adding or removing media:   python3 data/media_manifest.py
serve.py answers data/media.json itself with what is on disk (local=True), so locally the owner's own files are still found."""
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIRS = ('audio/', 'assets/', 'data/book/')  # (data/book/: the flat's book text, git-ignored, so never listed here: never asked for on a web host)

def tracked():
    out = subprocess.run(['git', '-C', ROOT, 'ls-files', '-z', '--', *DIRS], capture_output=True, check=True).stdout
    return sorted(f for f in out.decode('utf-8').split('\0') if f and os.path.isfile(os.path.join(ROOT, f)))

def on_disk():
    files = []
    for d in DIRS:
        for base, dirs, names in os.walk(os.path.join(ROOT, d)):
            dirs[:] = [x for x in dirs if not x.startswith('.')]
            for n in names:
                if n.startswith('.'): continue
                files.append(os.path.relpath(os.path.join(base, n), ROOT).replace(os.sep, '/'))
    return sorted(files)

if __name__ == '__main__':
    files = tracked()
    with open(os.path.join(ROOT, 'data', 'media.json'), 'w', encoding='utf-8') as f:
        json.dump({'files': files}, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print(f'data/media.json: {len(files)} files', file=sys.stderr)
