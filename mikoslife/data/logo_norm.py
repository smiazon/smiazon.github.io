#!/usr/bin/env python3
"""Normalise downloaded logo candidates (untrusted): sanitise SVGs (no scripts, no external refs, no event handlers,
explicit size), rasters to RGBA PNG <= 256 px with a solid background keyed out. Also renders a preview PNG of each.
Usage: venv/bin/python -I logo_norm.py <dl_dir> <norm_dir> [slug ...]"""
import os, re, sys, json, io
import xml.etree.ElementTree as ET
from PIL import Image
import resvg_py

Image.MAX_IMAGE_PIXELS = 40_000_000
SVGNS = 'http://www.w3.org/2000/svg'; XL = 'http://www.w3.org/1999/xlink'
ET.register_namespace('', SVGNS); ET.register_namespace('xlink', XL)
BAD = {'script', 'foreignObject', 'iframe', 'object', 'embed', 'audio', 'video', 'animate', 'animateTransform', 'animateMotion', 'set', 'handler', 'listener', 'metadata', 'title', 'desc'}

def local(t): return t.split('}', 1)[-1] if isinstance(t, str) else ''

def num(v):
    m = re.match(r'\s*([\d.]+)', v or ''); return float(m.group(1)) if m else None

def clean_css(s):
    s = re.sub(r'@import[^;]*;?', '', s, flags=re.I)
    s = re.sub(r'url\(\s*([\'"]?)(?!#)[^)]*\)', 'none', s, flags=re.I)
    s = re.sub(r'expression\s*\(', '(', s, flags=re.I)
    return s

def sanitize_svg(data):
    txt = data.decode('utf-8', 'replace')
    ents = dict(re.findall(r'<!ENTITY\s+([\w.-]+)\s+"([^"&<%]*)"\s*>', txt)) if '<!ENTITY' in txt else {}
    txt = re.sub(r'<!DOCTYPE[^\[>]*\[.*?\]\s*>', '', txt, flags=re.S | re.I)
    txt = re.sub(r'<!DOCTYPE[^>]*>', '', txt, flags=re.I)
    for k, v in ents.items(): txt = txt.replace('&' + k + ';', v.replace('"', ''))
    txt = re.sub(r'<\?xml[^>]*\?>', '', txt)
    txt = re.sub(r'<!--.*?-->', '', txt, flags=re.S)
    m = re.search(r'<svg\b[^>]*>', txt)
    if not m: raise ValueError('no svg tag')
    tag = m.group(0)
    if not re.search(r'\sxmlns\s*=', tag): tag = tag.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"', 1)
    if 'xlink:' in txt and 'xmlns:xlink' not in tag: tag = tag.replace('<svg', '<svg xmlns:xlink="http://www.w3.org/1999/xlink"', 1)
    txt = txt[m.start():m.start()] + tag + txt[m.end():]
    txt = txt[txt.find('<svg'):]
    root = ET.fromstring(txt)
    if local(root.tag) != 'svg': raise ValueError('not svg')
    def walk(el):
        for ch in list(el):
            if local(ch.tag) in BAD or not isinstance(ch.tag, str): el.remove(ch); continue
            walk(ch)
        for k in list(el.attrib):
            lk = local(k).lower(); v = el.attrib[k]
            if lk.startswith('on'): del el.attrib[k]; continue
            if lk == 'href':
                if not (v.startswith('#') or re.match(r'data:image/(png|jpeg|jpg|webp|gif);base64,', v)): del el.attrib[k]; continue
            if lk == 'style': el.attrib[k] = clean_css(v)
            elif 'url(' in v and not re.search(r'url\(\s*[\'"]?#', v): del el.attrib[k]
        if local(el.tag) == 'style' and el.text: el.text = clean_css(el.text)
    walk(root)
    vb = root.get('viewBox')
    w, h = num(root.get('width')), num(root.get('height'))
    if '%' in (root.get('width') or '') : w = None
    if '%' in (root.get('height') or ''): h = None
    if not vb and w and h: root.set('viewBox', '0 0 %g %g' % (w, h)); vb = root.get('viewBox')
    if vb:
        p = [float(x) for x in re.split(r'[\s,]+', vb.strip()) if x]
        if len(p) == 4 and p[2] > 0 and p[3] > 0:
            k = 256 / max(p[2], p[3])
            root.set('width', '%g' % round(p[2] * k, 2)); root.set('height', '%g' % round(p[3] * k, 2))
    else: raise ValueError('no size')
    for a in ('x', 'y', 'class', 'style', 'aria-hidden', 'focusable', 'role'):
        if a in root.attrib and a in ('x', 'y'): del root.attrib[a]
    return ET.tostring(root, encoding='unicode').encode('utf-8')

