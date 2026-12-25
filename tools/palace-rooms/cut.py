# Cuts the pieces for the six palace rooms into /tmp/palace-rooms, in the colours of the matched palace sheets.
# Order: python3 tools/palace-rooms/cut.py, then node tools/palace-rooms/build.js (writes art/palace-room-0 to 5).
import os
ART=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','art'))+'/'
os.makedirs('/tmp/palace-rooms',exist_ok=True);os.chdir('/tmp/palace-rooms')
import numpy as np,cv2
from PIL import Image
ground=Image.new('RGB',(2700,5790))
for j in range(7):
    for i in range(3):ground.paste(Image.open(f'{ART}palace-ground-{j}-{i}.webp').convert('RGB'),(i*900,j*900))
S='/mnt/project-files/wukong/dragon-palace/art-src/'
G=np.asarray(ground)
def lab(a):return cv2.cvtColor(np.float32(a)/255,cv2.COLOR_RGB2LAB)
def match(a,ref,m=None):
    A=lab(a);R=lab(ref).reshape(-1,3);v=A[m] if m is not None else A.reshape(-1,3)
    A=(A-v.mean(0))*np.minimum(R.std(0)/v.std(0),1.1)+R.mean(0)
    return np.uint8(np.clip(cv2.cvtColor(np.float32(A),cv2.COLOR_LAB2RGB),0,1)*255)
f=np.asarray(Image.open(S+'floors.jpg').convert('RGB'))
mag=lambda a:(np.minimum(a[...,0],a[...,2]).astype(int)-a[...,1])>60
sq=f[40:920,20:980];ys,xs=np.where(~mag(sq));sq=sq[ys.min()+3:ys.max()-3,xs.min()+3:xs.max()-3];print(sq.shape)
yard=G[2499:3162,675:1350]
fl=match(sq,yard);Image.fromarray(np.rot90(fl).copy()).save('floor.png')
st=np.asarray(Image.open(S+'stairs.jpg').convert('RGB'))[280:940,40:560];m=mag(st)
m=cv2.dilate(np.uint8(m),np.ones((3,3)))>0
ref=G[2274:2490,1230:1470]
o=match(st,ref,~m);al=cv2.GaussianBlur(np.uint8(~m)*255,(0,0),.8);ys,xs=np.where(~m)
Image.fromarray(np.dstack([o,al])[ys.min():ys.max(),xs.min():xs.max()]).save('stairs.png')
Image.fromarray(G[1440:2080,920:1780]).save('sea.png')
P=Image.open(ART+'palace-props.webp').convert('RGBA')
for k,b in dict(lion=[1011,1184,117,177],banner=[912,1184,95,177],lamp=[274,1480,56,133],coral=[334,1480,130,133],reef=[468,1480,130,129],fan=[127,1480,143,139],clam=[602,1480,138,126],kelp=[662,1184,115,218]).items():
    P.crop((b[0],b[1],b[0]+b[2],b[1]+b[3])).save(k+'.png')
# big versions of the props, from the first painting, in the matched sheet's colours
A=np.asarray(Image.open(S+'props.jpg').convert('RGB'));B=np.asarray(Image.open(S+'stairs.jpg').convert('RGB'))
n,L,st,_=cv2.connectedComponentsWithStats(np.uint8(cv2.erode(np.uint8(~mag(A)),np.ones((3,3)))))
for i in range(1,n):
    x,y,w,h,ar=st[i]
    if ar>4000:print(i,x,y,w,h)
n2,L2,st2,_=cv2.connectedComponentsWithStats(np.uint8(cv2.erode(np.uint8(~mag(B)),np.ones((3,3)))))
for i in range(1,n2):
    x,y,w,h,ar=st2[i]
    if ar>4000:print('b',i,x,y,w,h)
