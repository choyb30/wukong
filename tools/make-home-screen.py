# Makes the Home Screen pictures (home-screen.css): the painted scene, the bamboo scroll and its cord, five red seals, Wukong in the scene's light.
# Run from the game folder: python3 tools/make-home-screen.py
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
O='art/'
# The Southern Foothills loading painting without its title and loading bar
Image.open('art/loading/foothills-2.webp').convert('RGB').crop((0,425,1512,2325)).resize((1170,1470)).save(O+'home-scene.webp',quality=82)
def noise(rng,w,h,sx,sy):
  a=rng.random((max(2,h//sy)+2,max(2,w//sx)+2))
  return np.asarray(Image.fromarray((a*255).astype('uint8')).resize((w,h),Image.BICUBIC)).astype(float)/255-.5
# The bamboo scroll, drawn like Wukong: thin brown outline, two flat tones, a few brush lines. Everything is 3x screen size.
#   home-mat0-4 = one slat each, home-cord0-2 = the cord over one slat, home-roll = the rolled-up end
INK=(74,44,22);BASE=(211,174,111);SHADE=(191,150,88);LIGHT=(228,197,139);LINE=(158,117,64)
CORD=(178,108,52);CORDLIT=(206,142,82)
W,H,Q=1140,168,2
def wob(r,n,amp,step):   # a hand's wobble along n points
  k=r.normal(0,amp,n//step+3);return np.interp(np.arange(n)/step,np.arange(len(k)),k)
def stroke(d,pts,wide,col):   # a brush line, thin at both ends
  n=len(pts)
  for i,(x,y) in enumerate(pts):
    w=wide*min(1,.25+4*min(i,n-1-i)/n);d.ellipse((x-w/2,y-w/2,x+w/2,y+w/2),fill=col)
def slat(seed,h=H,shadeAt=.8,dim=1.):
  r=np.random.default_rng(seed);w,h2=W*Q,h*Q
  tone=lambda c:tuple(int(v*dim) for v in c)
  im=Image.new('RGBA',(w,h2));d=ImageDraw.Draw(im)
  xl,xr=(12+r.integers(0,14))*Q,w-(12+r.integers(0,14))*Q
  x=np.arange(xl,xr,6);top=3*Q+wob(r,len(x),1.6*Q,40);bot=h2-3*Q+wob(r,len(x),1.6*Q,40)
  k=np.minimum(1,np.minimum(np.arange(len(x)),np.arange(len(x))[::-1])/5)   # soft corners
  top+=(1-k)**2*13*Q;bot-=(1-k)**2*13*Q
  shape=list(zip(x,top))+list(zip(x[::-1],bot[::-1]));d.polygon(shape,fill=tone(BASE))
  m=im.getchannel('A')
  over=Image.new('RGBA',im.size);o=ImageDraw.Draw(over)
  sy=h2*shadeAt+wob(r,len(x),3*Q,60);o.polygon(list(zip(x,sy))+[(xr,h2),(xl,h2)],fill=tone(SHADE))
  ly=h2*.13+wob(r,len(x),1.5*Q,60);o.polygon(list(zip(x,ly))+[(xr,0),(xl,0)],fill=tone(LIGHT))
  for _ in range(max(2,h//20)):   # the grain, kept off the middle where the words go
    a=r.integers(xl,xr-300*Q);n=r.integers(110,300)*Q;yy=(r.uniform(.1,.2) if r.random()<.4 else r.uniform(.8,.93))*h2;xs=np.arange(a,a+n,3)
    stroke(o,list(zip(xs,yy+wob(r,len(xs),.8*Q,60))),1.5*Q,tone(LINE))
  joints=[r.integers(44,64)*Q,r.integers(740,850)*Q]   # clear of most names
  for jx in joints:   # the joints of the cane
    ys=np.arange(0,h2,2);c=jx+7*Q*np.sin(np.linspace(0,np.pi,len(ys)))+wob(r,len(ys),1*Q,30)
    o.polygon(list(zip(c+3*Q,ys))+list(zip(c[::-1]+15*Q,ys[::-1])),fill=tone(SHADE))
    stroke(o,list(zip(c,ys)),3.4*Q,tone((112,72,36)));stroke(o,list(zip(c+6*Q,ys)),1.8*Q,tone(LINE))
  over.putalpha(Image.fromarray(np.minimum(np.asarray(over.getchannel('A')),np.asarray(m))));im.alpha_composite(over)
  d=ImageDraw.Draw(im);d.line(shape+[shape[0]],fill=INK,width=int(3.2*Q),joint='curve')
  return im
for i in range(5):slat(i+31).resize((W,H),Image.LANCZOS).save(O+f'home-mat{i}.webp',quality=84)
# The cord: one strand over the slat; at every seam the second strand comes through and they cross
CW=60
def rope(d,pts,wide):
  for col,w,dx in ((INK,wide+5*Q,0),(CORD,wide,0),(CORDLIT,wide*.34,-wide*.2)):
    for x,y in pts:d.ellipse((x+dx-w/2,y-w/2,x+dx+w/2,y+w/2),fill=col)
def cord(seed):
  r=np.random.default_rng(seed);w,h=CW*Q,H*Q;c=w/2
  im=Image.new('RGBA',(w,h*3));sh=Image.new('RGBA',im.size);d=ImageDraw.Draw(im);s=ImageDraw.Draw(sh)
  ys=np.arange(0,h*3,1.);t=(ys%h)/h
  bend=r.uniform(-3,3)*Q;main=c+np.sin(t*np.pi)*bend+np.cos(t*np.pi)*0
  for x,y in zip(main,ys):s.ellipse((x-1*Q,y-6*Q,x+11*Q,y+6*Q),fill=(60,34,14,95))
  rope(d,list(zip(main,ys)),10*Q)
  for k in range(4):   # the crossing at a seam, half on each slat
    q=np.linspace(-1,1,90)
    for g in (1,-1):rope(d,[(c+g*a*13*Q,k*h+a*9*Q+3*Q*np.sin(a*3)) for a in q],8*Q)
  sh.alpha_composite(im);return sh.crop((0,h,w,h*2))
for i in range(3):cord(i+5).resize((CW,H),Image.LANCZOS).save(O+f'home-cord{i}.webp',quality=90)
# The rolled-up end, with the cord round it and tied. Four pictures one under the other: the slats go round as it unrolls.
RH,TURNS=132,4
SLATS=[slat(60+i,46,.6,1.) for i in range(3)]   # three different slats go round
def roll(turn):
  im=Image.new('RGBA',(W*Q,RH*Q));top,size=2*Q,124*Q
  sh=Image.new('RGBA',im.size);ImageDraw.Draw(sh).rounded_rectangle((26*Q,30*Q,(W-26)*Q,124*Q),20*Q,fill=(20,26,14,170));im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(7*Q)))
  step=np.pi/4.5
  for k in range(-1,6):   # each slat's edges on the round side facing us
    a0,a1=(k+turn/TURNS)*step,(k+1+turn/TURNS)*step
    a0,a1=max(0,a0),min(np.pi,a1)
    if a1-a0<.12:continue
    y0,y1=top+size*(1-np.cos(a0))/2,top+size*(1-np.cos(a1))/2
    h=int(y1-y0)+5*Q;m=(a0+a1)/2;dim=.66+.36*max(0,np.sin(m+.35))**.8   # lit from above
    q=np.asarray(SLATS[(k-0)%3].resize((W*Q,h),Image.LANCZOS)).astype(float);q[...,:3]*=min(1,dim)
    im.alpha_composite(Image.fromarray(q.astype('uint8'),'RGBA'),(0,int(y0)-2*Q if y0>top else 0))
  d=ImageDraw.Draw(im)
  for left in (1,0):
    c=(105 if left else W-105)*Q;g=1 if left else -1
    q=np.linspace(0,1,160)
    rope(d,[(c+np.sin(a*np.pi)*3*Q*g,a*118*Q) for a in q],11*Q)
    for lean,n in ((-16,30),(13,38)):rope(d,[(c+g*lean*a*Q+4*Q*np.sin(a*5),(60+a*(n+24))*Q) for a in q],7*Q)
    for lean in (-1,1):   # a small bow
      e=np.linspace(0,2*np.pi,200);rope(d,[(c+lean*(13-13*np.cos(b))*Q,(58+8*np.sin(b))*Q) for b in e],6*Q)
    rope(d,[(c+a*6*Q,58*Q) for a in np.linspace(-1,1,30)],12*Q)
  return im.resize((W,RH),Image.LANCZOS)
rolls=Image.new('RGBA',(W,RH*TURNS))
for i in range(TURNS):rolls.paste(roll(i),(0,RH*i))
rolls.save(O+'home-roll4.webp',quality=86)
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
