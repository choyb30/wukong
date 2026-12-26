# the four looks of the third form's big pictures: 0 plain, 1 + name on the sash, 2 + scars on his face, 3 + scar on his arm.
# The painting (arms crossed, from cut-third.py in the project files) has the scars; here they are painted out for the early looks.
import cv2,numpy as np
from PIL import Image
from scipy import ndimage as nd
D='/mnt/project-files/wukong/forms/draw-wukong/';G='/home/user/wukong/'
P=lambda n:np.asarray(Image.open(D+f'wukong3-crossed-{n}.png').convert('RGBA'))
scars,named=P('plain'),P('final');H,W=scars.shape[:2]
# where the marks are, in the painting's own pixels
BROW=[(364,170),(380,206),(382,216),(371,216),(366,198),(361,173)]
ARM=[[(579,490),(576,504),(567,524),(553,553),(533,569),(513,586),(513,580),(532,560),(536,551),(535,535),(542,535),(556,527),(568,505)],[(588,517),(586,530),(576,560),(562,583),(541,599),(518,612),(517,606),(545,580),(564,554),(578,530)],[(582,567),(577,590),(567,607),(546,622),(527,636),(527,630),(546,614),(558,597),(573,577)]]
def wipe(a,polys,r=4):
    m=np.zeros((H,W),np.uint8)
    for p in polys:cv2.fillPoly(m,[np.array(p,np.int32)],255)
    m=cv2.dilate(m,np.ones((5,5),np.uint8));m[:,:][(np.arange(H)[:,None]<244)&(np.arange(H)[:,None]>216)&(np.arange(W)[None]<420)]=0   # wide enough for the soft edge, but never his eye
    q=cv2.inpaint(a[...,:3].copy(),m,r,cv2.INPAINT_TELEA).astype(np.float32);k=nd.gaussian_filter((m>0).astype(np.float32),.8)[...,None]
    g=np.random.default_rng(1).normal(0,1.2,(H,W,1));o=a.copy();o[...,:3]=(a[...,:3]*(1-k)+(q+g)*k).clip(0,255);return o
def cheek(a):   # under his eye: every row filled from the skin left and right of the two marks, so his lash line does not smear down
    o=a.copy();q=a[...,:3].astype(np.float32);x0,x1=362,394
    L=nd.gaussian_filter1d(q[:,x0-5:x0].mean(1),4,axis=0);R=nd.gaussian_filter1d(q[:,x1:x1+4].mean(1),4,axis=0);R[257:]=R[256];t=np.linspace(0,1,x1-x0)[None,:,None]
    k=np.zeros((H,W),np.float32);k[246:279,x0:x1]=1;k=nd.gaussian_filter(k,1.1)[:,x0:x1,None];f=L[:,None]*(1-t)+R[:,None]*t
    o[:,x0:x1,:3]=(q[:,x0:x1]*(1-k)+f*k).clip(0,255);return o
def warm(a):   # the pink rim of the cut-out and of the lines turns brown, like his other pictures
    A=a.astype(np.float32);R,Gr,B=A[...,0],A[...,1],A[...,2];L=A[...,:3]@[.3,.6,.1]
    near=nd.distance_transform_edt(A[...,3]>128);w=np.clip((B-Gr)/8,0,1)*np.clip((R-Gr*1.12)/12,0,1)*np.clip((95-L)/30,0,1);w=np.maximum(w,np.clip((6-near)/3,0,1)*np.clip((B-Gr*.8)/10,0,1)*np.clip((150-L)/40,0,1))
    yy,xx=np.mgrid[:H,:W];z=(xx>120)&(xx<262)&(yy>345-(xx-120)*.35)&(yy<568-(xx-120)*1.2)&(L>120)&(R>Gr*1.08);z=nd.gaussian_filter(z.astype(np.float32),.7)[...,None];s=np.clip((L-90)/110,0,1)[...,None];A[...,:3]=A[...,:3]*(1-z)+(np.array([140,98,44])*(1-s)+np.array([228,188,106])*s)*z   # wheat gold, not pink
    A[...,:3]=A[...,:3]*(1-w[...,None])+(L[...,None]*np.array([1.25,.93,.68])).clip(0,255)*w[...,None];return A.clip(0,255).astype(np.uint8)
noarm=wipe(scars,ARM);clean=cheek(wipe(noarm,[BROW]))
sash=(np.abs(named.astype(int)-scars).sum(2)>6)[...,None]
name=lambda a:np.where(sash,named,a)
looks=[Image.fromarray(warm(a)) for a in (clean,name(clean),name(noarm),named)];b=looks[0].getbbox()
MID=364   # the middle of his body in the painting
def lay(big,size,height,cx,foot,sq=1):
    k=height/(b[3]-b[1]);i=big.convert('RGBa').resize((round(W*k),round(H*k*sq)),Image.LANCZOS).convert('RGBA');o=Image.new('RGBA',size);o.alpha_composite(i,(round(cx-MID*k),max(0,round(foot-b[3]*k*sq))));return o
if __name__=='__main__':
    for j,big in enumerate(looks):
        p=[lay(big,(840,840),824,420,836),lay(big,(840,840),824,420,836,.985)]
        p[0].save(G+f'art/portrait-third-{j}.webp',save_all=True,append_images=p[1:],duration=700,loop=0,quality=88,method=6)
    lay(looks[0],(1400,1260),1228,690,1245).save(G+'art/opening-wukong-third.webp',quality=86,method=6)
    w=Image.new('RGB',(1720,1300),'#8a9a5b')
    for j,big in enumerate(looks):
        i=lay(big,(430,840),824,190,836);w.paste(i,(j*430,10),i);c=big.crop((160,60,610,680)).resize((319,440));w.paste(c,(j*430+50,855),c)
    w.save('/tmp/t3/b/looks.png')
