# Cuts Wukong's armour pieces out of the game's own paintings and recolours them into 5 tiers.
# Needs: pip install numpy opencv-python-headless pillow. Run: python3 tools/build-loadout-art.py
import os
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
import cv2,numpy as np,math,re
A=ROOT+'/art/'
rd=lambda f:cv2.imread(A+f,cv2.IMREAD_UNCHANGED).astype(np.float32)   # BGRA
from PIL import Image
def rd(f): return np.array(Image.open(A+f).convert('RGBA')).astype(np.float32)
B=rd('bodies.webp');AR=rd('arms.webp');F=rd('faces.webp')
def crop(s,x,y,w,h): return s[y:y+h,x:x+w].copy()
def hsv(p):
    h=cv2.cvtColor(p[...,:3].astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.float32);return h[...,0]*2,h[...,1]/255,h[...,2]/255
def smooth(x,a,b): return np.clip((x-a)/(b-a),0,1)
def mix(p,q,m): o=p.copy();o[...,:3]=p[...,:3]*(1-m[...,None])+q*m[...,None];return o
def lum(p): return (p[...,:3]*[.35,.5,.15]).sum(-1)
def gold(p): # gold pixels
    h,s,v=hsv(p);return smooth(h,24,31)*smooth(62-h,0,8)*smooth(s,.28,.42)
def red(p):
    h,s,v=hsv(p);return np.maximum(smooth(14-h,0,5),smooth(h,346,352))*smooth(s,.5,.62)*smooth(v,.2,.35)
def ramp(l,stops): # l 0..255 -> colour gradient
    xs=[a for a,_ in stops];return np.stack([np.interp(l,xs,[int(c[i:i+2],16) for _,c in stops]) for i in (1,3,5)],-1)
SILVER=[(0,'#10181d'),(70,'#46565f'),(140,'#8ea3aa'),(200,'#d2dfe0'),(255,'#fbfffb')]
BRONZE=[(0,'#170d08'),(70,'#4b3120'),(140,'#93693c'),(200,'#c9a062'),(255,'#f3dba2')]
LEATHER=[(0,'#140b07'),(70,'#452a1b'),(140,'#7a5235'),(200,'#a57a50'),(255,'#d9b487')]
JADE=[(0,'#0b1b18'),(70,'#1f4a42'),(140,'#4a8573'),(200,'#94c4ab'),(255,'#e2f6e0')]
HEMP=[(0,'#1d150d'),(70,'#5a4a34'),(140,'#97825f'),(200,'#c9b58d'),(255,'#efe2c0')]
REDC=[(0,'#1c0606'),(70,'#5a1712'),(140,'#99301f'),(200,'#c65238'),(255,'#ea9470')]
OLIVE=[(0,'#0f0e0b'),(40,'#2b2a24'),(90,'#4c4a3e'),(160,'#807a66'),(255,'#c8bf9f')]
TEAL=[(0,'#0a1213'),(40,'#1c3336'),(90,'#33575a'),(160,'#63908f'),(255,'#c2ded6')]
def tint(p,st,m=None,k=1.0):
    q=ramp(np.clip(lum(p)*k,0,255),st);return mix(p,q,np.ones(p.shape[:2]) if m is None else m)
def poly(shape,*ps,soft=1.2):
    m=np.zeros(shape[:2],np.uint8)
    for q in ps: cv2.fillPoly(m,[np.array(q,np.int32)],255,cv2.LINE_AA)
    return cv2.GaussianBlur(m,(0,0),soft).astype(np.float32)/255
def ell(shape,cx,cy,rx,ry):
    m=np.zeros(shape[:2],np.uint8);cv2.ellipse(m,(cx,cy),(rx,ry),0,0,360,255,-1,cv2.LINE_AA);return cv2.GaussianBlur(m,(0,0),1.2).astype(np.float32)/255
def cut(s,m): o=s.copy();o[...,3]*=m;return o
def paste(d,s,x,y,m=None):
    h,w=s.shape[:2];r=d[y:y+h,x:x+w];a=s[...,3]/255*(1 if m is None else m)
    r[...,:3]=r[...,:3]*(1-a[...,None])+s[...,:3]*a[...,None]
