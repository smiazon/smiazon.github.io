#!/usr/bin/env python3
"""Fetch logo candidates for each in-scope business from its own website (homepage HTML: header logo img/svg, JSON-LD logo,
apple-touch-icon, icons, og:image). Respects robots.txt. Downloads go to DL/<slug>/ (untrusted data, never executed).
Usage: python3 -I data/logo_fetch.py <scope.json> <dl_dir> [slug ...]     (WAYBACK=1: the business's site as archived by the Wayback Machine)
<scope.json>: [{slug, name, w (website)}]. <dl_dir> is a scratch folder outside the project: the downloads are untrusted and are
never run. data/logo_norm.py sanitises them (SVG: no scripts, events or outside references; rasters re-encoded as PNG <= 256 px);
each business's logo was then picked by eye from contact sheets and copied to assets/logos (sources in assets/logos/SOURCES.json),
data/logo_wikidata.py fills in chains from Wikimedia Commons, data/logo_analyze.py reads their colours.
Google and Bing are never queried; robots.txt is obeyed; hosts that resolve to private addresses are refused."""
import json, os, re, sys, ssl, gzip, zlib, time, html, urllib.request, urllib.parse, urllib.robotparser
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor

UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36 MikoLogoFetch/1.0'
SKIP = re.compile(r'(facebook|instagram|linktr\.ee|tripadvisor|yelp|google\.|goo\.gl|ubereats|doordash|opentable|x\.com|twitter|tiktok|booking\.com|expedia)', re.I)
CTX = ssl.create_default_context()
MAXB = 4_000_000
ROBOTS = {}

def public(url):
    import socket, ipaddress
    h = urllib.parse.urlsplit(url).hostname or ''
    try: ips = {ai[4][0] for ai in socket.getaddrinfo(h, None)}
    except Exception: return True
    for ip in ips:
        a = ipaddress.ip_address(ip.split('%')[0])
        if a.is_private or a.is_loopback or a.is_link_local or a.is_reserved or a.is_unspecified: return False
    return True

_LAST = [0.0]
def get(url, accept='*/*', maxb=MAXB):
    if 'archive.org' in url:
        w = _LAST[0] + 3.5 - time.time()
        if w > 0: time.sleep(w)
        _LAST[0] = time.time()
    if not public(url): raise ValueError('host resolves to a private address')
    try: return get_py(url, accept, maxb)
    except urllib.error.HTTPError as e:
        if e.code not in (403, 409, 503, 301, 307, 308): raise
        return get_curl(url, accept, maxb)
    except (urllib.error.URLError, ssl.SSLError, TimeoutError, OSError, EOFError, ValueError) as e:
        if 'nodename' in str(e) or 'too big' in str(e): raise
        return get_curl(url, accept, maxb)

def get_curl(url, accept, maxb):
    import subprocess, tempfile
    with tempfile.TemporaryDirectory() as td:
        fo = os.path.join(td, 'body'); fh = os.path.join(td, 'hdr')
        r = subprocess.run(['curl', '-sSL', '--compressed', '--max-time', '25', '--max-filesize', str(maxb), '-A', UA, '-H', 'Accept: ' + accept,
                            '-H', 'Accept-Language: fr-CA,fr;q=0.9,en;q=0.8', '-D', fh, '-o', fo, '-w', '%{url_effective}\n%{content_type}\n%{http_code}', url],
                           capture_output=True, text=True, timeout=40)
        if r.returncode != 0: raise OSError('curl: ' + r.stderr.strip()[:100])
        eff, ct, code = (r.stdout.strip().split('\n') + ['', '', ''])[:3]
        if not code.startswith('2'): raise OSError('curl http ' + code)
        return eff, ct, open(fo, 'rb').read()

def get_py(url, accept='*/*', maxb=MAXB):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': accept, 'Accept-Language': 'fr-CA,fr;q=0.9,en;q=0.8', 'Accept-Encoding': 'gzip, deflate'})
    with urllib.request.urlopen(req, timeout=20, context=CTX) as r:
        data = r.read(maxb + 1)
        if len(data) > maxb: raise ValueError('too big')
        enc = r.headers.get('Content-Encoding', '')
        if enc == 'gzip': data = gzip.decompress(data)
        elif enc == 'deflate': data = zlib.decompress(data)
        return r.geturl(), r.headers.get('Content-Type', ''), data

def allowed(url):
    p = urllib.parse.urlsplit(url); base = p.scheme + '://' + p.netloc
    rp = ROBOTS.get(base)
    if rp is None:
        rp = urllib.robotparser.RobotFileParser()
        try:
            _, ct, data = get(base + '/robots.txt', 'text/plain', 500_000)
            rp.parse(data.decode('utf-8', 'replace').splitlines())
        except urllib.error.HTTPError as e:
            if e.code in (401, 403): rp.disallow_all = True
            else: rp.allow_all = True
        except Exception:
            rp.allow_all = True
        ROBOTS[base] = rp
    return rp.can_fetch('MikoLogoFetch', url) and rp.can_fetch('*', url)