def key_bg(im):
    """make a solid border colour transparent (flood from the edges), if the border is one colour"""
    im = im.convert('RGBA'); W, H = im.size; px = im.load()
    border = [px[x, 0] for x in range(W)] + [px[x, H - 1] for x in range(W)] + [px[0, y] for y in range(H)] + [px[W - 1, y] for y in range(H)]
    op = [b for b in border if b[3] > 200]
    if len(op) < len(border) * 0.6: return im
    from collections import Counter
    c0 = Counter((b[0] // 16, b[1] // 16, b[2] // 16) for b in op).most_common(1)[0]
    if c0[1] < len(op) * 0.55: return im
    ref = [b for b in op if (b[0] // 16, b[1] // 16, b[2] // 16) == c0[0]][0]
    tol = 60
    def near(p): return p[3] > 0 and abs(p[0] - ref[0]) + abs(p[1] - ref[1]) + abs(p[2] - ref[2]) < tol
    seen = bytearray(W * H); st = []
    for x in range(W): st += [(x, 0), (x, H - 1)]
    for y in range(H): st += [(0, y), (W - 1, y)]
    while st:
        x, y = st.pop()
        i = y * W + x
        if seen[i]: continue
        seen[i] = 1
        p = px[x, y]
        if not near(p): continue
        d = abs(p[0] - ref[0]) + abs(p[1] - ref[1]) + abs(p[2] - ref[2])
        px[x, y] = (p[0], p[1], p[2], 0 if d < tol * 0.5 else int(p[3] * (d - tol * 0.5) / (tol * 0.5)))
        if x > 0: st.append((x - 1, y))
        if x < W - 1: st.append((x + 1, y))
        if y > 0: st.append((x, y - 1))
        if y < H - 1: st.append((x, y + 1))
    return im

def trim(im):
    bb = im.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox()
    return im.crop(bb) if bb else None

def raster(data):
    im = Image.open(io.BytesIO(data))
    if im.format == 'ICO':
        sizes = sorted(im.info.get('sizes', [im.size]), key=lambda s: -s[0]); im.size = sizes[0] if sizes else im.size
    try: im.seek(0)
    except Exception: pass
    im = im.convert('RGBA')
    if max(im.size) > 1600: im.thumbnail((1600, 1600))
    im = key_bg(im); im = trim(im)
    if im is None: raise ValueError('empty')
    im.thumbnail((256, 256), Image.LANCZOS)
    return im

def render_svg(data, size=256):
    png = resvg_py.svg_to_bytes(svg_string=data.decode('utf-8'), width=size)
    im = Image.open(io.BytesIO(bytes(png))).convert('RGBA')
    return im

def main(dl, nd, only):
    os.makedirs(nd, exist_ok=True); res = {}
    for slug in sorted(os.listdir(dl)):
        if only and slug not in only: continue
        mp = os.path.join(dl, slug, 'meta.json')
        if not os.path.exists(mp): continue
        meta = json.load(open(mp)); od = os.path.join(nd, slug); os.makedirs(od, exist_ok=True); out = []
        for c in meta['cands']:
            if 'file' not in c: continue
            fp = os.path.join(dl, slug, c['file']); data = open(fp, 'rb').read(); base = os.path.splitext(c['file'])[0]
            try:
                if c['file'].endswith('.svg'):
                    sv = sanitize_svg(data)
                    im = render_svg(sv)
                    if trim(im) is None: raise ValueError('svg renders empty')
                    open(os.path.join(od, base + '.svg'), 'wb').write(sv)
                    im2 = trim(im); im2.save(os.path.join(od, base + '_p.png'))
                    out.append({'c': base, 'fmt': 'svg', 'w': im2.size[0], 'h': im2.size[1], 'bytes': len(sv), 'url': c['url'], 'kind': c['kind']})
                else:
                    im = raster(data); im.save(os.path.join(od, base + '.png'), optimize=True)
                    out.append({'c': base, 'fmt': 'png', 'w': im.size[0], 'h': im.size[1], 'bytes': os.path.getsize(os.path.join(od, base + '.png')), 'url': c['url'], 'kind': c['kind']})
            except Exception as e:
                out.append({'c': base, 'err': str(e)[:100], 'url': c['url'], 'kind': c['kind']})
        res[slug] = {'name': meta['name'], 'site': meta.get('final') or meta.get('site'), 'title': meta.get('title'), 'err': meta.get('err'), 'cands': out}
    old = {}
    rp = os.path.join(nd, 'index.json')
    if os.path.exists(rp): old = json.load(open(rp))
    old.update(res); json.dump(old, open(rp, 'w'), ensure_ascii=False, indent=1)
    print('normalised', len(res))

if __name__ == '__main__': main(sys.argv[1], sys.argv[2], set(sys.argv[3:]))
