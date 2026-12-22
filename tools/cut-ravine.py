# Cuts Hayden's Misty Ravine art into game sheets. Usage: python3 -I cut.py SRC_DIR GAME_DIR
import sys,json,os
from PIL import Image,ImageFilter,ImageDraw,ImageChops
import numpy as np
U,G=sys.argv[1],sys.argv[2]
def op(n):return Image.open(os.path.join(U,n)).convert('RGBA')
def clean(im,t=20):
  a=im.getchannel('A').point(lambda v:0 if v<t else v);im=im.copy();im.putalpha(a);return im
def prem(im,size,sharp=0):
  a=np.asarray(im).astype(np.float32);a[...,:3]*=a[...,3:]/255
  p=Image.fromarray(a.clip(0,255).astype('uint8'),'RGBA').resize(size,Image.LANCZOS)
  b=np.asarray(p).astype(np.float32);al=np.maximum(b[...,3:],1);b[...,:3]=(b[...,:3]*255/al).clip(0,255)
  o=Image.fromarray(b.astype('uint8'),'RGBA')
  if sharp:
    s=o.convert('RGB').filter(ImageFilter.UnsharpMask(1.6,sharp,2)).convert('RGBA');s.putalpha(o.getchannel('A'));o=s
  return o
def bbox(im):return im.getchannel('A').point(lambda v:255 if v>60 else 0).getbbox()
CW,CH,AX,AY=440,330,220,300
def cell(im,foot,scale,rot=0,dx=0,dy=0,sx=1,sy=1,sharp=0):
  w,h=im.size;im=prem(im,(round(w*scale*sx),round(h*scale*sy)),sharp)
  fx,fy=foot[0]*scale*sx,foot[1]*scale*sy
  c=Image.new('RGBA',(CW,CH));c.alpha_composite(im,(0,0)) if False else None
  big=Image.new('RGBA',(CW*2,CH*2));big.paste(im,(round(CW/2+AX-fx),round(CH/2+AY-fy)))
  if rot:big=big.rotate(rot,Image.BICUBIC,center=(CW/2+AX,CH/2+AY))
  return big.crop((round(CW/2-dx),round(CH/2-dy),round(CW/2-dx)+CW,round(CH/2-dy)+CH))
sheet=Image.new('RGBA',(CW*4,CH*4))
# wolf: 4 real frames; feet from sole line
wolf=clean(op('b69246da-Gemini_Generated_Image_96f56ba7.png'),26)
W=wolf.width//4
feet=[]
xs=[(0,1000),(1100,1930),(2090,3110),(3140,4096)]
sc=190/830
for i,(a,b) in enumerate(xs):
  f=wolf.crop((a,0,b,1024));bb=bbox(f)
  # sole centre: alpha centroid near the bottom
  al=np.asarray(f.getchannel('A'))>120;y1=bb[3];rows=al[y1-150:y1];cx=np.where(rows.any(0))[0];mid=(cx.min()+cx.max())/2
  print('wolf',i,bb,mid,y1)
  sheet.paste(cell(f,(mid,y1-14),sc),(i*CW,0))
line=clean(op('05e0cc6c-image.png'),20);F=8
# single poses: idle, wind-up, strike, hit are posed copies
for r,(name,a,b,H) in enumerate([('bell',150,250,200),('brute',265,375,195),('keeper',385,512,250)],1):
  f=line.crop((a*F,0,b*F,1024));bb=bbox(f);f=f.crop((bb[0]-1 if bb[0] else 0,max(0,bb[1]-1),bb[2]+1,min(1024,bb[3]+1)));bb=bbox(f)
  if name!='brute':f=f.transpose(Image.FLIP_LEFT_RIGHT);bb=bbox(f)
  s=H/(bb[3]-bb[1]);al=np.asarray(f.getchannel('A'))>120;rows=al[bb[3]-14*F:bb[3]];cx=np.where(rows.any(0))[0];mid=(cx.min()+cx.max())/2
  print(name,f.size,bb,s,mid)
  # The bell-bearer, brute and gatekeeper face left or front in the art; +face = right in the game.
  foot=(mid,bb[3]-2*F)
  poses=[dict(),dict(rot=9,sx=.98,sy=1.03,dx=-6),dict(rot=-13,sx=1.07,sy=.94,dx=16),dict(rot=15,sx=1.0,sy=.95,dx=-12)]
  for i,p in enumerate(poses):sheet.paste(cell(f,foot,s,sharp=30,**p),(i*CW,r*CH))
