# The hanging scroll at the bottom of the Today tab: art/home-hang-top.webp (cord, rod, silk and the
# peaks), home-hang-mid.webp (silk sides and paper, repeats downwards), home-hang-end.webp (the
# foothills, silk and the lower rod) and home-moon.webp. The paintings are washed out of
# art/home-scene.webp, so it is one place with the top of the page. Run: python3 tools/make-home-hang.py
import os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
OUT=os.path.dirname(os.path.abspath(__file__))+'/../art/'
W,Q=900,2
PAPER=np.array([233,213,166.]);INK=(43,29,20);SILK=np.array([146,84,42.]);SILK2=np.array([171,107,58.])
LEFT,RIGHT,EDGE=26,W-26,40        # the silk's outer edges and how wide it is beside the paper
CORD,ROD,BAND=58,34,44            # heights: cord, rod, silk above and below the painting
PEAKS,HILLS=276,330               # heights of the two paintings
rng=np.random.default_rng(8)
def soft(w,h,s,seed):
  r=np.random.default_rng(seed);a=(r.random((max(2,h//s)+2,max(2,w//s)+2))*255).astype('uint8')
  return np.asarray(Image.fromarray(a).resize((w,h),Image.BICUBIC)).astype(float)/255-.5
def silk(h):
  y,x=np.mgrid[0:h,0:W];r=np.hypot((x+(y//32%2)*16)%32-15.5,y%32-15.5)      # rows of small rings, 64 high to repeat
  ring=np.clip(2.1-abs(r-8),0,1)[...,None];c=SILK*(1-ring)+SILK2*ring
  return c*(1+((x+y)%4<2)[...,None]*.035)
def wash(box,h,fade,w):
  """a piece of the scene, faded into the paper"""
  a=np.asarray(Image.open(OUT+'home-scene.webp').convert('RGB').crop(box).resize((w,h),Image.LANCZOS)).astype(float)
  grey=a.mean(2,keepdims=True);a=grey+(a-grey)*.8;a=a*PAPER/247
  k=np.clip(fade(np.linspace(0,1,h)),0,1)[:,None,None]
  return PAPER*(1-k)+a*k
def lines(im,h,y0=0,y1=None,close=''):
  d=ImageDraw.Draw(im);y1=h if y1 is None else y1
  for x in (LEFT,RIGHT):d.line((x,y0,x,y1),fill=INK,width=4)
  a,b=LEFT+EDGE,RIGHT-EDGE
  t=y0+BAND if close=='top' else y0;e=y1-BAND if close=='end' else y1
  for x in (a,b):d.line((x,t,x,e),fill=INK,width=3)
  if close=='top':d.line((a,t,b,t),fill=INK,width=3)
  if close=='end':d.line((a,e,b,e),fill=INK,width=3)
def rod(im,y):
  big=Image.new('RGBA',(W*Q,ROD*Q));d=ImageDraw.Draw(big);q=Q
  d.rounded_rectangle((14*q,5*q,(W-14)*q,(ROD-5)*q),6*q,fill=(122,72,38),outline=INK,width=3*q)
  d.rectangle((40*q,9*q,(W-40)*q,13*q),fill=(160,102,58));d.rectangle((40*q,22*q,(W-40)*q,26*q),fill=(92,52,28))
  for s in (0,1):   # the knobs
    x0,x1=(3*q,34*q) if s==0 else ((W-34)*q,(W-3)*q)
    d.rounded_rectangle((x0,2*q,x1,(ROD-2)*q),9*q,fill=(94,50,26),outline=INK,width=3*q);d.rounded_rectangle((x0+7*q,7*q,x1-7*q,11*q),2*q,fill=(150,92,52))
  im.alpha_composite(big.resize((W,ROD),Image.LANCZOS),(0,y))
def sheet(h,paint=None,at=0,close=''):
  c=silk(h);a,b=LEFT+EDGE,RIGHT-EDGE
  y0,y1=(at,h) if close!='end' else (0,h-BAND)
  c[y0:y1,a:b]=PAPER
  if paint is not None:
    if close=='end':c[y1-paint.shape[0]:y1,a:b]=paint
    else:c[y0:y0+paint.shape[0],a:b]=paint
  alpha=np.zeros((h,W));alpha[:,LEFT:RIGHT]=255
  return Image.fromarray(np.dstack([np.clip(c,0,255),alpha]).astype('uint8'),'RGBA')
inner=RIGHT-LEFT-2*EDGE
# top
body=sheet(BAND+PEAKS,wash((60,90,1130,90+int(1070*PEAKS/inner)),PEAKS,lambda t:1.1-1.5*np.clip((t-.42)/.5,0,1),inner),BAND,'top');lines(body,body.height,close='top')
top=Image.new('RGBA',(W,CORD+ROD-6+body.height));top.alpha_composite(body,(0,CORD+ROD-6))
big=Image.new('RGBA',(W*Q,(CORD+10)*Q));d=ImageDraw.Draw(big)
for col,w in ((INK,11),((184,116,58),6)):
  for x in (190,W-190):d.line((W/2*Q,8*Q,x*Q,(CORD+8)*Q),fill=col,width=w*Q)
d.ellipse(((W/2-9)*Q,1*Q,(W/2+9)*Q,19*Q),fill=(94,50,26),outline=INK,width=3*Q)
top.alpha_composite(big.resize((W,CORD+10),Image.LANCZOS));rod(top,CORD);top.save(OUT+'home-hang-top.webp',quality=86)
# middle
mid=sheet(64);lines(mid,64);mid.save(OUT+'home-hang-mid.webp',quality=90)
# end: its silk rows start where the middle's stop
body=sheet(HILLS+BAND,wash((0,640,1170,640+int(1170*HILLS/inner)),HILLS,lambda t:np.clip((t-.12)/.6,0,1)**1.2,inner),0,'end');lines(body,body.height,close='end')
end=Image.new('RGBA',(W,body.height+ROD-6));end.alpha_composite(body);rod(end,body.height-6);end.save(OUT+'home-hang-end.webp',quality=86)
# the moon for Sleep: thin brown line, two flat tones, a small cloud
S=96*4;m=Image.new('RGBA',(S,S));d=ImageDraw.Draw(m)
full=Image.new('L',(S,S),0);ImageDraw.Draw(full).ellipse((60,30,320,290),fill=255);bite=Image.new('L',(S,S),0);ImageDraw.Draw(bite).ellipse((140,4,366,230),fill=255)
moon=np.asarray(full).astype(int)*(255-np.asarray(bite).astype(int))//255
line=Image.fromarray(moon.astype('uint8')).filter(ImageFilter.MaxFilter(13));m.paste(INK,(0,0),line);m.paste((240,212,142),(0,0),Image.fromarray(moon.astype('uint8')))
low=np.zeros((S,S),int);low[215:]=1;m.paste((214,172,98),(0,0),Image.fromarray((moon*low).astype('uint8')))
cloud=[(96,262,190,340),(150,226,262,340),(228,256,330,340)]
for g,col in ((7,INK),(0,(206,222,208))):
  for a in cloud:d.ellipse((a[0]-g,a[1]-g,a[2]+g,a[3]+g),fill=col)
  d.rounded_rectangle((110-g,300-g,316+g,340+g),20,fill=col)
m.resize((96,96),Image.LANCZOS).save(OUT+'home-moon.webp',quality=92)
