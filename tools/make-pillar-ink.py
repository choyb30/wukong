# Makes art/pillar-body.webp, pillar-mind.webp, pillar-spirit.webp: the characters for body, mind and spirit
# in brush ink (Hayden, 2026-12-26), with hairs that run dry where the brush leaves the wood.
# Brush font: Ma Shan Zheng (free, OFL), from npm pack @fontsource/ma-shan-zheng, its
# chinese-simplified-400 file saved as a .ttf. Run: python3 tools/make-pillar-ink.py FONT.ttf
import os,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont
OUT=os.path.dirname(os.path.abspath(__file__))+'/../art/'
INK=(43,29,20);SIZE=168;S=900
# character, then where the brush leaves: x, y (0 to 1 of the character) and how far the dry hairs reach
WORDS={'body':('身',[(0,.97,.34),(1,.62,.2)]),'mind':('心',[]),'spirit':('神',[(.64,1,.3),(0,.8,.24)])}
def noise(seed,blur,shape=(S,S)):
  a=np.random.default_rng(seed).random(shape).astype(np.float32)
  a=np.asarray(Image.fromarray((a*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur)),np.float32);return (a-a.mean())/a.std()
for i,(name,(word,ends)) in enumerate(WORDS.items()):
  im=Image.new('L',(S,S));ImageDraw.Draw(im).text((S/2,S/2),word,font=ImageFont.truetype(sys.argv[1],690),fill=255,anchor='mm',stroke_width=5,stroke_fill=255)
  m=np.asarray(im.filter(ImageFilter.GaussianBlur(2.5)),np.float32)/255
  m=np.clip((m+noise(i,3)*.07-.5)*5+.5,0,1)
  y,x=np.where(m>.5);x0,x1,y0,y1=x.min(),x.max(),y.min(),y.max();yy,xx=np.mgrid[0:S,0:S]
  # hairs: streaks along each last stroke, from its end back towards the middle
  for k,(ex,ey,far) in enumerate(ends):
    px,py=x0+ex*(x1-x0),y0+ey*(y1-y0);tx,ty={0:(.80,-.60)}.get(k if name=='body' else 9,None) or ((x0+x1)/2-px,(y0+y1)/2-py)
    if name=='spirit' and k==0:tx,ty=0,-1
    n=(tx*tx+ty*ty)**.5;tx/=n;ty/=n
    along=(xx-px)*tx+(yy-py)*ty;across=(xx-px)*ty-(yy-py)*tx
    line=np.interp(across,np.arange(-200,200,7),np.random.default_rng(i*9+k).random(58))
    near=np.clip(1-np.hypot(along,across)/(far*S*.75),0,1)
    m*=1-np.clip((line+noise(i+5,5)*.05-1+near*1.15)*7,0,1)*(near>0)
  m=m[y0-4:y1+5,x0-4:x1+5];h,w=m.shape;k=SIZE*.98/max(h,w)
  q=Image.fromarray((m*255).astype(np.uint8)).resize((round(w*k),round(h*k)),Image.LANCZOS)
  a=Image.new('L',(SIZE,SIZE));a.paste(q,((SIZE-q.width)//2,(SIZE-q.height)//2))
  o=Image.new('RGBA',(SIZE,SIZE),INK+(0,));o.putalpha(a);o.save(OUT+'pillar-'+name+'.webp',lossless=True)