# ---- belts, cut from the four painted torsos
b1=np.maximum(poly(B.shape,[(376,221),(420,229),(462,231),(505,232),(560,222),(572,220),(572,250),(540,262),(470,271),(420,266),(376,255)]),ell(B.shape,506,249,40,28))
b2=poly(B.shape,[(694,222),(760,228),(815,230),(825,221),(858,221),(870,229),(898,221),(902,250),(870,258),(760,260),(694,254)],[(815,245),(806,275),(774,305),(790,312),(816,337),(829,290),(842,250)],[(835,245),(858,248),(880,275),(890,308),(870,313),(837,337),(834,290)])
b3=np.maximum(poly(B.shape,[(994,224),(1060,232),(1062,268),(994,258)],[(1165,226),(1200,221),(1203,256),(1165,264)],[(1088,262),(1070,328),(1110,335),(1150,328),(1190,319),(1180,258)],[(1060,232),(1095,228),(1100,262),(1062,266)]),ell(B.shape,1132,246,43,44))
b4=poly(B.shape,[(1286,208),(1340,196),(1385,200),(1397,214),(1410,206),(1440,190),(1466,204),(1480,204),(1498,195),(1508,246),(1480,257),(1441,274),(1410,260),(1350,264),(1286,250)])
R=[(30,14,286,320),(345,14,296,329),(653,14,278,329),(944,14,292,330),(1254,14,280,330)]
# ---- torsos with their baked-in belts painted out
T=B.copy()
def patch(dst,src_box,dx,dy,flip=False,soft=5,y0=None):
    x,y,w,h=src_box;s=B[y:y+h,x:x+w].copy()
    if flip:s=s[:,::-1]
    m=np.zeros((h,w),np.float32);m[soft:-soft,soft:-soft]=1;m=cv2.GaussianBlur(m,(0,0),soft/2)
    a=(s[...,3]>250)*m;r=T[dy:dy+h,dx:dx+w];r[...,:3]=r[...,:3]*(1-a[...,None])+s[...,:3]*a[...,None]
# brown tunic: cloth copied from above the belt and over the buckle
patch(T,(388,172,60,60),382,214);patch(T,(440,190,60,44),430,226);patch(T,(490,176,84,56),484,216);patch(T,(490,176,60,46),462,240)
# black gi: sash and tails
patch(T,(700,176,90,56),692,214);patch(T,(840,150,60,60),846,210);patch(T,(800,176,60,50),790,212)
patch(T,(664,250,118,76),800,250,True,8);patch(T,(720,262,60,50),770,262,False,8)
T[322:340,770:895,3]=0
# plate armour: mirror the left tassets over the demon buckle
patch(T,(980,200,112,124),1102,200,True,8);patch(T,(1010,262,60,40),1062,268,False,8)
T[320:344,1062:1200,3]=np.minimum(T[320:344,1062:1200,3],0)
# gold mail: scales over the red waist band
patch(T,(1395,120,95,72),1398,196);patch(T,(1330,130,70,60),1300,200);patch(T,(1395,120,70,72),1345,196)
def torso(i): x,y,w,h=R[i];return crop(T,x,y,w,h)
def belt(m,i): x,y,w,h=R[i];return crop(cut(B,m),x,y,w,h)
import json,sys
rng=np.random.default_rng(7)
# tidy belts
g=(gold(B)>.4).astype(np.uint8);b2*=cv2.GaussianBlur(cv2.dilate(cv2.morphologyEx(cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((3,3))),cv2.MORPH_CLOSE,np.ones((9,9))),np.ones((5,5))).astype(np.float32),(0,0),.8)
b4*=1-poly(B.shape,[(1280,190),(1376,190),(1384,204),(1340,206),(1300,216),(1280,224)])
P={}
def box(p,W=280,H=330): return cv2.resize(p,(W,H),interpolation=cv2.INTER_AREA)
def recol(p,st,k=1): return tint(p,st,np.maximum(gold(p),0),k)
def redto(p,st,k=1.3): return tint(p,st,red(p),k)
def dull(p): # fabric browns etc -> slight age
    q=p.copy();l=lum(p)[...,None];q[...,:3]=l+(p[...,:3]-l)*.86;return q
# chest
t=[box(torso(i)) for i in range(5)]
def red2(p):
    h,s,v=hsv(p);return np.maximum(smooth(22-h,0,5),smooth(h,335,345))*smooth(s,.38,.5)*smooth(v,.16,.26)*(1-gold(p))
