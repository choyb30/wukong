# the four looks of the second form's big pictures: 0 plain, 1 + name on the belt, 2 + scars on his face, 3 + scar on his arm
import numpy as np
from PIL import Image
from scipy import ndimage as nd
D='/mnt/project-files/wukong/forms/draw-wukong/';G='/home/user/wukong/'
P=lambda n:np.asarray(Image.open(D+f'wukong2-final-{n}.png').convert('RGBA')).astype(np.float32)
plain,name,sc=P('plain'),P('clean'),P('scars');H,W=name.shape[:2]
best=None
for dy in range(-4,5):
    for dx in range(-4,5):
        t=np.zeros_like(name);h,w=sc.shape[:2];Y0,X0=max(0,dy),max(0,dx);u=sc[max(0,-dy):,max(0,-dx):][:H-Y0,:W-X0];t[Y0:Y0+len(u),X0:X0+u.shape[1]]=u
        e=np.abs(t[100:900,60:560]-name[100:900,60:560]).mean()
        if best is None or e<best[0]:best=(e,dx,dy,t)
print(best[:3]);t=best[3];d=nd.gaussian_filter(np.abs(t-name)[...,:3].sum(2),2);m=(d>38)&(name[...,3]>200);l,n=nd.label(nd.binary_dilation(m,iterations=4))
for i,s in enumerate(nd.find_objects(l)):
    k=(l[s]==i+1).sum()
    if k>150:print(i,k,s[1].start,s[0].start,s[1].stop,s[0].stop)
np.save('/tmp/s2/sc.npy',t)
Image.fromarray(np.hstack([name,t,np.dstack([d*3]*3+[d*0+255])]).clip(0,255).astype(np.uint8)).crop((0,0,W*3,620)).save('/tmp/s2/sc.png')
# scars only, taken over from the third picture
def take(a,boxes):
    a=a.copy()
    for x0,y0,x1,y1 in boxes:
        k=np.zeros((H,W),np.float32);k[y0:y1,x0:x1]=1;k*=nd.binary_dilation(d>30,iterations=5);k=nd.gaussian_filter(k,1.5)[...,None];a[...,:3]=a[...,:3]*(1-k)+t[...,:3]*k
    return a
FACE,ARM=(232,128,330,248),(376,385,456,532)
looks=[plain,name,take(name,[FACE]),take(name,[FACE,ARM])]
yy,xx=np.mgrid[:H,:W]
def clean(A):
    A=A.copy();R,Gr,B,al=A.transpose(2,0,1);near=nd.distance_transform_edt(al>128);L=A[...,:3]@[.3,.6,.1]
    # pink rim of the cut-out turns brown
    w=np.clip((9-near)/4,0,1)*np.clip((B-Gr*.8)/10,0,1)*np.clip((R-Gr*1.12)/12,0,1)*np.clip((150-L)/40,0,1);A[...,:3]=A[...,:3]*(1-w[...,None])+np.clip(L[...,None]*np.array([1.2,.93,.66])*.75,0,255)*w[...,None]
    # wheat: from the corner of his mouth (222,272) down to (112,375)
    ax,ay,bx,by=222,272,112,378;n2=(bx-ax)**2+(by-ay)**2;q=((xx-ax)*(bx-ax)+(yy-ay)*(by-ay))/n2;off=np.abs((xx-ax)*(by-ay)-(yy-ay)*(bx-ax))/n2**.5
    z=(q>0)&(q<1.03)&(off<np.where(q<.42,8,24))&(al>20)&(R>Gr*1.1);z&=(q>.42)|((R-Gr>40)&(L<135))|(off<3)
    s=np.clip((L-50)/125,0,1)[...,None];col=np.array([74,48,24])*(1-s)+np.array([226,184,100])*s;A[z,:3]=col[z];return A
looks=[Image.fromarray(clean(a).clip(0,255).astype(np.uint8)) for a in looks];b=looks[0].getbbox();b=(0,b[1],W,b[3])
# a looser stance: the painting stands square to the viewer, so the head tips one way, the shoulders the other, and the hips
# go out over one leg. Feet stay where they are. TIP = degrees and OUT = how far sideways, at each height HT.
HT,TIP,OUT=[0,250,330,430,650,760,900,1060,1190,H],[9,9,1,-8,6,8,4,1,0,0],[24,6,2,8,42,44,32,13,0,0]
def stance(im):
    from scipy.interpolate import PchipInterpolator as C
    a=np.asarray(im).astype(np.float32);a=np.pad(a,((0,0),(0,60),(0,0)));a[...,:3]*=a[...,3:]/255
    Y,X=np.mgrid[:H,:W+60].astype(np.float32);tip,out=C(HT,np.radians(TIP)),C(HT,OUT);x,y=X.copy(),Y.copy()
    for _ in range(25):
        q=np.clip(y,0,H-1);t=tip(q);r=np.clip(x-242,-250,250);x,y=X-out(q)+r*(1-np.cos(t)),Y-r*np.sin(t)
    o=np.dstack([nd.map_coordinates(a[...,i],[y,x],order=3 if i<3 else 1,prefilter=i<3) for i in range(4)]);o[...,:3]=o[...,:3]*255/np.maximum(o[...,3:],1);return Image.fromarray(o.clip(0,255).astype(np.uint8))
square=looks;looks=[stance(i) for i in looks]
def lay(big,size,height,cx,foot,sq=1):   # cx = where the middle of his body goes (242 in the painting)
    k=height/(b[3]-b[1]);i=big.convert('RGBa').resize((round(big.width*k),round(H*k*sq)),Image.LANCZOS).convert('RGBA');o=Image.new('RGBA',size);o.alpha_composite(i,(round(cx-242*k),max(0,round(foot-b[3]*k*sq))));return o
if __name__=='__main__':
    for j,big in enumerate(looks):
        p=[lay(big,(840,840),824,430,836),lay(big,(840,840),824,430,836,.985)]
        p[0].save(G+f'art/portrait-second-{j}.webp',save_all=True,append_images=p[1:],duration=700,loop=0,quality=88,method=6)

    lay(looks[0],(1400,1260),1228,604,1245).save(G+'art/opening-wukong-second.webp',quality=86,method=6)
    w=Image.new('RGB',(1720,1000),'#8a9a5b')
    for j,big in enumerate(looks):
        i=lay(big,(430,840),824,190,836);w.paste(i,(j*430,20),i);c=big.crop((60,0,500,560)).resize((110,140));w.paste(c,(j*430+10,850),c)
    w.save('/tmp/s2/looks.png')
