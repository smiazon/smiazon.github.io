import sys,struct,urllib.request,zlib,json
def rng(url,a,b):
    req=urllib.request.Request(url,headers={'Range':f'bytes={a}-{b}','User-Agent':'Mozilla/5.0'})
    return urllib.request.urlopen(req,timeout=120).read()
def size(url):
    req=urllib.request.Request(url,method='HEAD',headers={'User-Agent':'Mozilla/5.0'});r=urllib.request.urlopen(req,timeout=60);return int(r.headers['Content-Length'])
def entries(url):
    n=size(url);tail=rng(url,n-70000,n-1);i=tail.rfind(b'PK\x05\x06');
    cnt,cds,cdo=struct.unpack('<HII',tail[i+10:i+20])
    z=tail.rfind(b'PK\x06\x06')
    if z>=0: cnt,cds,cdo=struct.unpack('<QQQ',tail[z+32:z+56])
    cd=rng(url,cdo,cdo+cds-1);p=0;out=[]
    while p<len(cd) and cd[p:p+4]==b'PK\x01\x02':
        meth,=struct.unpack('<H',cd[p+10:p+12]);csz,usz=struct.unpack('<II',cd[p+20:p+28]);fl,el,cl=struct.unpack('<HHH',cd[p+28:p+34]);off,=struct.unpack('<I',cd[p+42:p+46])
        name=cd[p+46:p+46+fl].decode('utf8','replace');ex=cd[p+46+fl:p+46+fl+el]
        q=0
        while q<len(ex):
            hid,hl=struct.unpack('<HH',ex[q:q+4]);
            if hid==1:
                vals=list(struct.unpack('<'+'Q'*(hl//8),ex[q+4:q+4+hl]));
                if usz==0xFFFFFFFF:usz=vals.pop(0)
                if csz==0xFFFFFFFF:csz=vals.pop(0)
                if off==0xFFFFFFFF:off=vals.pop(0)
            q+=4+hl
        out.append(dict(name=name,meth=meth,csz=csz,usz=usz,off=off));p+=46+fl+el+cl
    return out
def head(url,e,nbytes=400000):
    h=rng(url,e['off'],e['off']+29);fl,el=struct.unpack('<HH',h[26:30]);st=e['off']+30+fl+el
    raw=rng(url,st,st+min(e['csz'],nbytes)-1)
    return zlib.decompressobj(-15).decompress(raw) if e['meth']==8 else raw
if __name__=='__main__':
    url=sys.argv[1];es=entries(url)
    json.dump(es,open(sys.argv[2],'w'))
    for e in es[:400]:print(e['name'],round(e['usz']/1e6,1),'MB')
