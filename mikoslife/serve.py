#!/usr/bin/env python3
"""Run Miko's Life locally:  python3 serve.py   →  open http://localhost:8765
Serves this folder to your own computer only (127.0.0.1) and tells the browser never to cache,
so every reload picks up the latest files. The .env file (API token) is never served.
To try it on a phone on the same Wi-Fi:  python3 serve.py 8765 --lan  (opt-in: anyone on that network can then open it,
personal media included; it prints the address to type on the phone. Stop it with Ctrl+C when done.)"""
import http.server, functools, os, sys, json

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
PORT = int(ARGS[0]) if ARGS else 8765
LAN = '--lan' in sys.argv
ROOT = os.path.dirname(os.path.abspath(__file__))

def media_listing():
    """data/media.json as served here: every file under audio/, assets/ and data/book/ on disk (the committed file lists only what is in git)"""
    files = []
    for d in ('audio', 'assets', 'data/book'):
        for base, dirs, names in os.walk(os.path.join(ROOT, d)):
            dirs[:] = [x for x in dirs if not x.startswith('.')]
            files += [os.path.relpath(os.path.join(base, n), ROOT).replace(os.sep, '/') for n in names if not n.startswith('.')]
    return json.dumps({'files': sorted(files), 'local': True}, ensure_ascii=False).encode('utf-8')