class P(HTMLParser):
    def __init__(s, base):
        super().__init__(convert_charrefs=True); s.base = base; s.c = []; s.stack = []; s.svgdepth = 0; s.svgbuf = None; s.svglogo = False
        s.inheader = 0; s.jsonld = False; s.jbuf = ''; s.title = ''; s.intitle = False; s.nimg = 0
    def u(s, v):
        try: return urllib.parse.urljoin(s.base, html.unescape(v.strip()))
        except Exception: return None
    def logoish(s, a):
        t = ' '.join(str(a.get(k, '')) for k in ('class', 'id', 'alt', 'src', 'data-src', 'title', 'aria-label', 'href')).lower()
        return 'logo' in t or 'brand' in t
    def handle_starttag(s, tag, at):
        a = dict(at)
        if s.svgbuf is not None:
            s.svgbuf.append(s.get_starttag_text() or '');
            if tag == 'svg': s.svgdepth += 1
            return
        anc = any(x for x in s.stack[-6:])
        lg = s.logoish(a)
        if tag in ('header', 'nav'): s.inheader += 1
        if tag not in ('img', 'meta', 'link', 'br', 'source', 'input', 'hr'): s.stack.append(lg)
        if tag == 'title': s.intitle = True
        if tag == 'link':
            rel = (a.get('rel') or '').lower(); href = a.get('href')
            if href:
                if 'apple-touch-icon' in rel: s.c.append((60, 'touch', s.u(href), a.get('sizes')))
                elif 'mask-icon' in rel: s.c.append((52, 'mask', s.u(href), None))
                elif 'icon' in rel:
                    sz = a.get('sizes') or ''; m = re.match(r'(\d+)', sz); n = int(m.group(1)) if m else 0
                    svg = 'svg' in (a.get('type') or '') or href.lower().split('?')[0].endswith('.svg')
                    s.c.append((58 if svg else (45 if n >= 96 else 25), 'icon', s.u(href), sz))
        elif tag == 'meta':
            p = (a.get('property') or a.get('name') or '').lower()
            if p in ('og:image', 'og:image:url', 'twitter:image') and a.get('content'): s.c.append((15, 'og', s.u(a['content']), None))
            if p == 'msapplication-tileimage' and a.get('content'): s.c.append((40, 'tile', s.u(a['content']), None))
        elif tag in ('img', 'source'):
            s.nimg += 1
            src = a.get('src') or a.get('data-src') or a.get('data-lazy-src') or ''
            ss = a.get('srcset') or a.get('data-srcset') or ''
            if (not src or src.startswith('data:')) and ss: src = ss.split(',')[-1].strip().split(' ')[0]
            if src and not src.startswith('data:'):
                if lg or anc:
                    sc = 92 if src.lower().split('?')[0].endswith('.svg') else 86
                    if s.inheader: sc += 4
                    s.c.append((sc - min(s.nimg, 30) * 0.1, 'img', s.u(src), a.get('alt')))
                elif s.inheader and s.nimg <= 3:
                    s.c.append((50, 'himg', s.u(src), a.get('alt')))
            elif src.startswith('data:image/svg') and (lg or anc):
                s.c.append((80, 'datasvg', src, None))
        elif tag == 'svg':
            if lg or anc or (s.inheader and not any(k for k in ('icon',) if k in str(a.get('class', '')).lower())):
                s.svgbuf = [s.get_starttag_text() or '']; s.svgdepth = 1; s.svglogo = (lg or anc)
        elif tag == 'script' and 'ld+json' in (a.get('type') or ''): s.jsonld = True; s.jbuf = ''
    def handle_startendtag(s, tag, at):
        if s.svgbuf is not None: s.svgbuf.append(s.get_starttag_text() or ''); return
        s.handle_starttag(tag, at)
        if tag not in ('img', 'meta', 'link', 'br', 'source', 'input', 'hr') and s.stack: s.stack.pop()
    def handle_endtag(s, tag):
        if s.svgbuf is not None:
            s.svgbuf.append('</%s>' % tag)
            if tag == 'svg':
                s.svgdepth -= 1
                if s.svgdepth == 0:
                    body = ''.join(s.svgbuf); s.svgbuf = None
                    if len(body) > 300 and len(body) < 400_000:
                        s.c.append((90 if s.svglogo else 48, 'inlinesvg', body, None))
            return
        if tag in ('header', 'nav') and s.inheader: s.inheader -= 1
        if tag == 'title': s.intitle = False
        if tag == 'script' and s.jsonld:
            s.jsonld = False
            for m in re.finditer(r'"logo"\s*:\s*(?:\{[^}]*?"url"\s*:\s*)?"([^"]+)"', s.jbuf): s.c.append((84, 'jsonld', s.u(m.group(1).replace('\\/', '/')), None))
        if tag not in ('img', 'meta', 'link', 'br', 'source', 'input', 'hr') and s.stack: s.stack.pop()
    def handle_data(s, d):
        if s.svgbuf is not None: s.svgbuf.append(html.escape(d, quote=False)); return
        if s.jsonld: s.jbuf += d
        if s.intitle: s.title += d

