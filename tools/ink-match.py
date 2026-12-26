# Redraws art sheets with the outline and flat shading of the small Wukong. Run from the game folder;
# writes to /tmp/ink-match/, never into art/. Needs numpy, scipy, opencv, Pillow. python3 tools/ink-match.py animal-deer woods (none = all)
import io,subprocess,cv2,numpy as np
from PIL import Image
from scipy import ndimage as nd
FROM='9ab9c20'   # v116, the last build with the art as first painted; never run it over its own result
def source(name):return Image.open(io.BytesIO(subprocess.run(['git','show',FROM+':art/'+name+'.webp'],capture_output=True,check=True).stdout))
# The palette Hayden picked (2026-12-25): the two main colours of a place, then its accent. PULL = how far colours that are
# already near one of them move towards it; colours far from all three stay.
PALETTE={'foothills':['#8a9a5b','#d9b878','#b3261e'],'peach':['#e8a9b0','#8fa676','#7a3b2e'],'gorge':['#2f5d4a','#a9bfa0','#d9b878'],'snow':['#dfe6ea','#7f95a8','#b3261e'],
 'palace':['#1f5f6b','#e9dcc3','#e2725b'],'underworld':['#3a3a52','#77718a','#e39a3b']}
PULL=.55;REACH=34
def ab(h):return cv2.cvtColor(np.array([[[int(h[i:i+2],16)/255 for i in (1,3,5)]]],np.float32),cv2.COLOR_RGB2LAB)[0,0]
def pull(lab,place,k=PULL,reach=None):
    if place=='palace':k,reach=max(k,.7),48
    c=np.stack([ab(h)[1:] for h in PALETTE[place]]);d=np.stack([np.hypot(lab[...,1]-q[0],lab[...,2]-q[1]) for q in c]);n=d.argmin(0)
    if place=='gorge' and k==PULL:   # the bamboo was a sharp yellow green: every green goes well towards the deep one, and a little darker when bright
        g=np.clip((-lab[...,1]-4)/10,0,1)[...,None].astype(np.float32);t=c[0]*1.15+np.array([-3,7],np.float32)
        lab[...,1:]+=(t-lab[...,1:])*.6*g;lab[...,0]-=np.clip(lab[...,0]-55,0,40)*.25*g[...,0];d=np.where(g[...,0]>.3,999,d)
    if place=='palace':k=np.where(n==2,k*.35,k)   # coral is the accent, so the long walls only lean to it
    w=(k*np.exp(-(d.min(0)/(reach or REACH))**2))[...,None].astype(np.float32)
    lab[...,1:]+=(c[n]-lab[...,1:])*w
SNOWY=('snow','guard','valley-snow','ledge-snow','lookout-snow','wolf','frost','havoc','hare','north')
def place_of(n):return 'palace' if n.startswith(('palace','inside','sea-')) or 'crab' in n or 'serpent' in n else 'underworld' if n.startswith('underworld') or n in ('mob-ghost','mob-white','mob-black','mob-ox','mob-horse') else 'gorge' if 'bamboo' in n or 'briar' in n or n in ('animal-panda','animal-pheasant') else 'peach' if 'peach' in n else 'snow' if any(q in n for q in SNOWY) else 'foothills'
def save(res,name):Image.fromarray(res).save(OUTDIR+name+'.webp',quality=92,method=2)
def tint(name,k=.6,reach=None,ink=.8):
    """Colours only, for places that already have a drawn line and flat shading: the pull, and black lines turned ink brown."""
    a=np.asarray(source(name).convert('RGBA'));lab=cv2.cvtColor(a[...,:3].astype(np.float32)/255,cv2.COLOR_RGB2LAB)
    lab0=lab.copy();pull(lab,place_of(name),k,reach);b=ab('#2b1d14');w=(ink*np.clip((22-lab[...,0])/14,0,1)*np.clip((lab0[...,2]+7)/5,0,1))[...,None]   # deep blue water is no line;lab[...,1:]+=(b[1:]-lab[...,1:])*w;lab[...,0]+=np.maximum(b[0]*.75-lab[...,0],0)*w[...,0]
    save(np.dstack([(cv2.cvtColor(lab,cv2.COLOR_LAB2RGB)*255).clip(0,255).astype(np.uint8),a[...,3]]),name)
