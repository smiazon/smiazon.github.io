#!/usr/bin/env python3
"""Wikidata / Wikimedia Commons logos (P154).
  search: python3 -I wd.py search "<query>" ...         -> top hits with descriptions and whether they have P154
  fetch:  python3 -I wd.py fetch <dl_dir> slug=QID ...  -> DL/<slug>/c0.(svg|png) + meta.json (source URL)"""
import json, sys, os, time, urllib.error, urllib.request, urllib.parse, re, time
UA = 'MikoLogoFetch/1.0 (personal game project; logo lookup) python-urllib'
def get(url):
    for k in range(5):
        time.sleep(1.2)
        req = urllib.request.Request(url, headers={'User-Agent': UA})
        try:
            with urllib.request.urlopen(req, timeout=30) as r: return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(10 * (k + 1))
    raise OSError('rate limited')
def entity(q): return json.loads(get('https://www.wikidata.org/wiki/Special:EntityData/%s.json' % q))['entities'][q]
def p154(e):
    c = e.get('claims', {}).get('P154', [])
    best = [x for x in c if x.get('rank') == 'preferred'] or [x for x in c if x.get('rank') != 'deprecated']
    try: return best[0]['mainsnak']['datavalue']['value']
    except Exception: return None
if sys.argv[1] == 'search':
    for q in sys.argv[2:]:
        r = json.loads(get('https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&limit=4&language=en&uselang=en&search=' + urllib.parse.quote(q)))
        hits = r.get('search', [])
        out = []
        for h in hits:
            try: lg = p154(entity(h['id']))
            except Exception: lg = '?'
            out.append('%s %s (%s) logo=%s' % (h['id'], h.get('label'), (h.get('description') or '')[:50], lg))
        print(q, '=>', ' || '.join(out) or 'none', flush=True)
else:
    dl = sys.argv[2]
    for a in sys.argv[3:]:
        slug, q = a.split('=')
        try:
            fn = p154(entity(q))
            if not fn: print(slug, 'no P154'); continue
            ext = fn.rsplit('.', 1)[-1].lower()
            url = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + urllib.parse.quote(fn.replace(' ', '_'))
            if ext != 'svg': url += '?width=256'
            data = get(url)
            od = os.path.join(dl, slug); os.makedirs(od, exist_ok=True)
            e2 = 'svg' if ext == 'svg' else ('png' if data[:4] == b'\x89PNG' else 'jpg')
            open(os.path.join(od, 'c0.' + e2), 'wb').write(data)
            json.dump({'name': slug, 'site': 'https://www.wikidata.org/wiki/' + q, 'final': 'https://commons.wikimedia.org/wiki/File:' + fn.replace(' ', '_'),
                       'title': fn, 'err': None, 'cands': [{'file': 'c0.' + e2, 'url': url, 'kind': 'wikidata', 'score': 100}]}, open(os.path.join(od, 'meta.json'), 'w'), indent=1)
            print(slug, 'ok', fn, len(data), flush=True)
            time.sleep(0.3)
        except Exception as ex: print(slug, 'ERR', ex)
