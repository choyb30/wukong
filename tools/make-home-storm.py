# The thunderstorm of the normal Home Screen: the storm sky painted in Google Flow (project files, wukong/training-grounds/storm/storm-flow.png)
# behind the peaks, hills and trees of art/home-ui/mountain_extended.jpg.
# python3 -I tools/make-home-storm.py SKY.png BOLTS.webp art/home-ui
#   SKY = the storm without lightning, BOLTS = the lightning, both from tools/training-grounds/storm.py
import sys,numpy as np,cv2
from PIL import Image
UP=62                       # the storm sits this much higher, so its bolt starts under the title
GROUND=(.60,.66,.68)        # how the land darkens
load=lambda f,m:np.asarray(Image.open(f).convert(m)).astype(np.float32)
P=load('art/home-ui/mountain_extended.jpg','RGB');H,W=P.shape[:2]
sky=load(sys.argv[1],'RGB')[:,::-1];k=W/sky.shape[1]                # mirrored: the big bolt left, clear of the tall peak
sky=cv2.resize(sky,(W,round(sky.shape[0]*k)),interpolation=cv2.INTER_AREA)
top=round(0*k)+UP;S=sky[top:top+1500];S=np.pad(S,((0,max(0,H-len(S))),(0,0),(0,0)),mode='edge')
# the paper's own colour, row by row, from the empty middle
row=np.median(P[:900,350:620],1);paper=np.empty((H,1,3),np.float32);paper[:600]=cv2.GaussianBlur(row[:600,None],(1,81),0).reshape(600,1,3);paper[600:]=paper[599]
wash=np.clip(P/np.maximum(paper,1),0,1.03)                          # only what was painted on the paper
wash[:430,:640]=1;wash[:180]=1;wash[:270,960:]=1                      # nothing is painted there, only stained paper
# sky = pale and joined to the top, also through gaps between branches
pale=(wash.min(2)>.90).astype(np.uint8);pale[900:]=0
pale=cv2.morphologyEx(pale,cv2.MORPH_OPEN,np.ones((3,3)))
n,lab,st,_=cv2.connectedComponentsWithStats(pale);main=lab[300,400]
isky=np.zeros((H,W),np.float32)
for i in range(1,n):
    if i==main or (st[i,4]>25 and st[i,1]+st[i,3]<840):isky[lab==i]=1
peak=np.zeros((H,W),np.float32);peak[150:640,690:]=1;peak=cv2.GaussianBlur(peak,(0,0),18)
body=np.clip((1-cv2.GaussianBlur(wash.min(2),(0,0),5))/.16,0,1)     # how solid the misty peak is
a=cv2.GaussianBlur(isky,(0,0),1.1);a=a*(1-peak)+(1-body)*peak
hard=np.zeros((H,W),bool);hard[430:,850:]=1;sat=(wash.min(2)<.62)&hard;a[cv2.dilate(sat.astype(np.uint8),np.ones((3,3)))>0]=0
a*=np.clip((860-np.arange(H))/170,0,1)[:,None]                    # near the hills the sky melts into mist
a3=a[...,None]
land=np.array(GROUND,np.float32)*255;ys=np.arange(H)[:,None,None]
far=np.clip((900-ys)/500,0,1);tone=land*(1+.18*far)*(1-.34*peak[...,None])        # the peak stands dark against the clouds
back=S*a3+tone*(1-a3)
out=np.clip(back*wash,0,255)
Image.fromarray(out.astype(np.uint8)).save(sys.argv[3]+'/mountain-storm.webp',quality=80,method=6)
b=load(sys.argv[2],'RGBA')[:,::-1];full=np.zeros((sky.shape[0]+200,W,4),np.float32);k2=W/1180
bb=cv2.resize(b,(W,round(540*k2)),interpolation=cv2.INTER_AREA);y=round(380*k2);full[y:y+len(bb)]=bb;full=full[top:]
full=np.pad(full,((0,max(0,H-len(full))),(0,0),(0,0)))[:H];full[...,3]*=a*np.clip((800-np.arange(H))/80,0,1)[:,None]
Y0,Y1=200,760;Image.fromarray(full[Y0:Y1].clip(0,255).astype(np.uint8)).save(sys.argv[3]+'/storm-bolts.webp',quality=86,method=6)
print('bolts: top',Y0,'height',Y1-Y0,'of',W,H)
