# Redraws art sheets with the outline and flat shading of the small Wukong. Run from the game folder;
# writes to /tmp/ink-match/, never into art/. Needs numpy, scipy, opencv, Pillow. python3 tools/ink-match.py animal-deer woods (none = all)
import io,subprocess,cv2,numpy as np
from PIL import Image
from scipy import ndimage as nd
FROM='9ab9c20'   # v116, the last build with the art as first painted; never run it over its own result
def source(name):return Image.open(io.BytesIO(subprocess.run(['git','show',FROM+':art/'+name+'.webp'],capture_output=True,check=True).stdout))
# The palette Hayden picked (2026-12-25): the two main colours of a place, then its accent. PULL = how far colours that are
# already near one of them move towards it; colours far from all three stay.
PALETTE={'foothills':['#8a9a5b','#d9b878','#b3261e'],'peach':['#e8a9b0','#8fa676','#7a3b2e'],'gorge':['#2f5d4a','#a9bfa0','#d9b878'],'snow':['#dfe6ea','#7f95a8','#b3261e']}
PULL=.55;REACH=34
def ab(h):return cv2.cvtColor(np.array([[[int(h[i:i+2],16)/255 for i in (1,3,5)]]],np.float32),cv2.COLOR_RGB2LAB)[0,0]
def pull(lab,place,k=PULL):
    c=np.stack([ab(h)[1:] for h in PALETTE[place]]);d=np.stack([np.hypot(lab[...,1]-q[0],lab[...,2]-q[1]) for q in c]);n=d.argmin(0)
    if place=='gorge':   # the bamboo was a sharp yellow green: every green goes well towards the deep one, and a little darker when bright
        g=np.clip((-lab[...,1]-4)/10,0,1)[...,None].astype(np.float32);t=c[0]*1.15+np.array([-3,7],np.float32)
        lab[...,1:]+=(t-lab[...,1:])*.6*g;lab[...,0]-=np.clip(lab[...,0]-55,0,40)*.25*g[...,0];d=np.where(g[...,0]>.3,999,d)
    w=(k*np.exp(-(d.min(0)/REACH)**2))[...,None].astype(np.float32)
    lab[...,1:]+=(c[n]-lab[...,1:])*w
def place_of(n):return 'gorge' if n.startswith('bamboo') or n in ('animal-panda','animal-pheasant') else 'peach' if n.startswith('peach') else 'snow' if 'snow' in n or n=='animal-hare' else 'foothills'
def style(name,px,big=2,haze=0,sat=1.15,lift=1.06,inner=.75,flat=16,thick=1.0):
    """px = source pixels per map unit (outline is ~1.1 map units, as on the small Wukong)"""
    im=source(name).convert('RGBA');a=np.asarray(im).astype(np.float32)
    A=np.clip((a[...,3]/255-haze)/(1-haze),0,1)   # haze: glow round the painting that is to go
    if name=='biome-env-clean':   # the white paper left between the rails of the two rope fences goes
        import re
        for q in re.findall(r'"(env|snow)_barricade":\[(\d+),(\d+),(\d+),(\d+)\]',open('app.js').read()):
            x,y,w,h=map(int,q[1:]);c=a[y:y+h,x:x+w];lab,n=nd.label((c[...,:3].min(2)>205)&(c[...,3]>0))
            for i in range(1,n+1):
                ys,xs=np.where(lab==i)
                if len(ys)>250 and (q[0]=='env' or ys.max()<h*.8):A[y:y+h,x:x+w][nd.binary_dilation(lab==i,iterations=1)]=0
    solid=A>.6
    # bleed colours outward so edges do not pick up the background
    _,(iy,ix)=nd.distance_transform_edt(~nd.binary_erosion(solid,iterations=1),return_indices=True)
    rgb=a[...,:3].copy();far=~nd.binary_erosion(solid,iterations=1);rgb[far]=a[iy,ix,:3][far]
    H,W=A.shape;up=cv2.resize(rgb,(W*big,H*big),interpolation=cv2.INTER_CUBIC).clip(0,255).astype(np.uint8)
    Au=cv2.resize(A,(W*big,H*big),interpolation=cv2.INTER_CUBIC).clip(0,1)
    u=px*big
    # 1 flat paint
    s=cv2.pyrMeanShiftFiltering(up,max(3,u*1.6),flat,maxLevel=1)
    for _ in range(2):s=cv2.bilateralFilter(s,0,18,max(1.2,u*.8))
    lab=cv2.cvtColor(s.astype(np.float32)/255,cv2.COLOR_RGB2LAB);L=lab[...,0]
    # 2 light, middle, shade with soft steps
    n=7.;q=L/100*n;f=np.floor(q);t=np.clip((q-f-.5)/.3+.5,0,1);t=t*t*(3-2*t);L2=(f+t)/n*100
    lab[...,0]=np.clip((L*.35+L2*.65-50)*1.05+50*lift,0,97)
    lab[...,1:]*=sat
    pull(lab,place_of(name))
    c=cv2.cvtColor(lab,cv2.COLOR_LAB2RGB).clip(0,1)
    # 3 inner ink lines where the painting has its own dark lines and edges
    g=cv2.cvtColor(up,cv2.COLOR_RGB2GRAY).astype(np.float32)/255
    g=cv2.bilateralFilter(g,0,.12,u*.5)
    d=cv2.GaussianBlur(g,(0,0),u*.42)-.985*cv2.GaussianBlur(g,(0,0),u*.42*1.8)
    line=np.clip((-d-.006)/.035,0,1)*inner
    ink=np.array([43,29,20],np.float32)/255
    ink=(ink+c*.3)/2   # brown, tinted with the colour it runs through
    c=c*(1-line[...,None])+ink*line[...,None]
    # 4 outer outline, thicker underneath
    dist=nd.distance_transform_edt(Au>.5)-nd.distance_transform_edt(Au<=.5)   # + inside
    w=thick*u;OUT=.62
    o=np.clip((w*.16-dist)/1.2+.5,0,1)[...,None]
    c=c*(1-o)+ink*o
    al=np.clip((dist+w*OUT)/1.2+.5,0,1)
    out=np.dstack([c*255,al*255]);pm=out.copy();pm[...,:3]*=al[...,None]
    pm=cv2.resize(pm,(W,H),interpolation=cv2.INTER_AREA);k=np.maximum(pm[...,3:]/255,1e-3);pm[...,:3]/=k
    res=pm.clip(0,255).astype(np.uint8)
    # soft bits (white leftovers, water) stay as they were
    Image.fromarray(res).save('/tmp/ink-match/'+name+'.webp',quality=92,method=2)