def bottom(p,y):
    yy,xx=np.mgrid[0:330,0:280];lim=y+10*np.sin((xx-20)/240*np.pi)+3*np.sin(xx*.09);p[...,3]*=smooth(lim-yy,0,2.5);d=smooth(yy-lim,-5,-2)[...,None];p[...,:3]*=1-.7*d;return p
P['chest0']=t[1]
P['chest1']=recol(tint(t[2],TEAL,1-np.clip(gold(t[2])+0,0,1),1.7),BRONZE,1.05)
P['chest2']=recol(tint(t[3],BRONZE,1-red(t[3]),1.45),BRONZE)
P['chest3']=tint(tint(t[4],SILVER),TEAL,cv2.GaussianBlur(red2(t[4]),(0,0),.8),1.9)
lowm=np.repeat(smooth(np.arange(330),225,235)[:,None],280,1);P['chest2']=bottom(tint(P['chest2'],BRONZE,red(t[3])*lowm,.7),293);P['chest1']=bottom(P['chest1'],293)
P['chest4']=t[4]
bl=[box(belt(m,i+1)) for i,m in enumerate([b1,b2,b3,b4])]
P['belt0']=tint(bl[1],HEMP)
P['belt1']=recol(bl[0],BRONZE)
P['belt2']=tint(bl[1],REDC,None,.95)
P['belt3']=tint(tint(bl[2],SILVER),TEAL,cv2.GaussianBlur(red2(bl[2]),(0,0),.8),1.9)
P['belt4']=bl[3]
# legs
ox=[105,420,727,1028,1330]
def leg(c,m): 
    s=cut(B,m);x=ox[c]-55;o=np.zeros((330,230,4),np.float32);w=min(230,1536-x);o[:,:w]=s[365:695,x:x+w];return o
def fade(c,y0,y1,x0,x1,up): # keep above/below a line
    m=np.zeros(B.shape[:2],np.float32);yy=np.arange(B.shape[0],dtype=np.float32)[:,None]
    k=smooth(yy,y0,y1) if up else 1-smooth(yy,y0,y1);m[:,x0:x1]=k;return m
X=[(50,260),(365,575),(675,880),(980,1190),(1285,1500)]
pants=[(1,588),(2,534),(4,527),(4,527),(4,527)]
def pant(c,cuty): 
    lo=leg(c,fade(c,cuty-1,cuty+2,*X[c],False));return lo
# slanted pant hem for black pants: polygon keeps cloth only
def cloth(c,st):
    p=pant(c,{1:592,2:542,4:534}[c])
    if c!=1:
        # drop wraps / greave pixels under the hem
        yy=np.arange(330)[:,None];h,s,v=hsv(p);bad=((s>.33)&(v>.3)&(yy>128)).astype(np.float32);bad=cv2.GaussianBlur(cv2.dilate(bad,np.ones((8,8))),(0,0),.8);p[...,3]*=1-np.clip(bad,0,1)
    return p
P['pants0']=dull(tint(cloth(1,None),HEMP,None,1.15))
P['pants1']=cloth(1,None)
P['pants2']=recol(tint(cloth(4,None),OLIVE,1-gold(cloth(4,None)),1.5),BRONZE)
P['pants3']=recol(tint(cloth(4,None),TEAL,1-gold(cloth(4,None)),1.4),SILVER)
P['pants4']=cloth(4,None)
fur=leg(0,fade(0,503,520,*X[0],True))
def auburn(p):
    h,s,v=hsv(p);m=smooth(h,22,30)*smooth(s,.3,.45);q=ramp(lum(p),[(0,'#1c0a04'),(80,'#5a2a11'),(150,'#a35a22'),(210,'#d99446'),(255,'#f4cd86')]);return mix(p,q,m)
