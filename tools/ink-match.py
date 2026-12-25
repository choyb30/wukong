# Mock-up tool: redraws art sheets with the outline and flat shading of the small Wukong. Run from the game folder;
# writes to /tmp/ink-match/, never into art/. Needs numpy, scipy, opencv, Pillow. python3 tools/ink-match.py abcdefg
import cv2,numpy as np
from PIL import Image
from scipy import ndimage as nd
R='art/'
def style(name,px,big=2,cut=None,sat=1.15,lift=1.06,inner=.75,keep=None,flat=16,thick=1.0):
    """px = source pixels per map unit (outline is ~1.1 map units, as on the small Wukong)"""
    im=Image.open(R+name+'.webp').convert('RGBA');a=np.asarray(im).astype(np.float32)
    A=a[...,3]/255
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
    c=cv2.cvtColor(lab,cv2.COLOR_LAB2RGB).clip(0,1)
    # 3 inner ink lines where the painting has its own dark lines and edges
    g=cv2.cvtColor(up,cv2.COLOR_RGB2GRAY).astype(np.float32)/255
    g=cv2.bilateralFilter(g,0,.12,u*.5)
    d=cv2.GaussianBlur(g,(0,0),u*.42)-.985*cv2.GaussianBlur(g,(0,0),u*.42*1.8)
    line=np.clip((-d-.006)/.035,0,1)*inner
    ink=np.array([52,30,20],np.float32)/255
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
JOB=dict(a=('animal-deer',2.32),b=('start-camp',3.25),c=('woods',2.0),d=('biome-env-clean',1.4),e=('rocks',2.0),f=('foothill-camp',2.6),g=('grove',4.5))
import sys
for k in sys.argv[1]:style(*JOB[k],**(dict(thick=1.0,inner=.55,flat=20,sat=1.18,lift=1.2) if k=='b' else dict(flat=7,inner=.6) if k=='a' else {}))
