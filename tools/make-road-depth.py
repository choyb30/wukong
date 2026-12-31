#!/usr/bin/env python3
"""Cuts the near parts out of the two Spirit Road paintings, so they can move more than the rest when the phone is tilted.
From art/spirit-road/dusk.webp and lake.webp come NAME-near.webp (the near cliffs, pine and rocks, already faded at top and bottom
like `.land::before` in home-ui-v2.js) and NAME-back.webp (the painting with a thin band behind their edges filled in).
The paintings themselves stay as they are. Needs: pip install opencv-python-headless numpy pillow. Run: python3 tools/make-road-depth.py"""
import cv2, numpy as np
from PIL import Image
BAND=17        # how far behind an edge the painting is filled in, in points of the painting (tilt moves the near layer about 6 of a phone's 390)
# Rough outlines in percent of the painting (x, y); the cut itself follows the ink. soft = from which height to where the shape fades into the mist
NEAR={'dusk':[dict(p=[(-2,-2),(20.8,-2),(21,20),(21.6,42),(21,56),(-2,57)],soft=(27,41)),
              dict(p=[(80,-2),(102,-2),(102,57),(87.5,56),(87.5,33),(84,28),(81,20)],soft=(33,52)),
              dict(p=[(102,75.5),(98,74),(92,71.2),(86,71.6),(85.5,76),(80,79),(76.5,84.5),(77.5,86.5),(88,86.5),(87,92),(77,94),(72,101),(102,102)],soft=None)],
      'lake':[dict(p=[(-2,-2),(102,-2),(102,45),(90,44),(89,24),(84,12.5),(75,11),(72,14.5),(66,17),(62,11),(50,6),(38,3),(35,9),(31,6),(24,4),(19,13),(16,30),(15.5,53),(-2,53)],soft=(28,41))]}
for name,shapes in NEAR.items():
    pic=cv2.cvtColor(np.array(Image.open(f'art/spirit-road/{name}.webp').convert('RGB')),cv2.COLOR_RGB2BGR);h,w=pic.shape[:2]
    alpha=np.zeros((h,w),np.float32);ys=np.arange(h)[:,None]/h*100
    for s in shapes:
        poly=np.zeros((h,w),np.uint8);cv2.fillPoly(poly,[np.array([(x*w/100,y*h/100) for x,y in s['p']],np.int32)],1)
        k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(31,31));sure=cv2.erode(poly,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)),borderValue=1)
        m=np.full((h,w),cv2.GC_BGD,np.uint8);m[cv2.dilate(poly,k)>0]=cv2.GC_PR_BGD;m[poly>0]=cv2.GC_PR_FGD
        grey=cv2.GaussianBlur(cv2.cvtColor(pic,cv2.COLOR_BGR2GRAY),(0,0),4);m[(sure>0)&(grey<np.median(grey[sure>0])+8)]=cv2.GC_FGD
        cv2.grabCut(pic,m,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK)
        a=((m==1)|(m==3)).astype(np.uint8);a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
        n,lab,st,_=cv2.connectedComponentsWithStats(a);
        for i in range(1,n):
            if st[i,4]<2500:a[lab==i]=0
        a=cv2.GaussianBlur(a.astype(np.float32),(0,0),1.1)
        if s['soft']:a=a*np.clip((s['soft'][1]-ys)/(s['soft'][1]-s['soft'][0]),0,1)
        alpha=np.maximum(alpha,a)
    hard=(alpha>.12).astype(np.uint8);inside=cv2.erode(hard,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*BAND+1,)*2),borderValue=1)
    n,lab,st,_=cv2.connectedComponentsWithStats(inside)
    for i in range(1,n):
        if st[i,4]<6000:inside[lab==i]=0      # no crumbs of the pine left behind
    fill=cv2.dilate(hard,np.ones((5,5),np.uint8))-inside
    small=cv2.resize(pic,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA);out=cv2.dilate(hard,np.ones((5,5),np.uint8))   # fill from the outside only
    core=cv2.resize(out,(small.shape[1],small.shape[0]),interpolation=cv2.INTER_NEAREST)
    # push the colours of the outside inwards, softly
    f=small.astype(np.float32);k=(1-core).astype(np.float32);acc=f*k[...,None];wt=k.copy();res=f.copy();done=k>0
    for r in (2,4,8,16,32,64):
        b=cv2.GaussianBlur(acc,(0,0),r);ww=cv2.GaussianBlur(wt,(0,0),r);new=(~done)&(ww>.04);res[new]=(b/np.maximum(ww,1e-4)[...,None])[new];done|=new
    res=cv2.resize(cv2.GaussianBlur(res,(0,0),1.5),(w,h),interpolation=cv2.INTER_CUBIC)
    mix=cv2.GaussianBlur(fill.astype(np.float32),(0,0),1.6)[...,None];mix=np.maximum(mix,(cv2.erode(fill,np.ones((3,3),np.uint8)))[...,None])
    back=np.clip(pic*(1-mix)+res*mix,0,255).astype(np.uint8)
    y=ys/100;fade=np.where(y<.10,y/.10,np.where(y<.79,1,np.where(y<.88,1-(y-.79)/.09*.14,.86*(1-(y-.88)/.12))))
    A=(np.clip(alpha*fade,0,1)*255).astype(np.uint8)
    Image.fromarray(np.dstack([cv2.cvtColor(pic,cv2.COLOR_BGR2RGB),A])).save(f'art/spirit-road/{name}-near.webp',quality=80,method=6)
    Image.fromarray(cv2.cvtColor(back,cv2.COLOR_BGR2RGB)).save(f'art/spirit-road/{name}-back.webp',quality=82,method=6)