fur=auburn(fur);P['shin']=fur
P['shoes0']=np.zeros_like(fur) # bare feet: shin alone
P['shoes0']=leg(2,fade(2,528,534,*X[2],True));P['shoes0']=tint(P['shoes0'],HEMP,1-poly((330,230),[(45,275),(210,262),(210,330),(45,330)]))
# straw sandal: wrap + straps on the foot
def straps(p,st,n=3):
    q=p.copy();m=np.zeros(p.shape[:2],np.uint8)
    cv2.line(m,(56,309),(188,309),255,7,cv2.LINE_AA)
    for a,b in [((95,284),(108,308)),((125,280),(140,308)),((152,284),(162,308)),((95,290),(160,300))][:n+1]: cv2.line(m,a,b,255,5,cv2.LINE_AA)
    k=m.astype(np.float32)/255*(p[...,3]>120);e=np.clip(cv2.dilate(m,np.ones((3,3))).astype(np.float32)/255*(p[...,3]>120)-k,0,1)
    n2=ramp(np.clip(95+60*np.sin(np.arange(200)[None,:]*.9)*np.ones((330,1)),0,255),st)
    q=mix(q,np.zeros_like(n2)+[45,26,14],e*.8);return mix(q,n2,k)

P['shoes1']=leg(3,fade(3,528,534,*X[3],True))
gr=leg(4,fade(4,500,501,*X[4],True))
P['shoes2']=recol(tint(gr,LEATHER,1-gold(gr),1.5),BRONZE)
P['shoes3']=recol(tint(gr,TEAL,1-gold(gr),1.4),SILVER)
P['shoes4']=gr
yy=np.arange(330)[:,None];
for k in ('shoes2','shoes3','shoes4'):
    p=P[k];p[...,3]*=poly(p.shape,[(58,176),(70,166),(116,150),(148,135),(172,143),(166,180),(152,206),(230,206),(230,330),(0,330),(0,206),(62,206)]);continue
    dark=((s<.3)&(yy<172)).astype(np.float32);p[...,3]*=1-np.clip(cv2.GaussianBlur(cv2.morphologyEx(dark,cv2.MORPH_OPEN,np.ones((5,5))),(0,0),1)*1.3,0,1)
