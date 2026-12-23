# Cuts the cliff face, cliff top ground and cliff top plants for Misty Ravine.
# Usage: python3 -I tools/cut-ravine-cliffs.py FACE.jpg GROUND.jpg PLANTS.jpg GAME_DIR
import sys,json
from PIL import Image
import numpy as np
face,ground,plants,G=sys.argv[1:5]
def key(im):
  # Pink background to transparency, with the pink taken back out of the soft edges.
  p=np.asarray(im.convert('RGB')).astype(np.float32);r,g,b=p[...,0],p[...,1],p[...,2]
  a=1-np.clip((np.minimum(r,b)-g-28)/190,0,1);a=np.where(a<.12,0,a);k=np.maximum(a,.12)[...,None]
  c=((p-(1-k)*np.array([255,0,255]))/k).clip(0,255)
  spill=np.maximum(np.minimum(c[...,0],c[...,2])-c[...,1],0)
  for i in (0,2):c[...,i]-=spill
  return np.dstack([c,a*255])
def shrink(z,w,h):
  z=z.copy();z[...,:3]*=z[...,3:]/255
  z=np.asarray(Image.fromarray(z.clip(0,255).astype('uint8'),'RGBA').resize((w,h),Image.LANCZOS)).astype(np.float32)
  z[...,:3]=(z[...,:3]*255/np.maximum(z[...,3:],1)).clip(0,255)
  return Image.fromarray(z.astype('uint8'),'RGBA')
# Face: already repeats left to right.
z=key(Image.open(face));rows=np.where(z[...,3].mean(1)>12)[0];z=z[rows[0]:rows[-1]-3]
f=shrink(z,round(z.shape[1]*256/z.shape[0]),256);f.save(G+'/art/ravine-cliff.webp',quality=86,method=6)
# Ground: the last part fades into the start on both axes, which hides the line where it repeats.
a=np.asarray(Image.open(ground).convert('RGB')).astype(np.float32);F=300
for ax in (0,1):
  a=np.swapaxes(a,0,ax);n=a.shape[0]-F;t=np.linspace(0,1,F)[:,None,None];t=t*t*(3-2*t)
  s=a[:F]*t+a[n:]*(1-t);a=np.swapaxes(np.concatenate([s,a[F:n]]),0,ax)
Image.fromarray(a.clip(0,255).astype('uint8')).resize((768,768),Image.LANCZOS).save(G+'/art/ravine-top.webp',quality=82,method=6)
# Plants: six items, two rows of three.
z=key(Image.open(plants));h,w=z.shape[:2];out=Image.new('RGBA',(960,640));R={}
for i,k in enumerate(['pine','bush','fern','boulder','grass','oak']):
  q=z[h//2*(i//3):h//2*(i//3+1),w//3*(i%3):w//3*(i%3+1)];m=q[...,3]>90
  y=np.where(m.sum(1)>3)[0];x=np.where(m.sum(0)>3)[0];q=q[y[0]:y[-1]+1,x[0]:x[-1]+1]
  s=min(312/q.shape[1],312/q.shape[0]);im=shrink(q,round(q.shape[1]*s),round(q.shape[0]*s))
  X,Y=320*(i%3)+4,320*(i//3)+4;out.paste(im,(X,Y));R[k]=[X,Y,*im.size]
out.save(G+'/art/ravine-plants.webp',quality=86,method=6)
print(f.size,json.dumps(R))
