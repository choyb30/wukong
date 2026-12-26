"""Turns the shapes of crown.js (body.png, curl.png, bg.png, 2048 px) into polished gold. Writes d3.png (icon) and r3.png (crown alone)."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
BEVEL, GROOVE, LINE = 26, 9, 20        # width of the cut edge, of the groove's walls, of the dark outline (px of 2048)
SHINE = .45                           # 0 = plain gold, 1 = mirror polish (Hayden, 2026-12-26: middle ground)
RAMP = [(0,(58,30,10)),(.2,(122,70,20)),(.42,(196,132,38)),(.62,(232,178,66)),(.8,(250,220,128)),(1,(255,250,222))]
g=lambda n:np.asarray(Image.open(n+'.png').convert('L')).astype(np.float32)/255
body,curl=g('body'),g('curl');bg=np.asarray(Image.open('bg.png').convert('RGB')).astype(np.float32)
H,W=body.shape;yy,xx=np.mgrid[:H,:W].astype(np.float32)
def normal(d):
    d=nd.gaussian_filter(d,2.2);gy,gx=np.gradient(d);n=np.hypot(gx,gy)+1e-6;return gx/n,gy/n
D=nd.distance_transform_edt(body>.5).astype(np.float32);C=nd.distance_transform_edt(curl<.5).astype(np.float32)
ys,xs=np.nonzero(body>.5);x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max();u=(xx-x0)/(x1-x0);v=(yy-y0)/(y1-y0)
step=lambda a,b,t:np.clip((t-a)/(b-a),0,1)**2*(3-2*np.clip((t-a)/(b-a),0,1))
# the flat face mirrors a bright sky, a dark horizon and the light ground
sky=.80-.22*step(0,.34,v);ground=.36+.42*step(.44,1,v);hor=.395+.03*np.sin(u*9);face=np.where(v<hor,sky,ground)
k=1-step(hor-.012,hor+.012,v);face=sky*k+ground*(1-k)
face=.60+(face-.60)*SHINE
face-=.30*SHINE*np.abs(u-.5)**1.6*2          # the band turns away round the head
for c,w,a in ((.17,.022,.34),(.205,.006,.26),(.455,.012,.22),(.60,.018,.34),(.632,.005,.24),(.86,.016,.26)):   # slanted glints
    t=np.abs(u+v*.09-c);face+=a*SHINE*SHINE*(1-step(w*(.55-.5*(1-SHINE)),w*(1+1.2*(1-SHINE)),t))
face+=nd.gaussian_filter1d(np.random.default_rng(3).normal(0,1,(H,W)).astype(np.float32),40,axis=1)*.10*SHINE   # fine brushing
def lit(nx,ny):    # light from the upper left, a weak second one from below right
    a=-(nx*.55+ny*.83);return np.clip(.40+.58*a+.16*np.clip(-a-.75,0,1)*4,.17,1)
nx,ny=normal(D);edge=lit(-nx,-ny);edge=.55+(edge-.55)*(.55+.45*SHINE);L=np.where(D<BEVEL,edge,face)
rim=np.abs(D-BEVEL);L=L+.34*SHINE*np.clip(1-rim/3.2,0,1)
gx,gy=normal(C);wall=lit(gx,gy)
L=np.where(C<GROOVE,wall*.95,L);r=np.array([a for a,_ in RAMP]);rgb=np.dstack([np.interp(np.clip(L,0,1),r,[c[i] for _,c in RAMP]) for i in range(3)])
cc=nd.gaussian_filter(curl,1.2)[...,None];rgb=rgb*(1-cc)+np.array([46,24,10])*cc
ink=np.array([36,20,10.]);out=nd.distance_transform_edt(body<.5);ol=np.clip((LINE+1-out),0,1).astype(np.float32);b=nd.gaussian_filter(body,.8)[...,None]
crown=rgb*b+ink*(1-b)
sh=nd.gaussian_filter(np.roll(ol,(26,8),(0,1)),14)[...,None]*.42      # soft contact shadow on the hills
icon=(bg*(1-sh)+np.array([8,16,12])*sh)*(1-ol[...,None])+crown*ol[...,None]
f=lambda a:Image.fromarray(a.clip(0,255).astype(np.uint8)).resize((1024,1024),Image.LANCZOS)
f(icon).save('d3.png');f(np.dstack([crown,ol*255])).save('r3.png')
a=Image.open('d3.png');P=Image.new('RGB',(1000,800),'#999');P.paste(a.resize((800,800)),(0,0));P.paste(a.resize((90,90),Image.LANCZOS),(850,300));P.save('/tmp/w/look.jpg',quality=93)