class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.webm': 'video/webm'}  # (the stdlib calls .m4a audio/mp4a-latm, which browsers won't play)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Document-Policy', 'js-profiling')  # (the browser's own sampling profiler, for the load and frame measurements; does nothing unless a page asks)
        super().end_headers()
    def send_head(self):
        name = os.path.basename(self.path.split('?')[0])
        if name.startswith('.env') or name.endswith('.rtf') or '/data/raw/' in self.path or '/.venv/' in self.path:
            self.send_error(404); return None
        return super().send_head()
    def log_message(self, *a): pass
    # byte ranges, so audio can start mid-file (the radio joins its loop "live")
    def do_GET(self):
        rng = self.headers.get('Range')
        path = self.translate_path(self.path.split('?')[0])
        name = os.path.basename(path)
        if name.startswith('.env') or name.endswith('.rtf') or '/data/raw/' in self.path or '/.venv/' in self.path:
            self.send_error(404); return
        if self.path.split('?')[0] == '/data/media.json':
            body = media_listing(); self.send_response(200); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body); return
        if not rng or not os.path.isfile(path):
            return super().do_GET()
        size = os.path.getsize(path)
        try:
            a, b = rng.replace('bytes=', '').split('-')
            start = int(a) if a else max(0, size - int(b)); end = int(b) if (a and b) else size - 1
        except ValueError:
            return super().do_GET()
        end = min(end, size - 1)
        if start > end: self.send_error(416); return
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path)); self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Range', f'bytes {start}-{end}/{size}'); self.send_header('Content-Length', str(end - start + 1))
        self.end_headers()
        with open(path, 'rb') as f:
            f.seek(start); left = end - start + 1
            while left > 0:
                chunk = f.read(min(65536, left))
                if not chunk: break
                try: self.wfile.write(chunk)
                except (BrokenPipeError, ConnectionResetError): break
                left -= len(chunk)

    # one narrow write route: the recorded intro film (?record mode) is saved as assets/intro.webm — nothing else can be written
    def do_POST(self):
        route = self.path.split('?')[0]
        # frame-by-frame intro filming (?record): numbered JPEG frames, then stitch them into assets/intro.mp4 at 60 fps
        if route == '/__intro_frame':
            import urllib.parse
            q = urllib.parse.parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '')
            i = int((q.get('i') or ['0'])[0]); n = int(self.headers.get('Content-Length') or 0)
            if n <= 0 or n > 8 * 1024 * 1024 or not (0 <= i < 100000): self.send_error(413); return
            d = os.path.join(ROOT, 'data', 'raw', 'introframes'); os.makedirs(d, exist_ok=True)
            with open(os.path.join(d, f'{i:05d}.jpg'), 'wb') as f: f.write(self.rfile.read(n))
            self.send_response(200); self.send_header('Content-Length', '2'); self.end_headers(); self.wfile.write(b'ok'); return
        # dev screenshots (js/devshot.js): a picture named by its place and time into screenshots/, and a line about it in screenshots/list.md
        if route == '/__shot':
            import urllib.parse, re
            q = urllib.parse.parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '')
            name = (q.get('name') or [''])[0]; line = re.sub(r'[\r\n\x00-\x1f]', ' ', (q.get('line') or [''])[0])[:600]
            if not re.fullmatch(r'[a-z0-9_-]{1,120}', name): self.send_error(400); return
            n = int(self.headers.get('Content-Length') or 0)
            if n <= 0 or n > 16 * 1024 * 1024: self.send_error(413); return
            d = os.path.join(ROOT, 'screenshots'); os.makedirs(d, exist_ok=True)
            with open(os.path.join(d, name + '.jpg'), 'wb') as f: f.write(self.rfile.read(n))
            with open(os.path.join(d, 'list.md'), 'a', encoding='utf-8') as f: f.write(f'- {name}.jpg: {line}\n')
            body = os.path.join(d, name + '.jpg').encode()
            self.send_response(200); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body); return
        if route == '/__intro_done':
            import subprocess
            py = os.path.join(ROOT, 'data', '.venv', 'bin', 'python')
            r = subprocess.run([py, os.path.join(ROOT, 'data', 'assemble_intro.py'), '60'], capture_output=True, text=True)
            body = (r.stdout + r.stderr).encode()[-2000:]
            self.send_response(200 if r.returncode == 0 else 500); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body); return
        # sound board: copy chosen library sounds (audio/library/, CC0) into audio/oneshots/<name>_N.ext, or clear them
        if route in ('/__sfx_use', '/__sfx_clear'):
            import json, re, shutil, glob
            n = int(self.headers.get('Content-Length') or 0)
            try: q = json.loads(self.rfile.read(min(n, 65536)) or b'{}')
            except ValueError: self.send_error(400); return
            name = str(q.get('name', ''))
            if not re.fullmatch(r'[a-z0-9]{1,24}', name): self.send_error(400); return
            lib = os.path.realpath(os.path.join(ROOT, 'audio', 'library')); dst = os.path.join(ROOT, 'audio', 'oneshots'); os.makedirs(dst, exist_ok=True)
            srcs = []
            for f in (q.get('files') or [])[:12] if route == '/__sfx_use' else []:
                sp = os.path.realpath(os.path.join(lib, str(f)))
                if not sp.startswith(lib + os.sep) or not os.path.isfile(sp) or not re.search(r'\.(ogg|mp3|wav|m4a)$', sp, re.I): self.send_error(400); return
                srcs.append(sp)
            for old in glob.glob(os.path.join(dst, name + '.*')) + glob.glob(os.path.join(dst, name + '_*.*')): os.remove(old)
            for i, sp in enumerate(srcs): shutil.copyfile(sp, os.path.join(dst, f'{name}_{i + 1}{os.path.splitext(sp)[1].lower()}'))
            self.send_response(200); self.send_header('Content-Length', '2'); self.end_headers(); self.wfile.write(b'ok'); return
        # facade review pipeline: the game exports its facade list to data/review/<name>.json (fixed names only)
        if route == '/__save_review':
            import urllib.parse, re
            q = urllib.parse.parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '')
            name = (q.get('name') or [''])[0]
            if not re.fullmatch(r'[a-z0-9_]{1,32}', name): self.send_error(400); return
            n = int(self.headers.get('Content-Length') or 0)
            if n <= 0 or n > 40 * 1024 * 1024: self.send_error(413); return
            d = os.path.join(ROOT, 'data', 'review'); os.makedirs(d, exist_ok=True)
            with open(os.path.join(d, name + '.json'), 'wb') as f: f.write(self.rfile.read(n))
            self.send_response(200); self.send_header('Content-Length', '2'); self.end_headers(); self.wfile.write(b'ok'); return
        if route != '/__save_intro': self.send_error(404); return
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 0 or n > 80 * 1024 * 1024: self.send_error(413); return
        data = self.rfile.read(n)
        os.makedirs(os.path.join(ROOT, 'assets'), exist_ok=True)
        with open(os.path.join(ROOT, 'assets', 'intro.webm'), 'wb') as f: f.write(data)
        self.send_response(200); self.send_header('Content-Length', '2'); self.end_headers(); self.wfile.write(b'ok')

if __name__ == '__main__':
    srv = http.server.ThreadingHTTPServer(('0.0.0.0' if LAN else '127.0.0.1', PORT), functools.partial(Handler, directory=ROOT))
    print(f"Miko's Life → http://localhost:{PORT}  (Ctrl+C to stop)")
    if LAN:
        import socket
        try:
            sk = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); sk.connect(('10.255.255.255', 1)); ip = sk.getsockname()[0]; sk.close()
        except OSError: ip = '<this Mac\'s Wi-Fi address>'
        print(f"  on a phone on the same Wi-Fi: http://{ip}:{PORT}   (LAN mode: visible to this network)")
    srv.serve_forever()
