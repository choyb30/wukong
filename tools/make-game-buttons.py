# Makes the buttons of the game screen: art/btn-stamps.webp (red seals in a row: map, wind,
# menu, pause), art/btn-tag.webp (bamboo for words, stretched by its ends) and art/btn-tile.webp
# (bamboo square behind the pinned Satchel item). Run: python3 tools/make-game-buttons.py
import os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__));OUT=HERE+'/../art/'
RED,CREAM=(179,38,30),(243,226,190)
SIZE=126                      # one stamp, about three times its size on the screen
ICONS=('map','wind','menu','pause')

# ---- bamboo, with the brush of the Home Screen
src=open(HERE+'/make-home-screen.py').read()
exec(src[src.index('INK='):src.index('for i in range(5):slat')])
def tag(w,h,seed,name,joint=True):
  global W
  W=w
  r=np.random.default_rng(seed);im=Image.new('RGBA',(w*Q,h*Q));d=ImageDraw.Draw(im)
  x=np.arange(6*Q,(w-6)*Q,4);n=len(x);e=np.minimum(np.arange(n),np.arange(n)[::-1])
  k=np.clip(1-e/9,0,1)**2*16*Q
  top=5*Q+wob(r,n,1.3*Q,30)+k;bot=(h-5)*Q+wob(r,n,1.3*Q,30)-k
  sh=list(zip(x,top))+list(zip(x[::-1],bot[::-1]));d.polygon(sh,fill=BASE);m=np.asarray(im.getchannel('A'))
  o=Image.new('RGBA',im.size);p=ImageDraw.Draw(o)
  p.polygon(list(zip(x,h*Q*.78+wob(r,n,2*Q,50)))+[(w*Q,h*Q),(0,h*Q)],fill=SHADE)
  p.polygon(list(zip(x,h*Q*.17+wob(r,n,1*Q,50)))+[(w*Q,0),(0,0)],fill=LIGHT)
  if joint:
    ys=np.arange(0,h*Q,2);c=26*Q+5*Q*np.sin(np.linspace(0,np.pi,len(ys)))
    p.polygon(list(zip(c+2*Q,ys))+list(zip(c[::-1]+10*Q,ys[::-1])),fill=SHADE);stroke(p,list(zip(c,ys)),3.4*Q,(112,72,36))
  o.putalpha(Image.fromarray(np.minimum(np.asarray(o.getchannel('A')),m)));im.alpha_composite(o)
  ImageDraw.Draw(im).line(sh+[sh[0]],fill=(43,29,20),width=int(7*Q),joint='curve')
  im.resize((w,h),Image.LANCZOS).save(OUT+name,quality=88)

# ---- stamps
def noise(r,w,h,s):
  a=(r.random((max(2,h//s)+2,max(2,w//s)+2))*255).astype('uint8')
  return np.asarray(Image.fromarray(a).resize((w,h),Image.BICUBIC)).astype(float)/255-.5
def icon(kind,S):
  m=Image.new('L',(S,S),0);d=ImageDraw.Draw(m);u=S/24
  def line(p,w):
    d.line([(x*u,y*u) for x,y in p],fill=255,width=int(w*u),joint='curve')
    for x,y in (p[0],p[-1]):d.ellipse((x*u-w*u/2,y*u-w*u/2,x*u+w*u/2,y*u+w*u/2),fill=255)
  def curl(x,y,s,a,b):return [(x+s*np.cos(t),y+s*np.sin(t)) for t in np.linspace(a,b,20)]
  if kind=='map':
    line([(4,7),(9.3,5),(14.7,7),(20,5),(20,17),(14.7,19),(9.3,17),(4,19),(4,7)],2)
    line([(9.3,5),(9.3,17)],2);line([(14.7,7),(14.7,19)],2)
  if kind=='wind':
    line([(4,9.5),(12.5,9.5)]+curl(12.5,6.8,2.7,np.pi/2,-np.pi*.9),2.2)
    line([(4,13)]+curl(16,15.8,2.8,-np.pi/2,np.pi*.9),2.2);line([(4,16.5),(9.5,16.5)],2.2)
  if kind=='menu':
    for y in (7.5,12,16.5):line([(6,y),(18,y)],2.4)
  if kind=='pause':
    for x in (9,15):line([(x,7),(x,17)],3)
  return m
def stamp(kind,seed):
  n=SIZE;r=np.random.default_rng(seed);m=Image.new('L',(n,n),0);d=ImageDraw.Draw(m)
  d.rounded_rectangle((6,6,n-6,n-6),18,fill=255);d.rounded_rectangle((15,15,n-15,n-15),11,outline=0,width=5)
  s=int(n*.72);m.paste(0,((n-s)//2,)*2,icon(kind,s*3).resize((s,s),Image.LANCZOS))
  a=np.asarray(m.filter(ImageFilter.GaussianBlur(1.6))).astype(float)/255+noise(r,n,n,7)*.42+noise(r,n,n,2)*.16
  a=np.clip((a-.45)*7,0,1)[...,None]
  paper=Image.new('L',(n,n),0);ImageDraw.Draw(paper).rounded_rectangle((5,5,n-5,n-5),19,fill=255)
  red=np.array(RED)*(1+noise(r,n,n,30)[...,None]*.22);rgb=np.array(CREAM)+(red-np.array(CREAM))*a
  return Image.fromarray(np.dstack([np.clip(rgb,0,255),np.asarray(paper.filter(ImageFilter.GaussianBlur(1)))]).astype('uint8'),'RGBA')
tag(300,108,3,'btn-tag.webp');tag(120,120,5,'btn-tile.webp',False)
row=Image.new('RGBA',(SIZE*len(ICONS),SIZE))
for i,k in enumerate(ICONS):row.paste(stamp(k,i+4),(i*SIZE,0))
row.save(OUT+'btn-stamps.webp',quality=90)