def big(name,src,LL,ss,cx,cy):
    i=LL[cy,cx];x,y,w,h,_=ss[i];m=cv2.dilate(np.uint8(LL[y-4:y+h+4,x-4:x+w+4]==i),np.ones((3,3)));c=src[y-4:y+h+4,x-4:x+w+4]
    r=np.asarray(Image.open(name+'.png'));o=match(c,r[...,:3][r[...,3]>200].reshape(1,-1,3),m>0)
    al=cv2.GaussianBlur(np.uint8((m>0)&(~mag(c)|(name!='fan')))*255,(0,0),.9);Image.fromarray(np.dstack([o,al])).save(name+'.png');print(name,w,h)
q=2251/590
for k,cx,cy in (('clam',1000,55),('lion',1143,205),('coral',636,210),('fan',707,200),('reef',775,200)):big(k,A,L,st,int((cx-594)*q),int(cy*q))
for k,cx,cy in (('lamp',1686,475),('banner',1740,455)):big(k,B,L2,st2,int((cx-1188)*q),int((cy-254)*q))

d=G[4335:4800,1125:1575];h,w=d.shape[:2];Y,X=np.mgrid[:h,:w];al=np.uint8(np.clip(218-np.hypot(X-w/2,Y-233),0,1)*255);Image.fromarray(np.dstack([d,al])).save('seal.png')
C=np.asarray(Image.open(S+'buildings.jpg').convert('RGB'));D=np.asarray(Image.open(S+'floors2.jpg').convert('RGB'));H=np.asarray(Image.open(S+'people.jpg').convert('RGB'))
def comps(a):return cv2.connectedComponentsWithStats(np.uint8(cv2.erode(np.uint8(~mag(a)),np.ones((3,3)))))[1:3]
BX=dict(palace=[0,0,797,799],gate=[0,803,659,377],queen=[663,803,513,333],library=[1180,803,422,323],guards=[0,1184,312,292],halberd=[1132,1184,69,170],fork=[1205,1184,63,163],sword=[1522,1184,63,156],rack=[1589,1184,138,150],chest=[897,1480,97,99],stand=[1154,1480,59,61],spire=[781,1184,127,218],rocks=[744,1480,149,105],weed=[0,1480,123,146])
for k,b in BX.items():P.crop((b[0],b[1],b[0]+b[2],b[1]+b[3])).save(k+'.png')
F=Image.open(ART+'palace-people.webp').convert('RGBA');F.crop((1089,0,1195,172)).save('turtle.png')
lc,sc=comps(C);lh,sh=comps(H)
def B2(k,src,LL,ss,ox,oy,cx,cy):big(k,src,LL,ss,int((cx-ox)*q),int((cy-oy)*q))
for k,cx,cy in (('palace',117,150),('library',310,90),('queen',490,100),('guards',315,170),('gate',513,170)):B2(k,C,lc,sc,0,0,cx,cy)
for k,cx,cy in (('sword',1485,460),('fork',1534,470),('halberd',1583,470),('stand',1635,475),('rack',1725,375)):B2(k,B,L2,st2,1188,254,cx,cy)
for k,cx,cy in (('chest',1078,212),('spire',1018,200),('rocks',950,208),('weed',884,215)):B2(k,A,L,st,594,0,cx,cy)
B2('turtle',H,lh,sh,1188,0,1248,200)
ld,sd=comps(D);i=ld[int((380-254)*q),int((1100-594)*q)];x,y,w,h,_=sd[i];c=D[y+3:y+h-3,x+3:x+w-3];Image.fromarray(c.copy()).save('rug.png');print('rug',w,h)
# the deep below the ramparts, and the ridge dragon off the palace roof for the top of the wall
Image.fromarray(G[3600:3930,120:1180]).save('deep.png')
pal=Image.open('palace.png');w,h=pal.size;f=w/797
d=pal.crop((int(236*f),int(6*f),int(352*f),int(99*f)));d.save('dragon.png');print(d.size[0]/d.size[1])
x,y,w,h,_=sh[lh[int(200*q),int((1248-1188)*q)]];t=H[y-3:y+h+3,x-3:x+w+3];m=~mag(t);L_=lab(t);L_[...,1:]*=.85;L_[...,0]=L_[...,0]*.92+8
Image.fromarray(np.dstack([np.uint8(np.clip(cv2.cvtColor(np.float32(L_),cv2.COLOR_LAB2RGB),0,1)*255),cv2.GaussianBlur(np.uint8(m)*255,(0,0),.9)])).save('turtle.png')
# ---- The sheets painted for the rooms (Google Flow, 25 December), already in the right colours ----
def sheet(file,names,least=900):
    a=np.asarray(Image.open(S+file).convert('RGB'));m=~((np.minimum(a[...,0],a[...,2]).astype(int)-a[...,1])>70);m[:4]=m[-4:]=0;m[:,:4]=m[:,-4:]=0
    n,L,s,c=cv2.connectedComponentsWithStats(np.uint8(m));got=[i for i in range(1,n) if s[i][4]>least]
    for k,(px,py) in names.items():
        i=min(got,key=lambda i:0 if s[i][0]<=px<s[i][0]+s[i][2] and s[i][1]<=py<s[i][1]+s[i][3] else 1e6+abs(c[i][0]-px)+abs(c[i][1]-py))
        x,y,w,h,_=s[i];b=[max(0,y-2),y+h+2,max(0,x-2),x+w+2];q=a[b[0]:b[1],b[2]:b[3]].astype(np.float32)
        al=np.float32(m[b[0]:b[1],b[2]:b[3]]);al=cv2.resize(al,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC);al=np.clip((cv2.GaussianBlur(al,(0,0),1.4)-.5)*2.4,0,1)
        q=np.clip(cv2.resize(q,None,fx=2,fy=2,interpolation=cv2.INTER_LANCZOS4),0,255)
        spill=np.clip(np.minimum(q[...,0],q[...,2])-q[...,1]-4,0,None);near=cv2.dilate(np.float32(al<.6),np.ones((21,21)));q[...,0]-=spill*near;q[...,2]-=spill*near   # magenta left on the edges
        Image.fromarray(np.dstack([np.uint8(q),np.uint8(al*255)])).save(k+'.png');print(k,w,h)
