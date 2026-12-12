# the paper map's ink: street centrelines from data/oldport.json, simplified (js/mapart.js reads data/mapstreets.json)
import json,sys,math
import os
root=sys.argv[1] if len(sys.argv)>1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D=json.load(open(root+'/data/oldport.json'))
CL={'motorway':0,'trunk':0,'primary':0,'secondary':0,'trunk_link':1,'motorway_link':1,'tertiary':1,'tertiary_link':1,'residential':1,'unclassified':1,'living_street':1,'service':2,'pedestrian':2,'pier':2,'footway':3,'path':3,'cycleway':3,'track':3}
def dp(P,eps):
  if len(P)<3:return P
  keep=[0]*len(P);keep[0]=keep[-1]=1;st=[(0,len(P)-1)]
  while st:
    a,b=st.pop();ax,az=P[a];bx,bz=P[b];dx,dz=bx-ax,bz-az;L=math.hypot(dx,dz) or 1;md=0;mi=-1
    for i in range(a+1,b):
      d=abs((P[i][0]-ax)*dz-(P[i][1]-az)*dx)/L
      if d>md:md=d;mi=i
    if md>eps:keep[mi]=1;st+=[(a,mi),(mi,b)]
  return [p for p,k in zip(P,keep) if k]
out=[];n=0
for r in D['roads']:
  k=r.get('k');c=CL.get(k)
  if c is None or not r.get('p') or len(r['p'])<2:continue
  if r.get('b') and c==3:continue  # (bridges' footways: the deck already reads)
  P=dp(r['p'],0.5);L=sum(math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]) for i in range(len(P)-1))
  if c==3 and L<25:continue
  f=[]
  for x,z in P:f+= [round(x,1),round(z,1)]
  out.append({'n':r.get('n') or '','c':c,'w':round(r.get('w') or 4,1),'p':f});n+=len(P)
json.dump({'note':'derived from oldport.json roads (OpenStreetMap contributors)','s':out},open(root+'/data/mapstreets.json','w'),separators=(',',':'))
print(len(out),n)