def whole(base,cols,rows,px,**o):
    """A floor cut in pieces (NAME-row-col): painted as one picture, so no seams show."""
    im=[[source(f'{base}-{r}-{c}').convert('RGB') for c in range(cols)] for r in range(rows)];xs=[i.width for i in im[0]];ys=[r[0].height for r in im]
    C=Image.new('RGB',(sum(xs),sum(ys)))
    for r in range(rows):
        for c in range(cols):C.paste(im[r][c],(sum(xs[:c]),sum(ys[:r])))
    # one row at a time, with a margin, to save memory
    for r in range(rows):
        y=sum(ys[:r]);t=max(0,y-60);part=style(base+'-row',px,big=1,keep=True,im=C.crop((0,t,C.width,min(C.height,y+ys[r]+60))),**o)
        for c in range(cols):save(part[y-t:y-t+ys[r],sum(xs[:c]):sum(xs[:c+1]),:3],f'{base}-{r}-{c}')
OUTDIR='/tmp/ink-match/'
def style(name,px,big=2,haze=0,sat=1.15,lift=1.06,inner=.75,flat=16,thick=1.0,fx=False,k=PULL,keep=False,wrap='',im=None,calm=False,step=.65):
    """px = source pixels per map unit (outline is ~1.1 map units, as on the small Wukong)
    keep = ground, walls and whole pictures: the edge stays as it is and gets no line; wrap = 'x' or 'xy' for pictures that repeat"""
    im=(im or source(name)).convert('RGBA');W0,H0=im.size;M=48;px_,py_=M*('x' in wrap),M*('y' in wrap)
    if wrap:im=Image.fromarray(np.pad(np.asarray(im),((py_,py_),(px_,px_),(0,0)),'wrap'))
    a=np.asarray(im).astype(np.float32)
    A=np.clip((a[...,3]/255-haze)/(1-haze),0,1)   # haze: glow round the painting that is to go
    if name=='biome-env-clean':   # the white paper left between the rails of the two rope fences goes
        import re
        for q in re.findall(r'"(env|snow)_barricade":\[(\d+),(\d+),(\d+),(\d+)\]',open('app.js').read()):
            x,y,w,h=map(int,q[1:]);c=a[y:y+h,x:x+w];lab,n=nd.label((c[...,:3].min(2)>205)&(c[...,3]>0))
            for i in range(1,n+1):
                ys,xs=np.where(lab==i)
                if len(ys)>250 and (q[0]=='env' or ys.max()<h*.8):A[y:y+h,x:x+w][nd.binary_dilation(lab==i,iterations=1)]=0
    solid=A>.6
    if fx:   # fighters: glows, smoke and sword trails have a soft edge and stay as painted, only hard edges get the line
        near=nd.distance_transform_edt(a[...,3]>30);rim=(a[...,3]>127)&~nd.binary_erosion(a[...,3]>127)
        _,(ry,rx)=nd.distance_transform_edt(~rim,return_indices=True);hard=np.clip((4.4-near)/1.4,0,1)
        # painted bodies have a dark rim of their own; sparks, sword trails and water are light at the rim, or tiny
        dark=nd.minimum_filter(np.where(a[...,3]>127,a[...,:3].max(2),255),5);k2=np.clip((118-dark)/30,0,1)*rim
        k2=cv2.GaussianBlur(k2.astype(np.float32),(0,0),13)/np.maximum(cv2.GaussianBlur(rim.astype(np.float32),(0,0),13),1e-3)
        lb,n=nd.label(a[...,3]>127);big_=np.bincount(lb.ravel())[lb]>900
        hard=(hard*np.clip((k2-.38)/.2,0,1)*big_)[ry,rx]
        hard=cv2.GaussianBlur(cv2.medianBlur((hard*255).astype(np.uint8),5).astype(np.float32)/255,(0,0),2.5)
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
    lab[...,0]=np.clip((L*(1-step)+L2*step-50)*1.05+50*lift,0,97)
    lab[...,1:]*=sat
    if calm:   # the bright orange autumn trees shouted over everything: strong yellow and orange goes down towards straw
        C=np.hypot(lab[...,1],lab[...,2]);hue=np.degrees(np.arctan2(lab[...,2],lab[...,1]));q=np.clip((hue-52)/10,0,1)*np.clip((100-hue)/8,0,1)
        lab[...,1:]*=(1-q*(1-np.where(C>38,(38+(C-38)*.3)/np.maximum(C,1),1)))[...,None]
    pull(lab,place_of(name),k)
    c=cv2.cvtColor(lab,cv2.COLOR_LAB2RGB).clip(0,1)
    # 3 inner ink lines where the painting has its own dark lines and edges
    g=cv2.cvtColor(up,cv2.COLOR_RGB2GRAY).astype(np.float32)/255
    g=cv2.bilateralFilter(g,0,.12,u*.5)
    d=cv2.GaussianBlur(g,(0,0),u*.42)-.985*cv2.GaussianBlur(g,(0,0),u*.42*1.8)
    line=np.clip((-d-.006)/.035,0,1)*inner
    ink=np.array([43,29,20],np.float32)/255
    ink=(ink+c*.3)/2   # brown, tinted with the colour it runs through
    c=c*(1-line[...,None])+ink*line[...,None]
    c0=c
    # 4 outer outline, thicker underneath
    if keep:hard=np.zeros(A.shape,np.float32)
    if fx:Au=cv2.GaussianBlur(Au.astype(np.float32),(0,0),1.8)   # these sheets have a stepped edge
    dist=nd.distance_transform_edt(Au>.5)-nd.distance_transform_edt(Au<=.5)   # + inside
    w=thick*u;OUT=.45 if fx else .62
    o=np.clip((w*(.42 if fx else .16)-dist)/1.2+.5,0,1)[...,None]
    c=c*(1-o)+ink*o
    al=np.clip((dist+w*OUT)/1.2+.5,0,1)
    out=np.dstack([c*255,al*255]);pm=out.copy();pm[...,:3]*=al[...,None]
    pm=cv2.resize(pm,(W,H),interpolation=cv2.INTER_AREA);k=np.maximum(pm[...,3:]/255,1e-3);pm[...,:3]/=k
    if keep:   # painted colours without the outer line, on the old edge
        q=cv2.resize(c0*255,(W,H),interpolation=cv2.INTER_AREA).clip(0,255);pm=np.dstack([q,a[...,3]])
        pm=pm[py_:py_+H0,px_:px_+W0]
    if fx:
        h=hard[...,None];pa=pm[...,3:]/255*h;sa=a[...,3:]/255*(1-h);t=pa+sa
        pm=np.dstack([(pm[...,:3]*pa+a[...,:3]*sa)/np.maximum(t,1e-3),t*255])
    res=pm.clip(0,255).astype(np.uint8)
    # soft bits (white leftovers, water) stay as they were
    save(res,name)
    return res
