#!/usr/bin/env python3
"""Mapillary → game data (Old Port).

Reads MAPILLARY_TOKEN from ../.env (never printed), tiles the map bounds and fetches:
  * map_features  : objects detected in street-level photos (lamps, benches, hydrants, bins,
                    crosswalk markings, bike racks, bollards, planters, signs…) with positions
  * traffic signs : same endpoint, object_type traffic_sign
  * images        : photo positions/headings (coverage) + a sample of thumbnails for reference
Output: mly/features.json, mly/images.json, mly/thumbs/*.jpg
Imagery © Mapillary contributors, CC BY-SA 4.0.
"""
import json, math, os, sys, time, urllib.request, urllib.parse, pathlib

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / 'mly'; (OUT / 'thumbs').mkdir(parents=True, exist_ok=True)

def token():
    for line in (HERE.parent / '.env').read_text().splitlines():
        if line.startswith('MAPILLARY_TOKEN='): return line.split('=', 1)[1].strip()
    sys.exit('MAPILLARY_TOKEN missing in .env')
TOK = token()

LAT0, LON0 = 45.5046, -73.5566
KX, KZ = math.cos(math.radians(LAT0)) * 111320, 111132
def xz(lon, lat): return round((lon - LON0) * KX, 1), round((LAT0 - lat) * KZ, 1)

BBOX = (-73.5640, 45.4880, -73.5340, 45.5150)   # minLon, minLat, maxLon, maxLat (game bounds)

def get(url, params, tries=4):
    q = urllib.parse.urlencode(params)
    req = urllib.request.Request(f'{url}?{q}', headers={'Authorization': f'OAuth {TOK}', 'User-Agent': 'miko-game/1.0'})
    for k in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            msg = e.read()[:200].decode('utf8', 'replace').replace(TOK, '***')
            if e.code in (429, 500, 502, 503, 504): time.sleep(2 + 3 * k); continue
            raise SystemExit(f'HTTP {e.code}: {msg}')
        except Exception as e:
            time.sleep(2 + 3 * k)
    raise SystemExit('network failure')

def tiles(step):
    x0, y0, x1, y1 = BBOX
    lon = x0
    while lon < x1:
        lat = y0
        while lat < y1:
            yield (lon, lat, min(lon + step, x1), min(lat + step, y1))
            lat += step
        lon += step

def fetch_all(endpoint, fields, step, limit=2000, extra=None):
    out, seen = [], set()
    stack = list(tiles(step))
    while stack:
        b = stack.pop()
        p = {'fields': fields, 'bbox': ','.join(f'{v:.6f}' for v in b), 'limit': limit}
        if extra: p.update(extra)
        d = get(f'https://graph.mapillary.com/{endpoint}', p).get('data', [])
        if len(d) >= limit and (b[2] - b[0]) > 0.0006:       # saturated → split the tile
            mx, my = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
            stack += [(b[0], b[1], mx, my), (mx, b[1], b[2], my), (b[0], my, mx, b[3]), (mx, my, b[2], b[3])]
            continue
        for f in d:
            if f['id'] in seen: continue
            seen.add(f['id']); out.append(f)
        print(f'  {endpoint}: {len(out)}', end='\r', flush=True)
    print()
    return out

def main():
    print('map features (points)…')
    feats = fetch_all('map_features', 'id,object_value,object_type,geometry,last_seen_at', 0.004)
    feat_out = []
    for f in feats:
        lon, lat = f['geometry']['coordinates']
        x, z = xz(lon, lat)
        feat_out.append([x, z, f['object_value'], f.get('object_type', ''), (f.get('last_seen_at') or '')[:10]])
    (OUT / 'features.json').write_text(json.dumps(feat_out))
    from collections import Counter
    c = Counter(f[2] for f in feat_out)
    print(f'{len(feat_out)} features'); [print(f'   {n:5d} {k}') for k, n in c.most_common(45)]

    print('images (coverage)…')
    imgs = fetch_all('images', 'id,geometry,compass_angle,captured_at,is_pano,sequence', 0.003)
    img_out = []
    for im in imgs:
        lon, lat = im['geometry']['coordinates']; x, z = xz(lon, lat)
        img_out.append([im['id'], x, z, round(im.get('compass_angle') or 0), im.get('captured_at', 0), 1 if im.get('is_pano') else 0])
    (OUT / 'images.json').write_text(json.dumps(img_out))
    print(f'{len(img_out)} images')

def thumbs(points, per=2, size='thumb_1024_url'):
    """Download reference photos near given [(name,x,z)] points (most recent, non-pano first)."""
    imgs = json.loads((OUT / 'images.json').read_text())
    got = []
    for name, x, z in points:
        near = sorted((im for im in imgs if math.hypot(im[1] - x, im[2] - z) < 25), key=lambda im: (im[5], -im[4]))[:per]
        for im in near:
            fn = OUT / 'thumbs' / f'{name}_{im[0]}.jpg'
            if not fn.exists():
                d = get(f'https://graph.mapillary.com/{im[0]}', {'fields': size})
                with urllib.request.urlopen(d[size], timeout=60) as r: fn.write_bytes(r.read())
            got.append((name, fn.name, im[3], time.strftime('%Y-%m', time.gmtime(im[4] / 1000))))
    return got

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'thumbs':
        pts = json.loads(sys.argv[2])
        for g in thumbs(pts, int(sys.argv[3]) if len(sys.argv) > 3 else 2): print(*g)
    else:
        main()