EXT = {'image/svg+xml': 'svg', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico', 'image/avif': 'avif'}

def sniff(data, ct):
    h = data[:512].lstrip()
    if h.startswith(b'\x89PNG'): return 'png'
    if h[:3] == b'\xff\xd8\xff': return 'jpg'
    if h[:4] == b'RIFF' and data[8:12] == b'WEBP': return 'webp'
    if h[:4] in (b'GIF8',): return 'gif'
    if h[:4] == b'\x00\x00\x01\x00': return 'ico'
    if b'<svg' in data[:4000].lower(): return 'svg'
    if b'ftypavif' in data[:64]: return 'avif'
    return None

def one(s, dl):
    out = os.path.join(dl, s['slug'])
    if os.path.exists(os.path.join(out, 'meta.json')): return s['slug'], 'cached'
    os.makedirs(out, exist_ok=True)
    meta = {'name': s['name'], 'site': s['w'], 'cands': [], 'err': None}
    try:
        w = s['w'].strip()
        if not re.match(r'https?://', w): w = 'https://' + w
        if SKIP.search(urllib.parse.urlsplit(w).netloc): meta['err'] = 'social/aggregator site'; raise StopIteration
        wb = None
        if os.environ.get('WAYBACK'):
            q = urllib.parse.urlsplit(w); key = q.netloc + (q.path if q.path not in ('', '/') else '')
            _, _, av = get('https://archive.org/wayback/available?timestamp=2023&url=' + urllib.parse.quote(key), 'application/json')
            snap = json.loads(av).get('archived_snapshots', {}).get('closest')
            if not snap or not snap.get('available'): meta['err'] = 'no wayback snapshot'; raise StopIteration
            ts = snap['timestamp']; orig = re.sub(r'^https?://web\.archive\.org/web/\d+/', '', snap['url'])
            wb = lambda u: 'https://web.archive.org/web/%sim_/%s' % (ts, u)
            page = 'https://web.archive.org/web/%sid_/%s' % (ts, orig)
            if not allowed(page): meta['err'] = 'robots disallow archive'; raise StopIteration
            _, ct, data = get(page, 'text/html'); fu = orig; meta['wayback'] = page
        else:
            if not allowed(w): meta['err'] = 'robots disallow page'; raise StopIteration
            try: fu, ct, data = get(w, 'text/html')
            except Exception as e:
                p = urllib.parse.urlsplit(w); root = p.scheme + '://' + p.netloc + '/'
                if root != w: fu, ct, data = get(root, 'text/html')
                else: raise
        meta['final'] = fu
        txt = data.decode('utf-8', 'replace')
        p = P(fu)
        try: p.feed(txt); p.close()
        except Exception: pass
        meta['title'] = p.title.strip()[:200]
        c = list(p.c)
        pu = urllib.parse.urlsplit(fu)
        c.append((10, 'favicon', pu.scheme + '://' + pu.netloc + '/favicon.ico', None))
        c.sort(key=lambda x: -x[0])
        seen = set(); n = 0
        for sc, kind, url, extra in c:
            if n >= (3 if os.environ.get('WAYBACK') else 5): break
            if not url or url in seen: continue
            seen.add(url)
            try:
                if kind == 'inlinesvg':
                    data2 = url.encode('utf-8'); ext = 'svg'; src = fu + '#inline-svg'
                elif kind == 'datasvg':
                    import base64
                    hdr, _, body = url.partition(',')
                    data2 = base64.b64decode(body) if ';base64' in hdr else urllib.parse.unquote(body).encode(); ext = 'svg'; src = fu + '#data-svg'
                else:
                    if not url.startswith('http'): continue
                    if wb: url = wb(url)
                    if not allowed(url): meta['cands'].append({'url': url, 'kind': kind, 'skip': 'robots'}); continue
                    _, ct2, data2 = get(url, 'image/avif,image/webp,image/png,image/svg+xml,image/*;q=0.8')
                    ext = sniff(data2, ct2) or EXT.get(ct2.split(';')[0].strip())
                    src = url
                    if not ext: continue
                fn = 'c%d.%s' % (n, ext)
                open(os.path.join(out, fn), 'wb').write(data2)
                meta['cands'].append({'file': fn, 'url': src, 'kind': kind, 'score': sc, 'alt': extra if isinstance(extra, str) else None, 'bytes': len(data2)})
                n += 1
            except Exception as e:
                meta['cands'].append({'url': url[:300], 'kind': kind, 'err': str(e)[:120]})
    except StopIteration: pass
    except Exception as e: meta['err'] = (type(e).__name__ + ': ' + str(e))[:200]
    json.dump(meta, open(os.path.join(out, 'meta.json'), 'w'), ensure_ascii=False, indent=1)
    return s['slug'], meta['err'] or len([x for x in meta['cands'] if 'file' in x])

if __name__ == '__main__':
    S = json.load(open(sys.argv[1])); dl = sys.argv[2]; only = set(sys.argv[3:])
    todo = [s for s in S if s.get('w') and (not only or s['slug'] in only)]
    with ThreadPoolExecutor(int(os.environ.get("WORKERS", "16"))) as ex:
        for slug, r in ex.map(lambda s: one(s, dl), todo): print(slug, r, flush=True)