# sheet: source pixels per map unit, then what differs from the usual look
PEOPLE=dict(inner=.55,flat=20,sat=1.18,lift=1.2);FUR=dict(flat=7,inner=.6);WOLF=dict(flat=9,inner=.6,haze=.3,thick=.9);LAND=dict(keep=True,inner=.55,flat=28,sat=1.05,lift=1.05);LEAF=dict(thick=.6,inner=.5,haze=.62);SNOW=dict(sat=1.05,lift=1.02,thick=.9)
FOE=dict(fx=True,thick=.8,k=.3,inner=.6,flat=24,sat=1.15,lift=1.16)   # px = body / tall in MOB_SHEETS (mob-anim.js)
JOB={
 **{n:(q,FOE) for n,q in {'mob-foothill-raiders':3.25,'mob-foothill-elites':3.2,'mob-foothill-run':3.7,'mob-camp-chieftain':2.83,'mob-peach-raiders':3.2,'mob-peach-elites':2.95,
   'mob-peach-run':3.6,'mob-bamboo-warlord':2.8,'mob-briar-stalker':2.9,'mob-frost-spirit':2.85,'mob-imp':4.1,'mob-watchman':3.4,'mob-ravine':2.9,'mob-havoc-phase1':2.85,
   'mob-havoc-phase2':2.85,'mob-havoc-fall':2.85,'guard-owl':2.23,'guard-yak':2.05,'guard-leopard':2.34,'lingtai-pupil':2.95}.items()},
 'wolf-king':(1.9,WOLF),'wolf-pack':(2.24,WOLF),'wolf-free':(2.1,WOLF),
 'animal-deer':(2.32,FUR),'animal-panda':(2.9,FUR),'animal-hare':(4.1,FUR),'animal-monkey':(3.8,FUR),'animal-pheasant':(3,FUR),'animal-bird':(4,FUR),
 'start-camp':(3.25,PEOPLE),'village-folk':(3.2,PEOPLE),'bamboo-gorge-cast':(3,{}),'peach-valley-cast':(3,{}),
 'woods':(2.6,{}),'biome-env-clean':(1.6,dict(calm=True)),'biome-flora':(3,{}),'rocks':(2.8,{}),'rocks-snow':(2.8,SNOW),'grove':(4.5,dict(calm=True)),'props2':(2,{}),
 'foothill-camp':(2.6,{}),'bamboo-gorge-groves':(3.6,LEAF),'bamboo-gorge-trail':(3.4,{}),'bamboo-gorge-landmarks':(2.4,{}),'bamboo-gorge-camps':(2.8,{}),
 'peach-valley-camps':(3,{}),'peach-valley-landmarks':(2.4,{}),'forts':(2.8,{}),'fort-details':(4,{}),'village':(2,{}),'homes':(2.2,{}),
 'homes-snow':(1.9,SNOW),'ledge':(2.4,dict(LAND,wrap='x')),'ledge-snow':(2.4,dict(LAND,wrap='x')),'river-bank':(3,dict(LAND,wrap='x')),'lookout':(2,LAND),'lookout-snow':(2,LAND),
 'valley':(2,LAND),'valley-snow':(2,LAND),'river-bridges':(2.2,{}),'river-dock':(2,{}),'courtyard':(2.2,LAND),'snow-floor':(2,LAND),'snow-gate':(2.6,SNOW),'peach-valley-stronghold':(2.5,LAND),
 'north-bush1':(3,SNOW),'north-bush2':(3,SNOW),'north-sled':(2.6,dict(SNOW,fx=True)),'north-stones':(3,SNOW),'north-elder':(3.4,PEOPLE),'village-games':(3,{}),
 'wolf-den':(2,dict(LAND,k=.15)),'wolf-mouth':(2.6,dict(LAND,k=.15)),'wolf-props':(2.6,dict(fx=True,k=.3)),
 'ravine-cliff':(2.4,dict(LAND,wrap='x')),'ravine-ground':(4,dict(LAND,wrap='xy',lift=1.18,flat=40,inner=.3)),'ravine-top':(2.2,dict(LAND,wrap='xy',flat=16,inner=.3)),'ravine-plants':(2.8,LEAF),'ravine-props':(2.6,dict(fx=True,inner=.6,lift=1.12)),'ravine-mobs':(3.2,FOE),'ravine-scene':(2,LAND),'ravine-water':(2,LAND),'snow-camp':(2.6,SNOW),'trail-signs':(2.6,{})}
