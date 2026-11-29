import json,struct,zlib,re,math
from zipprobe import rng
from pyproj import CRS,Transformer
from zipprobe2 import URLS
wkt=open('raw/MNS(terrain+batiment)_2015_1m_Ville-Marie.prj').read()
inv=Transformer.from_crs(CRS.from_wkt(wkt),CRS.from_epsg(4326),always_xy=True)
LAT0,LON0=45.5046,-73.5566;KX=math.cos(math.radians(LAT0))*111320;KZ=111132
res={}
for k,url in URLS.items():
    for e in json.load(open(f'raw/city3d/idx_{k}.json')):
        h=rng(url,e['off'],e['off']+29);fl,el=struct.unpack('<HH',h[26:30]);st=e['off']+30+fl+el
        d=zlib.decompressobj(-15);buf=b'';pos=st;names=[];env=None
        while len(buf)<60_000_000 and pos<st+e['csz']:
            chunk=rng(url,pos,min(pos+4_000_000,st+e['csz'])-1);pos+=len(chunk);buf+=d.decompress(chunk)
            # walk inner local headers
            p=0;found=False
            while p+30<=len(buf) and buf[p:p+4]==b'PK\x03\x04':
                meth,=struct.unpack('<H',buf[p+8:p+10]);csz,=struct.unpack('<I',buf[p+18:p+22]);fl2,el2=struct.unpack('<HH',buf[p+26:p+30]);nm=buf[p+30:p+30+fl2].decode('utf8','replace');ds=p+30+fl2+el2
                if nm.lower().endswith('.gml'):
                    part=buf[ds:ds+300000];txt=(zlib.decompressobj(-15).decompress(part) if meth==8 else part).decode('utf8','replace')
                    lo=re.search(r'<gml:lowerCorner>([^<]+)',txt);hi=re.search(r'<gml:upperCorner>([^<]+)',txt)
                    if lo and hi:
                        a=[float(v) for v in lo.group(1).split()];b=[float(v) for v in hi.group(1).split()];env=[]
                        for E,N in ((a[0],a[1]),(b[0],b[1])):
                            lon,lat=inv.transform(E,N);env.append((round((lon-LON0)*KX),round((LAT0-lat)*KZ)))
                    found=True;break
                if csz==0 or csz==0xFFFFFFFF: break
                names.append(nm);p=ds+csz
            if found or (p+30<=len(buf) and buf[p:p+4]!=b'PK\x03\x04' and p>0 and p<len(buf)): break
        res[e['name']]=dict(zip=k,env=env,first=names[:3],read=pos-st)
        print(e['name'],'env',env,'first',names[:2],'read MB',round((pos-st)/1e6,1),flush=True)
json.dump(res,open('raw/city3d/tiles.json','w'))