# sheet: source pixels per map unit, then what differs from the usual look
PEOPLE=dict(inner=.55,flat=20,sat=1.18,lift=1.2);FUR=dict(flat=7,inner=.6);LEAF=dict(thick=.6,inner=.5,haze=.62);SNOW=dict(sat=1.05,lift=1.02,thick=.9)
JOB={
 'animal-deer':(2.32,FUR),'animal-panda':(2.9,FUR),'animal-hare':(4.1,FUR),'animal-monkey':(3.8,FUR),'animal-pheasant':(3,FUR),'animal-bird':(4,FUR),
 'start-camp':(3.25,PEOPLE),'village-folk':(3.2,PEOPLE),'bamboo-gorge-cast':(3,{}),'peach-valley-cast':(3,{}),
 'woods':(2.6,{}),'biome-env-clean':(1.6,{}),'biome-flora':(3,{}),'rocks':(2.8,{}),'rocks-snow':(2.8,SNOW),'grove':(4.5,{}),'props2':(2,{}),
 'foothill-camp':(2.6,{}),'bamboo-gorge-groves':(3.6,LEAF),'bamboo-gorge-trail':(3.4,{}),'bamboo-gorge-landmarks':(2.4,{}),'bamboo-gorge-camps':(2.8,{}),
 'peach-valley-camps':(3,{}),'peach-valley-landmarks':(2.4,{}),'forts':(2.8,{}),'fort-details':(4,{}),'village':(2,{}),'homes':(2.2,{}),
 'homes-snow':(1.9,SNOW),'snow-camp':(2.6,SNOW),'trail-signs':(2.6,{})}
def lawn():
    """The grass: ticks, dots and pebbles only in a few patches, the rest calm."""
    a=np.asarray(source('tex-lawn').convert('RGB'));H,W=a.shape[:2];p=60
    m=np.pad(a,((p,p),(p,p),(0,0)),'wrap')
    for _ in range(2):m=cv2.medianBlur(m,31)
    m=cv2.GaussianBlur(m,(0,0),2)[p:-p,p:-p]
    y,x=np.mgrid[0:H,0:W];r=np.random.default_rng(4);n=0
    for _ in range(14):
        i,j=r.integers(-3,4),r.integers(-2,3);n=n+np.cos(2*np.pi*(i*x/W+j*y/H)+r.random()*6.28)
    k=np.clip(((n-n.mean())/n.std()-.55)/.35,0,1)[...,None]
    o=a*k+(m+np.random.default_rng(1).normal(0,1.6,(H,W,1)))*(1-k)
    lab=cv2.cvtColor((o.clip(0,255)/255).astype(np.float32),cv2.COLOR_RGB2LAB);t=ab('#8a9a5b');m=lab.reshape(-1,3).mean(0)
    lab[...,1:]+=(t[1:]-m[1:])*.5;lab[...,0]+=(t[0]-m[0])*.3
    o=cv2.cvtColor(lab,cv2.COLOR_LAB2RGB)*255
    Image.fromarray(o.clip(0,255).astype(np.uint8)).save('/tmp/ink-match/tex-lawn.webp',quality=92,method=2)
if __name__=='__main__':
    import os,sys
    os.makedirs('/tmp/ink-match',exist_ok=True)
    for n in sys.argv[1:] or [*JOB,'tex-lawn']:lawn() if n=='tex-lawn' else style(n,JOB[n][0],**JOB[n][1])
