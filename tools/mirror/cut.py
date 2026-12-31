# Cuts the Six-Eared Macaque (Hayden's pick "B", painted in Google Flow) off his branch and packs the pictures of mirror.js.
# python3 tools/mirror/cut.py PICTURE.png   writes art/mirror/*.webp and art/mob-mirror.webp
import sys,os
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
import numpy as np
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');out=os.path.join(root,'art/mirror');os.makedirs(out,exist_ok=True)
src=Image.open(sys.argv[1]).convert('RGB');K=4
big=lambda pts:[(x*K,y*K) for x,y in pts]
reg=Image.new('L',(src.width*K,src.height*K),0);d=ImageDraw.Draw(reg)
BODY=[(240,60),(560,40),(605,160),(590,215),(440,306),(498,322),(498,348),(462,352),(462,395),(505,415),(600,390),(616,402),(530,500),(507,582),(481,578),(479,540),(470,500),(461,503),(452,525),(440,529),(449,543),(461,562),(460,578),(455,588),(441,598),(431,600),(420,593),(415,580),(413,562),(405,553),(399,541),(406,530),(406,514),(395,512),(383,522),(380,535),(383,562),(386,585),(376,593),(355,595),(340,589),(332,586),(336,573),(342,560),(343,543),(349,527),(352,513),(345,498),(332,512),(316,520),(312,534),(302,536),(298,529),(285,531),(281,547),(278,556),(264,551),(255,536),(249,520),(252,511),(262,507),(280,502),(300,497),(290,480),(262,474),(250,482),(240,488),(228,493),(222,480),(88,613),(64,600),(68,592),(218,464),(205,440),(210,400),(240,370),(255,270),(200,245),(192,150)]
d.polygon(big(BODY),fill=255)
d.polygon(big([(58,500),(140,486),(128,535),(64,598)]),fill=255)                          # smoke of the staff's low end
d.polygon(big([(262,640),(325,600),(392,596),(350,655),(412,652),(424,655),(428,690),(400,752),(262,745)]),fill=255) # tail
reg=np.array(reg.resize(src.size,Image.LANCZOS).filter(ImageFilter.GaussianBlur(.6)))/255
a=np.array(src).astype(float);L=a.mean(2);paper=np.array([233,229,217.])
al=np.clip((212-L)/80,0,1)
al[590:]=np.clip((165-L[590:])/45,0,1)            # below him are clouds, only the tail is dark
face=Image.new('L',src.size,0);ImageDraw.Draw(face).ellipse((275,185,390,310),fill=255)
al=np.maximum(al,np.array(face)/255)
col=np.clip((a-(1-al[...,None])*paper)/np.maximum(al,.15)[...,None],0,255)
im=Image.fromarray(np.dstack([col,al*reg*255]).astype('uint8'),'RGBA')
# the piece of tail that was behind the branch, then the tail as its own layer so it can flick
t=Image.new('RGBA',(src.width*K,src.height*K));q=ImageDraw.Draw(t)
def curve(p,n=60):
 return [tuple(K*((1-u)**3*a0+3*(1-u)**2*u*a1+3*(1-u)*u*u*a2+u**3*a3) for a0,a1,a2,a3 in zip(*p)) for u in[i/n for i in range(n+1)]]
