# Cuts the Jade Lion (Flow, 2026-12-31) into art/mob-jade-lion.webp and packs his cave into art/lion-hall.webp.
# python3 tools/cut-jade-lion.py FOLDER    (project files, wukong/jade-lion-room/art-src: lion-sheet.png, lion-sheet-2.png, room.png)
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC=sys.argv[1]+'/'
CELL,FOOT=(440,366),344          # one cell, and where his paws stand in it
# Rows of the sheet, as (sheet, pose). Poses count left to right, top row first. The rows are named in mob-anim.js.
ROWS=[[(0,0),(1,7),(0,7),(1,5)],  # standing, sitting as a statue, bowing, roaring
 [(1,5),(0,1),(0,2),(0,3)],       # charge: roar, crouch, gallop, skid
 [(0,1),(0,4),(1,6),(0,3)],       # slam: crouch, rear up, land, rise
 [(0,5),(0,5),(0,6),(0,0)],       # claws: paw back, paw back, swipe, stand
 [(1,0),(1,1),(1,2),(1,3)],       # walking
 [(1,4),(1,4),(0,7),(0,3)]]       # hurt, hurt, stunned
def poses(name):
 a=np.asarray(Image.open(SRC+name).convert('RGB')).astype(float);h,w,_=a.shape
 bg=np.median(np.concatenate([a[8:20,40:-40].reshape(-1,3),a[-20:-8,40:-40].reshape(-1,3)]),0)
 pink=a[:,:,0]-a[:,:,1]                                    # the backdrop is far redder than green, he never is
 full=np.median(pink[10:20,40:-40])
 k=np.clip((pink-6)/(full*.86-6),0,1)                      # share of backdrop in each pixel
 k=np.minimum(k,a.mean(2)/bg.mean())                       # a dark pixel is his outline, however pink the picture made it
 near=(np.abs(a-bg).sum(2)<70)&(a[:,:,2]>a[:,:,1]+14)      # his amber eyes are never backdrop
 sure=nd.binary_opening(near,iterations=1)|(near&nd.binary_dilation(nd.binary_opening(near,iterations=1),iterations=2))
 edge=nd.binary_dilation(sure,iterations=4)
 alpha=np.where(sure,0,np.where(edge,1-k,1))
 alpha[:9]=alpha[-9:]=0;alpha[:,:9]=alpha[:,-9:]=0
 f=np.where(alpha[...,None]>.05,(a-(1-alpha[...,None])*bg)/np.maximum(alpha[...,None],.05),0)
 # Whatever pink is left on the rim takes the brown of the line.
 rim=edge&(alpha>0)&(f[:,:,0]>f[:,:,1]+14);f[rim]=np.minimum(f[rim],np.array([46,36,26]))
 # The cut thins his line, so a hair of the same dark brown goes under him.
 under=np.clip(nd.gaussian_filter(nd.maximum_filter(alpha,3),.7)*1.15,0,1);whole=alpha+under*(1-alpha)
 f=(f*alpha[...,None]+np.array([43,29,20])*(under*(1-alpha))[...,None])/np.maximum(whole,.01)[...,None];alpha=whole
 lab,n=nd.label(alpha>.4);size=nd.sum(np.ones_like(lab),lab,range(1,n+1))
 big=[i+1 for i in np.argsort(size)[::-1][:8]];out={}
 for i in big:
  m=nd.binary_dilation(lab==i,iterations=2);ys,xs=np.where(lab==i);col=int(xs.mean()//(w/4));row=int(ys.mean()>h/2)
  y0,y1,x0,x1=ys.min()-2,ys.max()+3,xs.min()-2,xs.max()+3
  rgba=np.dstack([np.clip(f,0,255),alpha*255*m])[y0:y1,x0:x1].astype('uint8');mx=xs.mean()-x0
  out[row*4+col]=(rgba,mx)
 return out
P=[poses('lion-sheet.png'),poses('lion-sheet-2.png')]
print([sorted(p) for p in P],'standing',P[0][0][0].shape)
# In the first step of his walk his eyes were shut: he gets those of the third.
sheet=Image.new('RGBA',(CELL[0]*4,CELL[1]*len(ROWS)))
for r,row in enumerate(ROWS):
 for q,(s,i) in enumerate(row):
  a,mx=P[s][i];im=Image.fromarray(a);x=int(round(CELL[0]/2-mx));x=max(0,min(CELL[0]-im.width,x))
  sheet.paste(im,(q*CELL[0]+x,r*CELL[1]+FOOT-im.height),im)
def eyes(box,frm,to):                                      # box round the eyes, the same spot on both heads
 w,h=box;yy,xx=np.mgrid[0:2*h,0:2*w];soft=np.clip((1-((xx-w)/w)**2-((yy-h)/h)**2)*3,0,1)
 part=sheet.crop((frm[0]-w,frm[1]-h,frm[0]+w,frm[1]+h));part.putalpha(Image.fromarray((np.asarray(part)[:,:,3]*soft).astype('uint8')))
 sheet.alpha_composite(part,(to[0]-w,to[1]-h))
eyes((40,20),(880+342,4*366+150),(334,4*366+137))
sheet.save('art/mob-jade-lion.webp',quality=90,method=6)
Image.open(SRC+'room.png').convert('RGB').save('art/lion-hall.webp',quality=86,method=6)
