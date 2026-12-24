# Repaints the three Little Monkey faces as the pale Young Monkey (cream fur, pink blossom) and adds them to art/story-faces.webp.
# python3 -I tools/cut-pale-faces.py art/story-faces.webp out.webp  (needs scipy, matplotlib). Run once on the old sheet; it is already in the game.
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
from matplotlib.colors import rgb_to_hsv
src,out=sys.argv[1:3]
S=Image.open(src).convert('RGBA')
K={'pale_happy':(1083,2280,475,440),'pale_scared':(0,2744,324,440),'pale':(328,2744,340,440)}
# blossom from the elder's staff
_f=np.array(S.crop((1004,2324,1064,2382))).astype(float);_yy,_xx=np.mgrid[:58,:60];_h=rgb_to_hsv(_f[...,:3]/255)
# keep the pink petals and their outline, drop the twig
_p=((_h[...,2]>.75)&((_h[...,0]>.9)|(_h[...,0]<.03)))&(np.hypot(_xx-30,_yy-29)<27)&(_xx<50)
_p=nd.binary_dilation(nd.binary_fill_holes(nd.binary_closing(_p,iterations=2)),iterations=1)
_f[...,3]*=nd.gaussian_filter(_p.astype(float),.6);fl=Image.fromarray(_f.astype('uint8'),'RGBA')
def pale(b):
 x,y,w,h=b;im=np.array(S.crop((x,y,x+w,y+h))).astype(float)/255;rgb=im[...,:3];H=rgb_to_hsv(rgb);h_,s,v=H[...,0]*360,H[...,1],H[...,2]
 leaf=nd.binary_dilation((h_>55)&(h_<150)&(s>.3)&(im[...,3]>.3),iterations=3)
 leaf_lab,n=nd.label(leaf)
 if n:
  big=np.argmax(np.bincount(leaf_lab.ravel())[1:])+1;leaf=leaf_lab==big
 # fur: orange-brown and not bright skin
 m=np.clip((s-.42)/.16,0,1)*np.clip((h_-9)/6,0,1)*np.clip((45-h_)/6,0,1)
 L=rgb@[.3,.59,.11]
 t=np.clip((L-.13)/(.56-.13),0,1)**.62
 lo,mid,hi=np.array([.30,.19,.13]),np.array([.80,.68,.53]),np.array([.99,.94,.83])
 q=t[...,None];new=np.where(q<.55,lo+(mid-lo)*q/.55,mid+(hi-mid)*(q-.55)/.45)
 m=nd.gaussian_filter(m,.7)[...,None]
 o=rgb*(1-m)+new*m
 im2=np.dstack([o,im[...,3]])
 return Image.fromarray((np.clip(im2,0,1)*255).astype('uint8'),'RGBA'),leaf
P={}
for n,b in K.items():
 im,leaf=pale(b);ys,xs=np.where(leaf);print(n,xs.min(),xs.max(),ys.min(),ys.max());P[n]=(im,(xs.min(),ys.min(),xs.max(),ys.max()))

 q=fl.resize((116,112),Image.LANCZOS);at=(int((xs.min()+xs.max())/2-64),int((ys.min()+ys.max())/2-46));im.alpha_composite(q,(min(at[0],im.width-116),max(0,at[1])));P[n]=(im,0)

at={'pale_happy':(495,3812),'pale_scared':(974,3812),'pale':(1302,3812)}
for n,(x,y) in at.items():S.paste(P[n][0],(x,y))
S.save(out,quality=92,method=6)