# places that already have the line and the flat paint: colours only
TINT={**{n:{} for n in ['lingtai-props','lingtai-people','underworld-props','underworld-springs','underworld-grim','underworld-ground','underworld-floor','underworld-road','mob-ghost','mob-white','mob-black','mob-ox']},
 **{f'lingtai-ground-{r}-{c}':{} for r in range(6) for c in range(3)}}
PALACE=['palace-props','palace-people','mob-crab-general','mob-sea-serpent']+[f'inside-{i}' for i in range(6)]
def palace(full,n):
    """The Dragon Palace, two ways: colours only, or the line and flat paint as well."""
    if n=='floor':
        if full:whole('palace-ground',3,7,2.6,flat=13,inner=.4,sat=1.0,lift=1.0,step=.2)
        else:[tint(f'palace-ground-{r}-{c}') for r in range(7) for c in range(3)]
    elif not full:tint(n)
    elif n.startswith('inside'):style(n,2.4,**dict(LAND,flat=20,step=.45))
    elif n.startswith('mob'):style(n,2.2,**FOE)
    else:style(n,2.2 if n=='palace-props' else 3.2,fx=True,inner=.6,flat=22,sat=1.05,lift=1.06,k=PULL)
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
    if sys.argv[1:2] and sys.argv[1] in ('palace-colours','palace-full'):   # python3 tools/ink-match.py palace-full floor palace-props
        OUTDIR='/tmp/ink-'+sys.argv[1]+'/';os.makedirs(OUTDIR,exist_ok=True)
        for n in sys.argv[2:] or ['floor',*PALACE]:palace(sys.argv[1]=='palace-full',n)
        sys.exit()
    for n in sys.argv[1:] or [*JOB,*TINT,'tex-lawn']:lawn() if n=='tex-lawn' else tint(n,**TINT[n]) if n in TINT else style(n,JOB[n][0],**JOB[n][1])