import random;random.seed(6)
c=curve([(492,545),(496,596),(476,634),(418,671)],160)
for x,y in c[6:-4]:q.ellipse((x-10*K,y-10*K,x+10*K,y+10*K),fill=(38,31,29,255))
for edge in(0,1):                                      # painted with hairs, like the rest of the tail
 for n in range(260 if edge else 520):
  i=random.randrange(2,len(c)-14);(x,y),(X,Y)=c[i],c[i+3];l=((X-x)**2+(Y-y)**2)**.5;ux,uy=(X-x)/l,(Y-y)/l
  o=random.choice((-1,1))*random.uniform(9,11) if edge else random.uniform(-9,9);h=random.uniform(9,17)*K;v=random.uniform(-.5,1)*(3 if edge else 1)*K*(1 if o>0 else -1)
  f=(27,21,20) if edge or random.random()<.45 else random.choice(((58,49,45),(70,60,55),(48,40,37)))
  px,py=x-uy*o*K,y+ux*o*K;q.line((px,py,px+ux*h-uy*v,py+uy*h+ux*v),fill=f+(255,),width=random.choice((K//2,K)))
t=t.resize(src.size,Image.LANCZOS)
m=Image.new('L',(src.width*K,src.height*K),0);q=ImageDraw.Draw(m)
q.polygon(big([(462,462),(478,466),(500,490),(516,585),(476,585),(478,545),(470,512),(461,490)]),fill=255);q.rectangle((0,598*K,src.width*K,src.height*K),fill=255)
m=np.array(m.resize(src.size,Image.LANCZOS))/255.
A=np.array(im).astype(float);tail=A.copy();body=A.copy();tail[...,3]*=m;body[...,3]*=1-m
tail=Image.fromarray(tail.astype('uint8'),'RGBA');body=Image.fromarray(body.astype('uint8'),'RGBA');tail.alpha_composite(t)
whole=tail.copy();whole.alpha_composite(body);box=whole.getbbox();print('box',box)
body,tail,whole=[i.crop(box) for i in(body,tail,whole)]
body.save(out+'/body.webp',quality=90);tail.save(out+'/tail.webp',quality=90);whole.save('/tmp/w/cut.png');print(whole.size)

# the duel: idle, idle, about to strike, strike / hurt, angry idle, angry about to strike, angry strike
C=440;sheet=Image.new('RGBA',(C*4,C*2));base=whole.resize((round(whole.width*.6),round(whole.height*.6)),Image.LANCZOS)
def cell(n,turn=0,sx=1,sy=1,dx=0,light=1,red=0):
 i=base.resize((round(base.width*sx),round(base.height*sy)),Image.LANCZOS);a=np.array(i).astype(float);a[...,:3]=np.clip(a[...,:3]*light+np.array([red,red*.12,0]),0,255);i=Image.fromarray(a.astype('uint8'),'RGBA')
 p=Image.new('RGBA',(C,C));fx,fy=.56*i.width,.785*i.height;p.alpha_composite(i,(max(0,round(C*.52-fx)),max(0,round(C*.79-fy))));p=p.rotate(turn,Image.BICUBIC,center=(C*.52,C*.79))
 sheet.alpha_composite(p.transform(p.size,Image.AFFINE,(1,0,-dx,0,1,0)),(n%4*C,n//4*C))
cell(0);cell(1,0,1.012,.985);cell(2,-9,.97,1.03,18,.92);cell(3,13,1.07,.97,-22,1.08)
cell(4,-14,.98,.97,20,1.35);cell(5,0,1,1,0,1.05,22);cell(6,-10,.98,1.04,20,1,26);cell(7,15,1.09,.97,-24,1.12,32)
sheet.save(os.path.join(root,'art/mob-mirror.webp'),quality=88)
# third missed day: he sits in the tree on the right, half behind its needles
import json
spots=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'near.json')))
for area,(x,y,h,kind,head) in spots.items():
 p=Image.open(os.path.join(root,'art/home-ui/mountain_extended.jpg' if area=='foothills' else 'art/home-scene-%s.webp'%area)).convert('RGB');W=p.width
 k=h/100*W/480;f=whole.resize((round(551*k),round(699*k)),Image.LANCZOS);X=round(x/100*W-.56*f.width);Y=round(y/100*W-.785*f.height)
 b=np.array(p.crop((X,Y,X+f.width,Y+f.height))).astype(float);l=b.mean(2)
 fg={'dark':l<118,'pink':(b[...,0]-b[...,1]>22)|(l<105),'none':l<0}[kind]
 g=Image.fromarray((fg*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.7));g=np.array(g)/255
 e=Image.new('L',f.size,0);ImageDraw.Draw(e).ellipse((190*k,125*k,340*k,265*k),fill=255);e=np.array(e.filter(ImageFilter.GaussianBlur(3)))/255
 a=np.array(f).astype(float);a[...,3]*=1-g*(1-e)
 if head:yy,xx=np.mgrid[0:f.height,0:f.width]/k;a[...,3]*=np.clip((330-yy)/30,0,1)*np.clip((395-xx)/15,0,1)   # only his head looks out
 Image.fromarray(a.astype('uint8'),'RGBA').save(out+'/near-%s.webp'%area,quality=90)
