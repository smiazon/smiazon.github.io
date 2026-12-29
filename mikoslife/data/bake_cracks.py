# python3 data/bake_cracks.py list1.json list2.json ... : every scan that found something (data/raw/alive_notes/cracks), put together
import json,sys,struct,base64
L=[q for f in sys.argv[1:] for q in json.load(open(f))];cells=set()
for q in L:
    ox,oz=q['o']
    for i,j in q['c']:
        cells.add((round((oz+(j+0.5)*0.1)*10-0.5),round((ox+(i+0.5)*0.1)*10-0.5)))
# the same width of a cell round each, so rounding never leaves a way through
rows={}
for z,x in cells: rows.setdefault(z,[]).append(x)
R=[]
for z in sorted(rows):
    X=sorted(rows[z]);a=b=X[0]
    for x in X[1:]:
        if x-b<=2: b=x
        else: R.append((z,a,b-a+1));a=b=x
    R.append((z,a,b-a+1))
b=base64.b64encode(b''.join(struct.pack('<hhh',*r) for r in R)).decode()
open('js/cracksdata.js','w').write('/* made by data/bake_cracks.py from data/check_cracks.js: the slots too narrow for Miko, rows of tenths of a metre [z, x, length] */\nexport const SEAL="'+b+'";\n')
print(len(cells),'cells',len(R),'runs',len(b),'bytes')