# arms
def half(p,s=.5): return cv2.resize(p,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
P['upper']=half(crop(AR,80,10,630,350));P['fore']=half(crop(AR,825,70,620,265))
w=half(crop(AR,85,375,615,270));o=half(crop(AR,825,375,615,270))
P['gloves0']=w
lea=1-gold(o)*1; 
h,s,v=hsv(w);wm=cv2.medianBlur((s<.6).astype(np.uint8)*255,9).astype(np.float32)/255
P['gloves1']=tint(w,LEATHER,wm,.78)
rm=np.maximum(red(o),smooth(16-hsv(o)[0],0,5)*smooth(hsv(o)[1],.35,.5)*smooth(120-lum(o),0,20))
xx=np.arange(o.shape[1])[None,:];band=smooth(xx,62,72)*smooth(280-xx,0,8);rm=rm*band
P['gloves2']=tint(tint(o,LEATHER,rm,1.7),BRONZE,gold(o)*band)
P['gloves3']=tint(tint(o,TEAL,rm,2.2),SILVER,gold(o)*band)
P['gloves4']=o
P['fist']=half(crop(AR,175,670,450,330),.4);P['grip']=half(crop(AR,890,690,440,290),.4)
# tail, head
P['tail']=half(crop(B,925,718,275,275),.9)
f=crop(F,17,534,472,442)
gm=gold(f);yy2,xx2=np.mgrid[0:442,0:472]
reg=poly(f.shape,[(108,205),(170,170),(255,140),(262,95),(320,88),(420,105),(445,200),(425,205),(350,190),(270,172),(190,190),(140,228),(108,232)],soft=1)
hh,ss,vv=hsv(f);gb=((hh>33)&(hh<60)&(ss>.5)&(vv>.45)&(reg>.5)).astype(np.uint8)
gb=cv2.morphologyEx(gb,cv2.MORPH_OPEN,np.ones((3,3)));n,lab,st,_=cv2.connectedComponentsWithStats(cv2.dilate(gb,np.ones((5,5))));keep=np.isin(lab,[i for i in range(1,n) if st[i,4]>900]).astype(np.uint8)
keep=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((13,13)))
cm=cv2.dilate(keep,np.ones((3,3)))
circ=cut(f,cv2.GaussianBlur(cm.astype(np.float32),(0,0),.9))
inp=cv2.inpaint(f[...,:3].astype(np.uint8),cv2.dilate(cm,np.ones((19,19)))*255,9,cv2.INPAINT_TELEA).astype(np.float32)
# hair texture over the smooth fill
pt=f[45:115,170:310,:3];pt=np.concatenate([pt,pt[::-1]],0);src=np.tile(np.concatenate([pt,pt[:,::-1]],1),(4,2,1))[:442,:472];hair=src-cv2.GaussianBlur(src,(0,0),14)
mm=cv2.GaussianBlur(cv2.dilate(cm,np.ones((19,19))).astype(np.float32),(0,0),2)
base=f.copy();base[...,:3]=np.clip(inp+hair*mm[...,None]*.8,0,255);P['headbase']=half(base,.62)
P['head0']=half(tint(circ,HEMP,None,.62),.62);P['head1']=half(tint(circ,REDC,None,.85),.62)
P['head2']=half(circ,.62)
cr=crop(F,517,526,503,475);hh,ss,vv=hsv(cr)
reg=poly(cr.shape,[(140,205),(150,160),(215,120),(255,120),(262,50),(300,15),(330,25),(365,75),(400,95),(445,170),(440,180),(390,196),(330,168),(250,175),(200,205),(165,222)],soft=1)
gb=((((hh>30)&(hh<62)&(ss>.45)&(vv>.4))|((hh>335)|(hh<8))&(ss>.6)&(vv>.35)&(xx2.shape[0]>0))&(reg>.5)).astype(np.uint8)
gb=cv2.morphologyEx(gb,cv2.MORPH_OPEN,np.ones((3,3)));n,lab,st,_=cv2.connectedComponentsWithStats(cv2.dilate(gb,np.ones((5,5))));keep=np.isin(lab,[i for i in range(1,n) if st[i,4]>900]).astype(np.uint8)
keep=cv2.dilate(cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((9,9))),np.ones((3,3)))
crown=cut(cr,cv2.GaussianBlur(keep.astype(np.float32),(0,0),.9))
P['head4']=half(crown,.62);P['head3']=half(redto(recol(crown,SILVER),JADE,1.8),.62)
# shoulders: the gold flap, stacked into lames
s=crop(B,1254,14,280,330);fm=poly(s.shape,[(20,62),(40,42),(70,30),(98,34),(118,56),(133,86),(131,103),(117,105),(101,92),(86,81),(70,74),(48,76),(24,92),(18,82)],soft=1)
flap=crop(cut(s,fm),12,24,128,98);flap=cv2.resize(flap,None,fx=1.35,fy=1.35,interpolation=cv2.INTER_CUBIC).clip(0,255)
def lames(k):
    H,W=flap.shape[:2];o=np.zeros((H+46*(k-1)+4,W+16,4),np.float32)
    for i in reversed(range(k)):
        q=cv2.resize(flap,None,fx=1-.05*(0 if i==0 else 1)-.05*i,fy=1,interpolation=cv2.INTER_AREA);q=q.copy();q[...,:3]*=1-.07*i
        x=2+i*3;y=i*44;h,w=q.shape[:2];a=q[...,3:]/255;r=o[y:y+h,x:x+w];r[...,:3]=np.where(r[...,3:]>0,r[...,:3]*(1-a)+q[...,:3]*a,q[...,:3]);r[...,3]=np.maximum(r[...,3],q[...,3])
    return o
P['shoulders0']=tint(lames(1),HEMP,None,.95);P['shoulders1']=tint(lames(2),LEATHER,None,.85)
P['shoulders2']=tint(lames(3),BRONZE,None,1.0);P['shoulders3']=tint(lames(3),SILVER,None,1.1);P['shoulders4']=lames(3)
# weapons, painted along x
def staff(L,rad,colf,knots=0,taper=0):
    H=64;o=np.zeros((H,L,4),np.float32);x=np.arange(L)[None,:];y=np.arange(H)[:,None]-H/2+.5
    n=cv2.GaussianBlur(rng.normal(size=(H,L)).astype(np.float32),(0,0),18,sigmaY=1.1);n/=n.std();b=cv2.GaussianBlur(rng.normal(size=(1,L)).astype(np.float32),(0,0),26);b/=b.std()
    r=rad(x[0])[None,:];cy=(b*2.2*knots);u=(y-cy)/r;a=np.clip((1-np.abs(u))*r,0,1);sh=np.sqrt(np.clip(1-u*u,0,1));light=np.clip(.25+.75*sh-.42*u,0,1.25)
    col=colf(x[0],u,n,light);o[...,:3]=np.clip(col,0,255);edge=np.clip(2.2-(1-np.abs(u))*r,0,1)[...,None]
    o[...,:3]=o[...,:3]*(1-edge*.85)+np.array([38,22,12])*edge*.85;o[...,3]=a*255;return o
