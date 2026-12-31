import numpy as np,cv2;from key import load
from PIL import Image
from concurrent.futures import ProcessPoolExecutor as P
def f(k):
  w=Image.open(f'all/{k:03d}.png').width;a=load(f'all/{k:03d}.png',460 if w==420 else 290)
  return cv2.GaussianBlur(a,(0,0),.52) if w==420 else a
def go(k):
  a=f(k);s=a.copy();n=np.ones(a.shape[:2]+(1,))
  for j in(k-2,k-1,k+1,k+2):
    if 1<=j<=180:
      b=f(j);d=np.abs(cv2.GaussianBlur(b-a,(0,0),2.2)).max(2);w=np.clip((7-d)/4,0,1)[...,None];s+=b*w;n+=w
  Image.fromarray((s/n).round().clip(0,255).astype('uint8')).save(f'clean/{k:03d}.png')
if __name__=='__main__':
  with P() as e:list(e.map(go,range(1,175)))