# Dark figures vanish on the wet mud: lift the mid tones and add a dark ink line with a pale rim.
A=sheet.getchannel('A');solid=A.point(lambda v:255 if v>110 else 0)
rgb=sheet.convert('RGB').point(lambda v:min(255,round(255*(v/255)**.72)));lift=rgb.convert('RGBA');lift.putalpha(A)
rim=Image.new('RGBA',sheet.size,(238,222,178,0));rim.putalpha(solid.filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(1.6)).point(lambda v:round(v*.85)))
ink=Image.new('RGBA',sheet.size,(20,16,18,0));ink.putalpha(solid.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.8)))
rim.alpha_composite(ink);rim.alpha_composite(lift);sheet=rim
sheet.save(G+'/art/ravine-mobs.webp',quality=88,method=6)
# props
P={}
Q=2496/512;K=.75
def grab(im,box):
  q=im.crop(tuple(round(v*Q) for v in box));return q.crop(q.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox())
a=clean(op('b588ce06-image.png'),14);b=clean(op('d6f13bb9-image.png'),14)
P['cave']=grab(a,(0,0,260,172));P['arch']=grab(a,(262,172,512,341));P['stele']=grab(a,(30,175,217,341))
# The brazier hides the lantern's left foot, so mirror its clean right half.
l=a.crop((round(865*1.0504),round(1050*1.0504),round(995*1.0504),round(1425*1.0504)));m=Image.new('RGBA',(l.width*2,l.height));m.paste(l,(l.width,0));m.paste(l.transpose(Image.FLIP_LEFT_RIGHT),(0,0));P['lantern']=m.crop(m.getchannel('A').getbbox())
P['cliff']=grab(b,(0,0,250,172));P['barricade']=grab(b,(256,0,512,172));P['bridge']=grab(b,(0,185,256,341));P['shrine']=grab(b,(305,172,512,341))
# Walls are darker and bluer than the floor, with a pale top edge and an ink outline, so they read as walls.
def wall(im):
  im=im.copy();a=np.asarray(im).astype(np.float32);rgb,al=a[...,:3],a[...,3]
  grey=rgb.mean(-1,keepdims=True);rgb=(grey*.55+rgb*.45)*np.array([.50,.66,.84])
  up=np.clip(al-np.roll(np.asarray(im.getchannel('A').filter(ImageFilter.GaussianBlur(3))).astype(np.float32),14,0),0,255)/255
  rgb=rgb+up[...,None]*np.array([95,120,130]);a[...,:3]=rgb.clip(0,255)
  body=Image.fromarray(a.astype('uint8'),'RGBA');o=Image.new('RGBA',(im.width+16,im.height+16));m=Image.new('L',o.size);m.paste(im.getchannel('A'),(8,8))
  ink=Image.new('RGBA',o.size,(7,12,18,0));ink.putalpha(m.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1.5)));o.alpha_composite(ink);o.alpha_composite(body,(8,8));return o
P['cliff']=wall(P['cliff'])
x=y=h=0;rects={};S=Image.new('RGBA',(2000,2600));mw=0
for k,v in P.items():
  v=prem(v,(round(v.width*K),round(v.height*K)))
  if x+v.width>2000:x=0;y+=h+6;h=0
  S.paste(v,(x,y));rects[k]=[x,y,v.width,v.height];x+=v.width+6;h=max(h,v.height);mw=max(mw,x)
S.crop((0,0,mw,y+h)).save(G+'/art/ravine-props.webp',quality=86,method=6)
print(json.dumps(rects),(mw,y+h))
op('661da210-image.jpg').convert('RGB').resize((860,860),Image.LANCZOS).save(G+'/art/ravine-ground.webp',quality=82,method=6)
op('89ecedd6-image.jpg').convert('RGB').resize((1100,732),Image.LANCZOS).save(G+'/art/ravine-scene.webp',quality=80,method=6)
op('f8ecb599-image.jpg').convert('RGB').resize((1512,2688),Image.LANCZOS).save(G+'/art/loading/ravine.webp',quality=82,method=6)
# progress fill (gold) and an ember tip for the dragon bar
W,H=600,50;yy,xx=np.mgrid[0:H,0:W].astype(np.float32);t=yy/H;n=.5+.5*np.sin(xx*.021+np.sin(yy*.16+xx*.008)*2)
c=np.stack([232+20*n-90*abs(t-.42),168+46*n-120*abs(t-.42),62+50*n-70*abs(t-.42),np.full_like(xx,255)],-1)
R=60;by,bx=np.mgrid[0:R,0:R].astype(np.float32);q=np.hypot(bx-R/2,by-R/2)/(R/2)
o=np.stack([np.full_like(q,255),240-70*q,190-150*q,255*np.clip(1-q,0,1)**.8*np.where(q<.42,1.6,1)],-1)
B=Image.new('RGBA',(W,H+2+R));B.paste(Image.fromarray(c.clip(0,255).astype('uint8'),'RGBA'),(0,0));B.paste(Image.fromarray(o.clip(0,255).astype('uint8'),'RGBA'),(0,H+2));B.save(G+'/art/loading/ravine-bar.webp',quality=90)
