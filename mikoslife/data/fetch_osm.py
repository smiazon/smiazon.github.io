import json,urllib.request,urllib.parse,sys,time
BB='45.4880,-73.5640,45.5150,-73.5340'
Q={'oldport_osm.json':f'[out:json][timeout:240];(nwr({BB}););out body;>;out skel qt;',
   'biz_osm.json':f'[out:json][timeout:180];(nwr["shop"]["name"]({BB});nwr["amenity"~"restaurant|cafe|bar|pub|fast_food|ice_cream|bank|pharmacy|clinic|dentist|doctors|arts_centre|theatre|cinema"]["name"]({BB});nwr["tourism"~"hotel|gallery|museum|hostel|guest_house"]["name"]({BB});nwr["office"]["name"]({BB});nwr["craft"]["name"]({BB}););out center tags;',
   'entrances_osm.json':f'[out:json][timeout:120];(node["entrance"]({BB});node["door"]({BB}););out body;',
   'barriers_osm.json':f'[out:json][timeout:120];(way["barrier"]({BB});node["barrier"]({BB}););out body;>;out skel qt;'}
M=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter','https://overpass.private.coffee/api/interpreter']
for fn,q in Q.items():
    ok=False
    for attempt in range(3):
        for url in M:
            try:
                req=urllib.request.Request(url,data=urllib.parse.urlencode({'data':q}).encode(),headers={'User-Agent':'miko-game/1.0'})
                raw=urllib.request.urlopen(req,timeout=300).read();d=json.loads(raw)
                if not d.get('elements'):raise Exception('empty')
                json.dump(d,open(fn+'.new','w'));print(fn,len(d['elements']),'from',url,flush=True);ok=True;break
            except Exception as e:print(' ',fn,url,str(e)[:80],flush=True)
        if ok:break
        time.sleep(20)
    if not ok:print('FAILED',fn)