def wil(x):
    r=11+0*x
    for k in (40,150,262,390,505,610): r=r+5.5*np.exp(-((x-k)/11.)**2)
    return r*(1.08-.22*x/650)
def wcol(x,u,n,l):
    v=l*175+n*13;c=ramp(np.clip(v,0,255),[(0,'#2a2513'),(70,'#66603a'),(140,'#a5a06a'),(200,'#d5d3a0'),(255,'#f4f3d2')])
    for k in (40,150,262,390,505,610): c*=(1-.4*np.exp(-((x-k-9)/3.)**2))[None,:,None]
    return c
P['weapon2']=staff(650,wil,wcol,1)
def irr(x):
    r=12+0*x
    for k in (14,60,590,636): r=np.where(np.abs(x-k)<9,16,r)
    return r
P['weapon3']=staff(650,irr,lambda x,u,n,l:np.where(np.isin(irr(x),[16])[None,:,None],ramp(l*215,SILVER),ramp(np.clip(l*125+n*7,0,255),[(0,'#0c0f12'),(80,'#3b434b'),(160,'#8b98a2'),(255,'#eef3f5')])))
def rur(x): return np.where((x<92)|(x>588),17,12)+np.where((np.abs(x-92)<5)|(np.abs(x-588)<5)|(x<8)|(x>672),3,0)
def rcol(x,u,n,l):
    G=[(0,'#2b1404'),(80,'#8a5410'),(150,'#d79a2c'),(210,'#ffdc7a'),(255,'#fffbe0')];cap=((x<97)|(x>583))[None,:,None]
    sw=18*np.sin(x*.22)[None,:]*np.sin(u*3.);return np.where(cap,ramp(np.clip(l*195+sw,0,255),G),ramp(np.clip(l*205+n*6,0,255),[(0,'#2a0605'),(80,'#7a1610'),(150,'#b92a1c'),(210,'#e8664a'),(255,'#ffd0b0')]))
P['weapon4']=staff(680,rur,rcol)
fi=P['fist'].copy();P['weapon0']=fi
kn=fi.copy();km=poly(kn.shape,[(118,3),(150,13),(170,38),(168,72),(160,106),(140,106),(146,70),(138,40),(110,20)],soft=.8);st2=ramp(np.clip(lum(kn)*.95+cv2.GaussianBlur(rng.normal(size=kn.shape[:2]).astype(np.float32),(0,0),1.5)*60,0,255),[(0,'#1e1d1a'),(90,'#5c5b54'),(160,'#8e8c81'),(255,'#dcd9cc')])
P['weapon1']=mix(kn,st2,km);P['knuckle']=P['weapon1'].copy();P['knuckle'][...,3]*=km
# ----- Hayden's painted sheets replace most of the recoloured pieces
SRC=ROOT+'/tools/art-src/loadout-'
def sheet(n): return np.array(Image.open(SRC+n+'.webp').convert('RGBA')).astype(np.float32)
def shrink(p,k): # premultiplied, so soft edges stay clean
    q=p.copy();q[...,:3]*=q[...,3:]/255;q=cv2.resize(q,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);q[...,:3]=np.where(q[...,3:]>0,q[...,:3]*255/np.maximum(q[...,3:],1),0).clip(0,255);return q
def zero(p,*ps): p=p.copy();p[...,3]*=1-poly(p.shape,*ps,soft=.7);return p
NEW=set();ICON={}
def add(n,p,k): P[n]=shrink(p,k);NEW.add(n)
def icon(n,p):
    ys,xs=np.where(p[...,3]>60);p=p[ys.min():ys.max()+1,xs.min():xs.max()+1];k=122/max(p.shape[:2]);P['i_'+n]=shrink(p,k);NEW.add('i_'+n)
def split(p): # the two halves of a pair, left one first
    m=(p[...,3]>150).astype(np.uint8);n,l,st,c=cv2.connectedComponentsWithStats(m);o=sorted(range(1,n),key=lambda i:-st[i,4])[:2];o.sort(key=lambda i:c[i][0])
    out=[]
    if st[o[1],4]<8000: print('pair not separate',st[o,4])
    for i in o:
        q=p.copy();mm=cv2.dilate((l==i).astype(np.uint8),np.ones((3,3)));q[...,3]*=mm;out.append(q)
    return out
