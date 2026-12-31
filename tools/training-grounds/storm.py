# The thunderstorm behind the training grounds, from the Flow painting (project files, wukong/training-grounds/storm/storm-flow.png):
# python3 -I storm.py storm-flow.png OUTDIR     makes posts-far-storm.webp (sky without lightning) and posts-bolts.webp (both bolts, see-through)
import sys,numpy as np,cv2
from PIL import Image
W,H,TOP=1180,3258,60                                  # the far layer's size; where the painting begins on it
o=cv2.imread(sys.argv[1]);out=sys.argv[2];h0,w0=o.shape[:2]
def region(x0,y0,x1,y1):
    m=np.zeros((h0,w0),bool);m[y0:y1,x0:x1]=1;return m
lum=o.astype(np.float32).mean(2);soft=cv2.medianBlur(lum.astype(np.uint8),45).astype(np.float32)
near=np.zeros((h0,w0),bool)
for box in [(955,512,1425,1140),(205,800,350,1075)]:near|=region(*box)
seed=(lum-soft>np.where(np.arange(w0)[None]>600,15,9))&near
# only thin things joined to a bolt
n,lab,st,_=cv2.connectedComponentsWithStats(cv2.dilate(seed.astype(np.uint8),np.ones((3,3))))
keep=np.zeros_like(seed)
for i in range(1,n):
    if max(st[i,2],st[i,3])>20 and st[i,4]<.4*max(st[i,2],st[i,3])**2:keep|=lab==i
keep&=seed
hole=cv2.dilate(keep.astype(np.uint8),np.ones((13,13)))
sky=cv2.inpaint(o,hole*255,9,cv2.INPAINT_TELEA).astype(np.float32)
sky=np.where(hole[...,None]>0,cv2.GaussianBlur(sky,(0,0),4)+np.random.default_rng(2).normal(0,1.6,(h0,w0,1)),sky)
bright=np.where(np.arange(w0)[None]>600,232,214)       # the main bolt, the pale one on the left
a=np.clip((lum-sky.mean(2)-6)/np.maximum(bright-sky.mean(2)-6,1),0,1)*(cv2.GaussianBlur(cv2.dilate(keep.astype(np.uint8),np.ones((5,5))).astype(np.float32),(0,0),1))
colour=np.where((a>.8)[...,None],o,np.array([222,233,247],np.float32))
hh=round(h0*W/w0);fit=lambda i:cv2.resize(i.astype(np.float32),(W,hh),interpolation=cv2.INTER_AREA)
s=fit(sky);c=np.zeros((H,W,3),np.float32)
c[TOP:TOP+hh]=s;c[:TOP]=s[:TOP][::-1]
# below the painting the clouds go on mirrored and melt into one quiet tone
y=TOP+hh;rest=H-y;c[y:]=np.pad(cv2.GaussianBlur(s[::-1],(0,0),14),((0,max(0,rest-hh)),(0,0),(0,0)),mode='edge')[:rest]
tone=s[-260:].mean((0,1))*.86;ys=np.arange(H)[:,None,None]
t=np.clip((ys-(y-420))/700,0,1);t=t*t*(3-2*t);c=c*(1-t)+tone*t
print('ground (r,g,b)',tone[::-1].round())
Image.fromarray(c[...,::-1].round().clip(0,255).astype(np.uint8)).save(out+'/posts-far-storm.webp',quality=82,method=6)
b=np.zeros((H,W,4),np.float32);b[TOP:TOP+hh]=np.dstack([fit(colour[...,::-1]),fit(a)*255]);b=b[TOP+380:TOP+920]
Image.fromarray(b.round().clip(0,255).astype(np.uint8)).save(out+'/posts-bolts.webp',quality=86,method=6)
