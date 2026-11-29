#!/usr/bin/env python3
"""Phase 4 of the Old Port sweep: the photo side of the photo-versus-render loop.
For each street segment (data/raw/sweep/segments.json, made in the game: named streets of Old Montréal and the Old Port cut
into 60-100 m pieces, plus the piers) pick the Mapillary panorama (data/raw/facades/*.jpg + its pose .json, CC BY-SA 4.0)
standing on it, cut a 640x480, 75-degree perspective view looking along the segment, and write the camera pose the game
renders from (data/raw/sweep/views.json). Needs numpy + Pillow (run with the scratch venv's python, -I).
Usage: python -I data/sweep_views.py
"""
import json, math, os, sys
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.abspath(__file__)); SW = os.path.join(ROOT, 'raw', 'sweep'); FAC = os.path.join(ROOT, 'raw', 'facades')
LAT0, LON0 = 45.5046, -73.5566; KX = math.cos(math.radians(LAT0)) * 111320.0; KZ = 111132.0
W, H, FOV = 640, 480, 75.0
segs = json.load(open(os.path.join(SW, 'segments.json')))
cams = []
for f in os.listdir(FAC):
    if not f.endswith('.json'): continue
    m = json.load(open(os.path.join(FAC, f)))
    if not os.path.exists(os.path.join(FAC, m['id'] + '.jpg')): continue
    pano = m.get('camera_type') in ('spherical', 'equirectangular')
    lon, lat = (m.get('computed_geometry') or m['geometry'])['coordinates']
    cams.append({'id': m['id'], 'x': (lon - LON0) * KX, 'z': (LAT0 - lat) * KZ, 'ca': m.get('computed_compass_angle', m.get('compass_angle', 0)), 'rot': m.get('computed_rotation'), 'pano': pano, 'f': ((m.get('camera_parameters') or [0.8])[0] or 0.8)})
print('panoramas', len(cams))

def rodrigues(r):
    r = np.asarray(r, float); th = np.linalg.norm(r)
    if th < 1e-12: return np.eye(3)
    k = r / th; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + math.sin(th) * K + (1 - math.cos(th)) * K @ K

def persp_rot(img, rot, hdg):
    """perspective crop using the image's computed rotation (OpenSfM: world east-north-up -> camera x right, y down, z forward)"""
    A = np.asarray(img); ph, pw = A.shape[:2]; Rm = rodrigues(rot)
    f = (W / 2) / math.tan(math.radians(FOV) / 2)
    xs, ys = np.meshgrid(np.arange(W) - W / 2 + 0.5, np.arange(H) - H / 2 + 0.5)
    b = math.radians(hdg); fw = np.array([math.sin(b), math.cos(b), 0.0]); rt = np.array([math.cos(b), -math.sin(b), 0.0]); up = np.array([0, 0, 1.0])
    d = xs[..., None] * rt + (-ys)[..., None] * up + f * fw; d /= np.linalg.norm(d, axis=-1, keepdims=True)
    c = d @ Rm.T
    lon = np.arctan2(c[..., 0], c[..., 2]); lat = -np.arctan2(c[..., 1], np.hypot(c[..., 0], c[..., 2]))
    u = ((lon / (2 * math.pi) + 0.5) % 1.0) * pw; v = (0.5 - lat / math.pi) * ph
    return Image.fromarray(A[np.clip(v.astype(int), 0, ph - 1), np.clip(u.astype(int), 0, pw - 1)])

def persp(img, yaw_off, pitch=0.0):
    """perspective crop of an equirectangular image; yaw_off: degrees right of the pano's centre column"""
    A = np.asarray(img); ph, pw = A.shape[:2]
    f = (W / 2) / math.tan(math.radians(FOV) / 2)
    xs, ys = np.meshgrid(np.arange(W) - W / 2 + 0.5, np.arange(H) - H / 2 + 0.5)
    d = np.stack([xs, -ys, np.full_like(xs, f)], -1); d /= np.linalg.norm(d, axis=-1, keepdims=True)
    cp, sp = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))
    y2 = d[..., 1] * cp + d[..., 2] * sp; z2 = -d[..., 1] * sp + d[..., 2] * cp; x2 = d[..., 0]
    lon = np.arctan2(x2, z2) + math.radians(yaw_off); lat = np.arcsin(np.clip(y2, -1, 1))
    u = ((lon / (2 * math.pi) + 0.5) % 1.0) * pw; v = (0.5 - lat / math.pi) * ph
    return Image.fromarray(A[np.clip(v.astype(int), 0, ph - 1), np.clip(u.astype(int), 0, pw - 1)])

views = []
for s in segs:
    x0, z0, x1, z1 = s['a'] + s['b']; L = math.hypot(x1 - x0, z1 - z0) or 1; tx, tz = (x1 - x0) / L, (z1 - z0) / L
    best = None
    for c in cams:
        px, pz = c['x'] - x0, c['z'] - z0; u = px * tx + pz * tz; d = abs(-px * tz + pz * tx)
        if u < -5 or u > L * 0.6 or d > s.get('r', 9): continue
        sc = d + abs(u - L * 0.2) * 0.3
        if not c['pano']:  # a flat photo only counts when it looks along the segment
            bear = math.degrees(math.atan2(tx, -tz)) % 360; dif = abs((c['ca'] - bear + 540) % 360 - 180)
            if dif > 30: continue
            sc += 6 + dif * 0.1
        if best is None or sc < best[0]: best = (sc, c, u)
    if not best: continue
    c = best[1]; hdg = math.degrees(math.atan2(tx, -tz)) % 360  # compass bearing of the segment (x east, z south)
    img = Image.open(os.path.join(FAC, c['id'] + '.jpg')).convert('RGB'); fov = FOV
    if c['pano']: out = persp_rot(img, c['rot'], hdg) if c.get('rot') else persp(img, (hdg - c['ca'] + 540) % 360 - 180)
    else:  # a flat photo: its own heading and lens, cut to 4:3 round the centre
        hdg = c['ca'] % 360; w, h = img.size; fov = math.degrees(2 * math.atan(0.5 * max(w, h) / w / c['f']))
        cw = min(w, h * 4 / 3); ch = cw * 3 / 4; fov = math.degrees(2 * math.atan(math.tan(math.radians(fov) / 2) * cw / w))
        out = img.crop(((w - cw) / 2, (h - ch) / 2, (w + cw) / 2, (h + ch) / 2)).resize((W, H))
    p = os.path.join(SW, 'photos', s['id'] + '.jpg'); out.save(p, quality=85)
    views.append({'seg': s['id'], 'name': s['name'], 'img': c['id'], 'x': round(c['x'], 2), 'z': round(c['z'], 2), 'hdg': round(hdg, 1), 'fov_h': round(fov, 1), 'photo': os.path.relpath(p, ROOT)})
json.dump(views, open(os.path.join(SW, 'views.json'), 'w'), indent=0)
print('views', len(views), 'of', len(segs), 'segments')