COL=[(20,500),(530,1010),(1040,1525),(1545,2050),(2050,2576)]
hd,ch,be,we,gl,sh,ov=[sheet(n) for n in('head','chest','belt','weapon','gloves','shoes','overlay')]
def cell(s,i,W=530): x0=COL[i][0];o=np.zeros((s.shape[0],W,4),np.float32);w=min(W,COL[i][1]-x0);o[:,:w]=s[:,x0:x0+w];return o
HF=[[(50,290),(75,330),(130,372),(230,397),(290,391),(345,356),(400,366),(450,325),(465,290)],[(565,290),(590,332),(650,377),(760,400),(820,387),(865,356),(920,366),(965,327),(981,290)],[(1078,290),(1105,337),(1170,382),(1280,404),(1303,376),(1335,350),(1380,358),(1415,346),(1437,365),(1482,330),(1498,290)],[(1590,290),(1620,337),(1680,374),(1738,384),(1742,368),(1800,366),(1845,318),(1885,288),(1930,312),(1995,315),(2013,290)],[(2106,290),(2130,332),(2200,372),(2252,350),(2300,368),(2322,318),(2350,330),(2385,262),(2450,292),(2503,300),(2530,290)]]
BF=[[(50,235),(90,277),(150,293),(228,296),(245,268),(300,280),(345,285),(400,264),(463,228)],[(568,193),(600,226),(660,247),(690,238),(800,254),(880,240),(950,215),(974,183)],[(1086,165),(1110,186),(1180,216),(1290,224),(1400,213),(1460,190),(1484,158)],[(1595,195),(1625,212),(1690,234),(1740,238),(1800,220),(1860,236),(1920,226),(1975,205),(2010,190)],[(2122,115),(2160,160),(2225,190),(2250,170),(2320,138),(2390,165),(2420,184),(2480,160),(2516,115)]]
def front(s,line,i): # keep only the front half of a ring
    x0=COL[i][0];q=[(x-x0,y) for x,y in line];return zero(cell(s,i),q+[(q[-1][0]+90,q[-1][1]),(620,0),(-60,0),(q[0][0]-60,q[0][1])])
for i in range(5):
    add('head%d'%i,front(hd,HF[i],i),.5);icon('head%d'%i,cell(hd,i))
    add('belt%d'%i,front(be,BF[i],i),.55);icon('belt%d'%i,cell(be,i))
    add('chest%d'%i,cell(ch,i),.6);icon('chest%d'%i,cell(ch,i))
    icon('weapon%d'%i,cell(we,i))
    if i>1:add('weapon%d'%i,cell(we,i),.85)
    a,b=split(cell(gl,i));add('gloveL%d'%i,a,.42);add('gloveR%d'%i,b,.42);icon('gloves%d'%i,cell(gl,i))
    a,b=split(cell(sh,i));icon('shoes%d'%i,cell(sh,i))
    hole=[None,[(576,210),(590,192),(630,186),(680,190),(694,212),(680,222),(640,238),(600,230)],[(1080,155),(1130,134),(1190,132),(1208,142),(1170,162),(1135,190),(1095,178)],[(1620,200),(1660,184),(1730,188),(1746,212),(1715,205),(1682,228),(1690,262),(1650,235)],[(2112,158),(2150,140),(2200,137),(2214,148),(2178,162),(2160,187),(2125,178)]][i]
    if hole:a=zero(a,[(x-COL[i][0],y) for x,y in hole])
    add('shoes%d'%i,a,.42)
    if i==0:s2=a.copy();s2[...,3]*=np.maximum(poly(a.shape,[(0,200),(200,200),(200,372),(30,372),(0,372)]),poly(a.shape,[(100,440),(180,420),(260,415),(262,490),(240,540),(180,505),(110,478)]));add('strap0',s2,.42)
