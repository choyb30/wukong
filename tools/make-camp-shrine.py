# The Camp Shrine (art/shrine-shrine.webp) and the jade ring under Wukong's feet (art/shrine-floor.webp), in the style of the start camp.
# The shrine is the small front-on shrine of the Underworld sheet in warm colours: sand stone, a red-brown roof, a warm flame. Run from the game folder.
import io,re,subprocess,cv2,numpy as np
from PIL import Image
FROM='9ab9c20'
def src(n):return Image.open(io.BytesIO(subprocess.run(['git','show',FROM+':art/'+n+'.webp'],capture_output=True,check=True).stdout)).convert('RGBA')
def ab(h):return cv2.cvtColor(np.array([[[int(h[i:i+2],16)/255 for i in (1,3,5)]]],np.float32),cv2.COLOR_RGB2LAB)[0,0]
def lab(a):return cv2.cvtColor(a[...,:3].astype(np.float32)/255,cv2.COLOR_RGB2LAB)
def rgb(l):return (cv2.cvtColor(l.astype(np.float32),cv2.COLOR_LAB2RGB)*255).clip(0,255)
def shrine():
    a=np.asarray(src('underworld-props').crop((1440,1444,1627,1715)))
    a=cv2.resize(a,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC);H,W=a.shape[:2]
    L=lab(a);g=np.clip((-L[...,1]-5)/9,0,1);g[:180]=0   # g = the green flame and its glow
    g=cv2.GaussianBlur(g.astype(np.float32),(0,0),1.5)[...,None];l=L[...,0]
    line=np.clip((30-l)/12,0,1)[...,None]
    base=np.dstack([np.clip(l*1.06+5,0,88)]+[np.full_like(l,v) for v in (2,19)])          # sand stone
    roof=np.zeros((H,W),np.uint8)
    for p in ([(184,34),(214,46),(376,124),(362,170),(318,164),(186,70),(50,164),(10,170),(0,124),(154,46)],[(160,0),(212,0),(214,64),(160,64)]):cv2.fillPoly(roof,[np.array(p,np.int32)],255)
    r=(cv2.GaussianBlur(roof,(0,0),1.2)/255.)[...,None];t=ab('#a5482f')
    base=base*(1-r)+np.dstack([np.clip(t[0]+(l-62)*.75,8,80),np.full_like(l,t[1]),np.full_like(l,t[2])])*r
    k=np.clip((l-45)/48,0,1);fire=np.dstack([50+k*45,34-k*30,46+k*4])                        # orange to pale yellow
    x=base*(1-g)+fire*g
    in_=np.zeros((H,W),np.uint8);cv2.fillPoly(in_,[np.array([(118,372),(118,212),(146,186),(226,186),(256,212),(256,372)],np.int32)],255)
    q=(cv2.GaussianBlur(in_,(0,0),1.5)/255.)[...,None]*(1-np.clip((l-62)/14,0,1))[...,None]
    yy,xx=np.mgrid[0:H,0:W];glow=np.exp(-(((xx-187)/52)**2+((yy-318)/66)**2))
    x=x*(1-q)+np.dstack([20+glow*42,12+glow*16,16+glow*36])*q                                   # the niche, warm round the flame
    ink=ab('#2b1d14');x=x*(1-line)+ink*line
    al=np.clip((a[...,3].astype(np.float32)-90)/110,0,1)*255;out=np.dstack([rgb(x),al]).astype(np.uint8)
    Image.fromarray(out).resize((W//2,H//2),3).save('art/shrine-shrine.webp',quality=92,method=6)
def floor():
    a=np.asarray(src('shrine-floor'));L=lab(a)                                                # only the swirls of wind, no painted slabs
    m=np.clip((L[...,0]-58)/12,0,1)*np.clip((-L[...,1]-7)/7,0,1)*(a[...,3]/255.)
    m=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.1);m=np.clip((m-.3)/.25,0,1)
    n,lb,st,_=cv2.connectedComponentsWithStats((m>.3).astype(np.uint8));m=m*(st[lb,4]>60)
    edge=cv2.dilate(m.astype(np.float32),np.ones((3,3)));line=ab('#3f5b3c');fill=ab('#cfe6c4')
    col=np.where((m>.5)[...,None],fill,line)
    Image.fromarray(np.dstack([rgb(np.broadcast_to(col,L.shape).copy()),edge*235]).astype(np.uint8)).save('art/shrine-floor.webp',quality=92,method=6)
shrine();floor()
