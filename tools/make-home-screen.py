# Makes the Home Screen pictures (home-screen.css): the painted scene, five bamboo slips, five red seals, Wukong in the scene's light.
# Run from the game folder: python3 tools/make-home-screen.py
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
O='art/'
# The Southern Foothills loading painting without its title and loading bar
Image.open('art/loading/foothills.webp').convert('RGB').crop((0,425,1512,2325)).resize((1170,1470)).save(O+'home-scene.webp',quality=82)
W,H=1140,162
def noise(rng,w,h,sx,sy):
  a=rng.random((max(2,h//sy)+2,max(2,w//sx)+2))
  return np.asarray(Image.fromarray((a*255).astype('uint8')).resize((w,h),Image.BICUBIC)).astype(float)/255-.5
def slip(seed):
  r=np.random.default_rng(seed)
  y=np.linspace(0,1,H)[:,None];x=np.arange(W)[None]
  base=np.array([198,164,104.]);dark=np.array([116,80,40.])
  t=noise(r,W,H,260,2)*.42+noise(r,W,H,90,1)*.22+noise(r,W,H,400,40)*.35
  # the joints of the cane
  for nx in (r.integers(170,420),r.integers(700,980)):
    d=(x-nx-6*np.sin(y*3+seed))
    t=t+.55*np.exp(-(d/3.2)**2)-.28*np.exp(-((d-9)/6)**2)+.14*np.exp(-(d/45)**2)
  edge=.75*np.clip((y-.72)/.28,0,1)**1.6-.32*np.exp(-((y-.07)/.05)**2)+.25*np.exp(-(y/.02)**2)
  t=np.clip(.2+t+edge,-.25,1)
  c=base+(dark-base)*t[...,None]
  # worn ends and edges
  a=np.ones((H,W))*255
  lx=8+7*noise(r,H,1,14,1)[0]*2;rx=W-9+7*noise(r,H,1,12,1)[0]*2
  a[(x<lx[:,None])|(x>rx[:,None])]=0
  ty=4+3*noise(r,W,1,60,1)[0]*2;by=H-6+4*noise(r,W,1,80,1)[0]*2
  yy=np.arange(H)[:,None];a[(yy<ty)|(yy>by)]=0
  im=Image.fromarray(np.dstack([np.clip(c,0,255),a]).astype('uint8'),'RGBA')
  im.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(1.1)));return im
for i in range(5):slip(i+3).save(O+f'home-slip{i}.webp',quality=80)
# seal: carved square, uneven ink
from PIL import ImageDraw,ImageFont
f='/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'   # any Chinese font
r=np.random.default_rng(1);S=180
m=Image.new('L',(S,S),0);d=ImageDraw.Draw(m);d.rounded_rectangle((10,10,170,170),18,fill=255)
d.rounded_rectangle((20,20,160,160),12,outline=0,width=5)
if f:
  F=ImageFont.truetype(f,118);b=d.textbbox((0,0),'成',font=F);d.text((90-(b[0]+b[2])/2,90-(b[1]+b[3])/2),'成',font=F,fill=0,stroke_width=3,stroke_fill=0)
a=np.asarray(m.filter(ImageFilter.GaussianBlur(3))).astype(float)/255
a=a+noise(r,S,S,7,7)*.5+noise(r,S,S,2,2)*.25
a=np.clip((a-.45)*7,0,1)*(.88+noise(r,S,S,30,30)*.3)
o=np.zeros((S,S,4));o[...,0]=178;o[...,1]=34;o[...,2]=24;o[...,3]=np.clip(a,0,1)*255
s=o.copy()
for i in range(5):
  r=np.random.default_rng(20+i)
  n=np.asarray(Image.fromarray((r.random((6,6))*255).astype('uint8')).resize((180,180),Image.BICUBIC)).astype(float)/255
  n2=np.asarray(Image.fromarray((r.random((60,60))*255).astype('uint8')).resize((180,180),Image.BICUBIC)).astype(float)/255
  o=s.copy();o[...,3]*=np.clip(.62+n*.6-(n2>.8)*(n<.42)*.7,0,1);o[...,:3]*=.92+r.random()*.16
  Image.fromarray(np.clip(o,0,255).astype('uint8'),'RGBA').save(O+f'home-seal{i}.webp',quality=88)
h=Image.open('art/home-awakening.webp').convert('RGBA').crop((0,0,360,360)).resize((720,720),Image.LANCZOS)
A=np.asarray(h).astype(float);y,x=np.mgrid[0:720,0:720]/720.
def light(name,sun,shade,rim):
  a=A.copy();rgb=a[...,:3]/255
  k=np.clip((x-.25)*.9+(y-.3)*.9,0,1)[...,None]      # light from the upper left, like the painting
  rgb=rgb*(np.array(sun)*(1-k)+np.array(shade)*k)
  al=Image.fromarray(A[...,3].astype('uint8'))
  sh=np.asarray(al.transform(al.size,Image.AFFINE,(1,0,-9,0,1,-9))).astype(float)   # rim: lit where the shifted copy is empty
  e=np.asarray(Image.fromarray(np.clip(A[...,3]-sh,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(float)/255
  rgb=1-(1-rgb)*(1-e[...,None]*np.array(rim)*.55)
  rgb=rgb*(1-.38*np.clip((y-.72)/.28,0,1)[...,None])
  a[...,:3]=np.clip(rgb,0,1)*255
  Image.fromarray(a.astype('uint8'),'RGBA').resize((560,560),Image.LANCZOS).save(O+name,quality=88)
light('home-wukong.webp',(1.04,1.0,.88),(.80,.78,.66),(1,.85,.5))