add('ring',zero(cell(we,1),[(0,0),(200,0),(222,290),(290,400),(290,644),(0,644)]),.3)
add('weapon1',cell(we,1),.3);add('weapon0',cell(we,0),.3)
# shoulders: the near pauldron of each painted set
SP={2:[(335,285),(345,248),(390,250),(470,310),(530,370),(530,425),(470,440),(480,480),(440,490),(395,650),(360,668),(255,610),(155,582),(138,548),(165,515),(205,430),(240,330)],3:[(1522,262),(1560,253),(1640,310),(1690,400),(1706,455),(1665,527),(1600,505),(1545,546),(1500,522),(1440,455),(1385,466),(1333,402),(1333,375),(1385,362),(1440,310),(1530,292)],4:[(1555,1056),(1620,1065),(1680,1140),(1702,1240),(1662,1327),(1600,1312),(1530,1292),(1450,1238),(1395,1238),(1368,1172),(1378,1150),(1420,1148),(1545,1085)]}
def cutp(s,pts,m=4): x0=min(p[0] for p in pts)-m;y0=min(p[1] for p in pts)-m;x1=max(p[0] for p in pts)+m;y1=max(p[1] for p in pts)+m;q=s[y0:y1,x0:x1].copy();q[...,3]*=poly(q.shape,[(a-x0,b-y0) for a,b in pts],soft=.7);return q
for i in SP:add('shoulders%d'%i,cutp(ov,SP[i]),.36 if i==2 else .4)
lp=cutp(ch,[(568,152),(660,98),(695,99),(743,140),(728,203),(692,200),(655,212),(628,240),(592,214),(570,241),(547,216),(565,172)]);add('shoulders1',lp,.75)
def pair(p,gap=.86):
    h,w=p.shape[:2];o=np.zeros((h,int(w*(1+gap)),4),np.float32)
    for q,x in((p[:,::-1],int(w*gap)),(p,0)):
        a=q[...,3:]/255;r=o[:,x:x+w];na=a+r[...,3:]/255*(1-a);r[...,:3]=np.where(na>0,(q[...,:3]*a+r[...,:3]*r[...,3:]/255*(1-a))/np.maximum(na,1e-4),0);r[...,3:]=na*255
    return o
for i in range(5):
    q=P['shoulders%d'%i];icon('shoulders%d'%i,pair(q,1.0));q=P['pants%d'%i];icon('pants%d'%i,pair(q[:,::-1] if 0 else q[:, :],.6))
for k in [k for k in P if re.match('(gloves|weapon|shoes)\\d$',k) and k not in NEW]+['fore','headless','knuckle','grip','fist']:P.pop(k,None)
# shrine sheet: jade floor ring, incense burner, golden rings, shrine house
fx=sheet('shrine')
for n,b in dict(floor=(40,90,705,475),burner=(960,15,1290,480),rings=(90,560,640,975),shrine=(880,520,1360,975)).items():
    Image.fromarray(shrink(fx[b[1]:b[3],b[0]:b[2]],{'floor':.62,'burner':.6,'rings':.75,'shrine':.72}[n]).astype(np.uint8),'RGBA').save(ROOT+'/art/shrine-'+n+'.webp',quality=86,method=6)
# age everything a little so it sits on rice paper
for k,p in P.items():
    if k in NEW:continue
    l=lum(p)[...,None];p[...,:3]=np.clip((l+(p[...,:3]-l)*.84)*np.array([.99,.965,.92]),0,255);p[...,3]=np.where(p[...,3]<6,0,p[...,3])
# pack
def trim(p):
    ys,xs=np.where(p[...,3]>8);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1;return p[y0:y1,x0:x1],x0,y0
items=[(k,)+trim(p)+(p.shape[1],p.shape[0]) for k,p in P.items()]
items.sort(key=lambda t:-t[1].shape[0]);W=1536;x=y=rowh=0;M={};S=np.zeros((4000,W,4),np.float32)
for k,p,ax,ay,fw,fh in items:
    h,w=p.shape[:2]
    if x+w+2>W: x=0;y+=rowh+2;rowh=0
    S[y:y+h,x:x+w]=p;M[k]=[int(v) for v in (x,y,w,h,ax,ay)];x+=w+2;rowh=max(rowh,h)
S=S[:y+rowh];out=ROOT+'/art'
Image.fromarray(S.astype(np.uint8),'RGBA').save(out+'/loadout.webp',quality=86,method=6)
# write the piece positions back into loadout-sheet.js
import re
js=ROOT+'/loadout-sheet.js';src=open(js).read()
src=re.sub(r'/\* atlas:start \*/.*?/\* atlas:end \*/',lambda _:'/* atlas:start */'+json.dumps(M,separators=(',',':'))+'/* atlas:end */',src,flags=re.S)
open(js,'w').write(src)