sheet('room-walls.jpg',dict(dragonpillar=(105,240),pillar=(245,240),curtain=(400,150),lattice=(625,220),moon=(740,370),beam=(260,500),wallpiece=(260,660),steps=(720,690),pearl=(985,600)))
sheet('room-furniture.jpg',dict(tall=(145,220),low=(400,330),chimes=(625,380),cabinet=(810,230),burner=(985,320),banquet=(270,500),desk=(180,700),cushion=(455,715),vase=(620,700),armour=(975,620)))
sheet('room-extras.jpg',dict(ramparts=(100,250),planter=(780,430),kelppot=(975,430),fish=(185,700),buns=(460,720),peaches=(755,720),pot=(965,670)))
# one battlement less on the left, so the wall stops clear of the dragon medallion
q=np.asarray(Image.open('ramparts.png'));Image.fromarray(q).save('ramparts-full.png');Image.fromarray(np.concatenate([q[:,:124],q[:,284:]],1)).save('ramparts.png')
# magenta left on the edges of the older buildings and props
for k in ('palace','library','queen','guards','gate','lamp','banner','fork','rack','halberd','chest','dragon','clam'):
    q=np.asarray(Image.open(k+'.png').convert('RGBA')).astype(np.float32);near=cv2.dilate(np.float32(np.pad(q[...,3],1)<150),np.ones((9,9)))[1:-1,1:-1]
    spill=np.clip(np.minimum(q[...,0],q[...,2])-q[...,1],0,None)*near;q[...,0]-=spill;q[...,2]-=spill;Image.fromarray(np.uint8(q)).save(k+'.png')
a=np.asarray(Image.open(S+'room-floors.jpg').convert('RGB'))
for k,(x0,y0,x1,y1,mx,my) in dict(wood=(57,11,484,389,0,1),slate=(550,11,1064,389,1,1),rose=(69,470,471,740,0,0),teal=(631,507,983,702,0,0)).items():
    t=a[y0:y1,x0:x1]   # cut on the joints, or mirrored, so that it repeats without a seam
    if mx:t=np.concatenate([t,t[:,::-1]],1)
    if my:t=np.concatenate([t,t[::-1]],0)
    Image.fromarray(t).save('floor-'+k+'.png')
