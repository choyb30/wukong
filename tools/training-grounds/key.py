import numpy as np,os,cv2
from concurrent.futures import ProcessPoolExecutor as P
from PIL import Image
def load(f,x0):
  c=np.asarray(Image.open(f).convert('RGB'),float).copy();c[:4]=c[4]
  bg=np.median(c[8:40,60:90].reshape(-1,3),0)
  o=np.empty((655,760,3));o[:]=bg;xx=x0-290;w=c.shape[1]
  o[:,xx:xx+w]=c
  # feather the pasted side edges into the flat blue
  if w<760:
    o[:,xx-1:xx+3]=bg;o[:,xx+w-3:xx+w]=bg
  return o
def key(c):
  bg=np.median(c[8:40,5:60].reshape(-1,3),0)
  L=lambda q:q@np.array([.3,.59,.11])
  d=c[...,2]-(c[...,0]+c[...,1])/2;D=bg[2]-(bg[0]+bg[1])/2
  a=1-np.clip((d-3)/(D*.6-3),0,1)
  l=np.clip((np.abs(L(c)-L(bg))-9)/18,0,1)
  a=np.maximum(a,l)
  n,lb,st,_=cv2.connectedComponentsWithStats((a>.12).astype('uint8'),connectivity=8)
  a=np.where((st[:,4]>45)[lb]&(a>.12),a,0)
  fg=(c-(1-a[...,None])*bg)/np.maximum(a[...,None],.1);fg=fg.clip(0,255)
  lim=(fg[...,0]+fg[...,1])/2;blue=d>8
  g=L(fg)
  # edge pixels that still look blue get the brown of the ink line, at their own brightness
  k=np.clip((d-3)/18,0,1)[...,None]
  warm=np.stack([g*1.18,g*.98,g*.74],2)
  fg=fg*(1-k)+warm*k;fg[...,2]=np.minimum(fg[...,2],lim+6)
  h,w=a.shape;Y,X=np.mgrid[0:h,0:w];Y=Y+65;X=X+290
  a=a*np.where((X>585)&(X<712),1-np.clip((Y-572)/22,0,1),1)
  return np.dstack([fg.clip(0,255),a*255]).astype('uint8')
def tween(p,q,n):
  A,B=[cv2.cvtColor(x.astype('uint8'),cv2.COLOR_RGB2GRAY) for x in(p,q)]
  f=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);f.setFinestScale(1);f.setPatchSize(16)
  F=cv2.GaussianBlur(f.calc(A,B,None),(0,0),4);G=cv2.GaussianBlur(f.calc(B,A,None),(0,0),4)
  Y,X=np.mgrid[0:655,0:760].astype('float32');r=[]
  for i in range(1,n+1):
    t=i/(n+1);w=lambda im,fl,s:cv2.remap(im.astype('float32'),X-fl[...,0]*s,Y-fl[...,1]*s,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    a=w(p,F,t);b=w(q,G,1-t);k=float(np.clip((t-.35)/.3,0,1));r.append(a*(1-k)+b*k)
  return r
def go(z):
  i,c=z;Image.fromarray(key(c)).save(f'lay/{i:03d}.png')
if __name__=='__main__':
  L=[load(f'bal/{i:02d}.png',460) for i in range(44)];S=[load(f'staff/{i:02d}.png',290) for i in range(64)]
  T=L+S;print(len(T))
  with P() as e:list(e.map(go,enumerate(T)))
