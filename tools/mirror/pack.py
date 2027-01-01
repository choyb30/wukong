# Packs Hayden's own drawing of the Six-Eared Macaque (2027-01-01) and the fight poses painted from it into the pictures of mirror.js and the duel.
# python3 tools/mirror/pack.py   reads tools/art-src/macaque/, writes art/mirror/*.webp and art/mob-mirror.webp
import os,json
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
here=os.path.dirname(os.path.abspath(__file__));root=os.path.join(here,'../..');src=os.path.join(root,'tools/art-src/macaque');out=os.path.join(root,'art/mirror')
draw=Image.open(src+'/drawing.webp').convert('RGBA')      # 1000 wide, cut out, not redrawn
H=700;W=round(draw.width*H/draw.height);FOOT=(.59,.975);BODY=671;k=H/draw.height
whole=draw.resize((W,H),Image.LANCZOS);print('W,H',W,H)
# the tail on its own layer, so it can flick. It starts under the rags
m=Image.new('L',draw.size,0);d=ImageDraw.Draw(m);w,h=draw.size
d.polygon([(x*w,y*h) for x,y in [(.655,.60),(.70,.618),(.735,.625),(.76,.55),(.70,.44),(.70,.27),(1.01,.27),(1.01,.80),(.86,.755),(.73,.735),(.685,.69)]],fill=255)
M=np.array(m.filter(ImageFilter.GaussianBlur(1.2)))/255.;a=np.array(draw).astype(float)
t=a.copy();t[...,3]*=M;b=a.copy();x=np.mgrid[0:h,0:w][1];b[...,3]*=1-M*np.clip((x-.74*w)/3,0,1)   # the root stays on him, the tail turns there
for n,i in (('body',b),('tail',t)):Image.fromarray(i.astype('uint8'),'RGBA').resize((W,H),Image.LANCZOS).save(out+'/%s.webp'%n,quality=90)
# third missed day: behind the plants on the right
for area,(x,y,tall,kind,head) in json.load(open(here+'/near.json')).items():
 p=Image.open(os.path.join(root,'art/home-ui/mountain_extended.jpg' if area=='foothills' else 'art/home-scene-%s.webp'%area)).convert('RGB');P=p.width
 q=tall/100*P/BODY;f=whole.resize((round(W*q),round(H*q)),Image.LANCZOS);X=round(x/100*P-FOOT[0]*f.width);Y=round(y/100*P-FOOT[1]*f.height)
 c=np.array(p.crop((X,Y,X+f.width,Y+f.height))).astype(float);l=c.mean(2)
 fg={'dark':l<118,'pink':(c[...,0]-c[...,1]>22)|(l<105),'none':l<0}[kind]
 g=np.array(Image.fromarray((fg*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.7)))/255
 e=Image.new('L',f.size,0);ImageDraw.Draw(e).ellipse((105*q,15*q,280*q,190*q),fill=255);e=np.array(e.filter(ImageFilter.GaussianBlur(3)))/255   # his face stays free
 z=np.array(f).astype(float);z[...,3]*=1-g*(1-e)
 if head:
  yy=np.mgrid[0:f.height,0:f.width][0]/q;z[...,3]*=np.clip((300-yy)/40,0,1)                                     # only head and shoulders look out
 Image.fromarray(z.astype('uint8'),'RGBA').save(out+'/near-%s.webp'%area,quality=92)
Image.open(src+'/duel.webp').convert('RGBA').save(os.path.join(root,'art/mob-mirror.webp'),quality=90,method=6)
# his tree on the first mountain: the temple pine, greener needles, browner bark and mossy rocks like the tree of the films there
t=np.array(Image.open(root+'/art/home-ui/trees/tree-lingtai.webp').convert('RGBA')).astype(float);r,g,b=t[...,0],t[...,1],t[...,2];l=(r+g+b)/3
need=np.clip((g-r+6)/10,0,1)[...,None];bark=np.clip((r-b-28)/30,0,1)[...,None]*(1-need)
green=np.stack([l*.86+4,l*1.14+12,l*.74],-1);brown=np.stack([l*1.16+6,l*.98+4,l*.72],-1)
t[...,:3]=t[...,:3]*(1-need-bark)+green*need+brown*bark
Image.fromarray(np.clip(t,0,255).astype('uint8'),'RGBA').save(out+'/tree.webp',quality=86,method=6)
