"""Cuts the street's new takes (2026-12-28) out of free recordings by Joseph Sardin (BigSoundBank.com, all CC0), and two from Kenney (CC0).
   python3 data/cut_street_sounds.py <folder with the .ogg originals>   ->  audio/free/sfx/*.m4a and audio/free/ambience/fair.m4a
   Every take: cut, low rumble taken off, soft ends, brought to the same loudness (-26 dB mean of its loud part, peak under -3 dB)."""
import subprocess,sys,os,glob
import numpy as np
SRC=sys.argv[1];OUT='audio/free/sfx/';SR=44100;FF='/opt/homebrew/bin/ffmpeg'
def load(f,ch=1): 
    x=np.frombuffer(subprocess.run([FF,'-v','error','-i',f,'-ac',str(ch),'-ar',str(SR),'-f','f32le','-'],capture_output=True,stdin=subprocess.DEVNULL).stdout,np.float32); return x.reshape(-1,ch).copy()
def hp(x,f):
    X=np.fft.rfft(x,axis=0);fr=np.fft.rfftfreq(len(x),1/SR);g=1/np.sqrt(1+(f/np.maximum(fr,1e-3))**6);return np.fft.irfft(X*g[:,None],len(x),axis=0)
def level(x,want=-26):
    m=x.mean(1);w=int(SR*0.05);r=np.sqrt(np.convolve(m*m,np.ones(w)/w,'same'));l=np.sqrt((r[r>r.max()*0.25]**2).mean());g=10**(want/20)/max(l,1e-6);return x*min(g,10**(-3/20)/max(np.abs(x).max(),1e-6))
def save(name,x,br='96k'):
    subprocess.run([FF,'-v','error','-y','-f','f32le','-ac',str(x.shape[1]),'-ar',str(SR),'-i','-','-c:a','aac','-b:a',br,'-movflags','+faststart',name],input=x.astype(np.float32).tobytes(),check=True)
def take(name,src,a,b,fi=0.03,fo=0.25,low=70,want=-26,ch=1):
    x=load(src if '/' in src else f'{SRC}/{src}.ogg',ch)[int(a*SR):int(b*SR)];x=hp(x,low);n=len(x);i,o=min(n,int(fi*SR)),min(n,int(fo*SR));x[:i]*=np.linspace(0,1,i)[:,None]**1.5;x[n-o:]*=np.linspace(1,0,o)[:,None]**1.5;save(OUT+name+'.m4a',level(x,want));return name
T=[]
# the two church bells, each its own: the chapel's lighter one (one strike and its ring), the big one's pair of notes
T+=[('bellsmall_1','0135',3.95,5.95,0.004,0.9),('bellbig_1','0830',9.27,10.68,0.004,0.7),('bellbig_2','0830',11.38,12.8,0.004,0.7)]
# gulls over a harbour: a call or two each, never the same few
for k,(a,b) in enumerate([(0.7,2.9),(5.6,7.6),(10.05,11.8),(15.3,17.0),(18.95,20.7)]): T.append((f'gull_{k+1}','2573',a,b,0.08,0.4,250))
# people walking by: heels, a suitcase, a bicycle freewheeling, a broom before a shop, steps on a pontoon
T+=[('heels_1','2627',0.85,5.45,0.5,1.2),('heels_2','2627',6.8,10.9,0.5,1.2),('heels_3','2628',1.9,6.9,0.5,1.2),('heels_4','0166',0.3,5.6,0.5,1.2),('heels_5','2629',1,6.5,0.6,1.2),('heels_6','2630',1,6.5,0.6,1.2)]
T+=[('suitcase_1','0801',6.9,11.7,0.8,1.4),('suitcase_2','0802',4.6,9.5,0.8,1.4),('suitcase_3','0801',26.8,32.9,0.8,1.4)]
T+=[('bikepass_1','0140',6.8,11.4,1.1,1.6,500),('bikepass_2','0140',14.2,19.6,1.1,1.6,500),('bikepass_3','1283',8,13,1.2,1.7,200)]
T+=[('broom_1','0163',0.1,3.3,0.05,0.4,200),('broom_2','0163',3.5,7.9,0.05,0.4,200),('broom_3','0163',8.1,11.7,0.05,0.4,200),('broom_4','0024',0.3,4.0,0.05,0.4,200)]
T+=[('dock_1','1845',0.9,3.2,0.1,0.7),('dock_2','1845',3.0,5.6,0.1,0.7)]
# talk in the street, far enough to be a voice and not words
for k,(s,a,b) in enumerate([('3094',2,8),('3094',18,24.5),('3094',33,39),('3094',47,53.5),('2969',49,55.5),('2969',74,80),('3096',24,30),('3096',74,80.5)]): T.append((f'talk_{k+1}',s,a,b,0.7,1.3,140))
T+=[('laugh_1','0490',0.1,2.4,0.05,0.5,150),('laugh_2','0490',2.9,5.4,0.05,0.5,150),('laugh_3','0475',0.05,2.4,0.05,0.5,150)]
# a shop's roller shutter, up in the morning and down at night
T+=[('rollup_1','2471',0.2,5.4,0.1,1.0),('rolldown_1','2474',10,17.3,0.2,0.8)]
T+=[('wings_1','0840',0.0,1.3,0.02,0.5),('wings_2','0476',0.2,2.0,0.02,0.4),('wings_3','0476',3.25,4.9,0.02,0.4),('wings_4','0476',5.95,7.5,0.02,0.4)]
# plates and a second glass: a restaurant's, seven taps
K='audio/library/kenney/impact-sounds/'
for k in range(5): T.append((f'plates_{k+1}',K+f'impactPlate_light_00{k}.ogg',0,0.6,0.002,0.2,200,-30))
for k in range(5): T.append((f'glass_{k+1}',K+f'impactGlass_light_00{k}.ogg',0,0.7,0.002,0.25,300,-30))
for t in T: take(*t)
# the fair's bed: people outdoors, three minutes long, the rides' cries far off and seldom (it was a 24 second loop with one tune in it)
c=load(f'{SRC}/2968.ogg',2)[int(6*SR):int(196*SR)];c=hp(c,90);r=load('audio/free/ambience/riders.m4a',2);r=hp(r,300);rng=np.random.default_rng(7)
for at,g in [(23,0.20),(64,0.14),(101,0.22),(149,0.16)]:
    n=int(rng.uniform(2.4,4.0)*SR);s=int(rng.uniform(0,len(r)/SR-5)*SR);q=r[s:s+n]*g;m=int(0.7*SR);q[:m]*=np.linspace(0,1,m)[:,None];q[-m:]*=np.linspace(1,0,m)[:,None];p=int(at*SR);c[p:p+n]+=q
x=int(6*SR);k=np.linspace(0,1,x)[:,None];head=c[:x]*np.sqrt(k)+c[-x:]*np.sqrt(1-k);c=np.concatenate([head,c[x:-x]]);save('audio/free/ambience/fair.m4a',level(c,-24),'96k')
print(len(T),'takes, fair',round(len(c)/SR,1),'s')
