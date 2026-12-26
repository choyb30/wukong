# HITTING ON THE MOVE, third form. From fr: legs0-3 without the belt's strips, and for every attack picture a "top":
# head, arms, belt, skirt and strips without trousers, feet and tail. Both are laid together at the belt.
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
BELT=dict(legs0=(5,-130),legs1=(7,-135),legs2=(10,-130),legs3=(3,-135),jab0=(8,-125),jab1=(0,-122),hook=(-2,-125),attack3=(5,-122),s_coil=(5,-106),s_half=(5,-108),s_thrust=(15,-110),s_sw1=(12,-99),s_sw2=(-2,-115),s_sw3=(-2,-110),s_sm1=(0,-111),s_sm2=(0,-106),s_sm3=(0,-102),s_up=(-10,-123))   # rough; belt() finds the middle of the sash
# parts below the belt that stay (hands), and parts above it that go (tail); x, y from the feet
KEEP={}
DROP={}
def belt(e,near):
    f,x,y=e;a,red,g,on=split(f);Y,X=np.mgrid[:f.height,:f.width];q=red&(abs(X-x-near[0])<42)&(abs(Y-y-near[1])<20);n=q.sum(1);r=np.nonzero(n>n.max()*.6)[0];c=np.nonzero(q[r[0]:r[-1]+1].any(0))[0]
    return round((c[0]+c[-1])/2-x),round((r[0]+r[-1])/2-y)
def split(f):
    a=np.asarray(f).astype(np.float32);r,g,b,al=a.transpose(2,0,1);on=al>90
    red=on&(r>g*1.55)&(r>75)&(b<g*1.25);green=on&(g>=r*.93)&(g>b*1.2)&(g>45)
    return a,red,green,on
def poly(f,x,y,lists):
    m=Image.new('L',f.size);d=ImageDraw.Draw(m)
    for q in lists:d.polygon([(px+x,py+y) for px,py in q],fill=1)
    return np.asarray(m)>0
def top(n,e):
    f,x,y=e;a,red,green,on=split(f);bx,by=BELT[n];Y,X=np.mgrid[:f.height,:f.width];hands=poly(f,x,y,KEEP.get(n,[]))
    red=nd.binary_opening(red,iterations=1);belt=on&(Y<y+by+8)&(np.abs(X-x-bx)<31+(Y<y+by)*4)
    keep=(Y<y+by-3)|belt&(Y<y+by+12)|hands
    out=(Y>y+by-14)&(np.abs(X-x-bx)>33)&~hands;keep&=~(out&nd.binary_dilation(red,iterations=3))   # strips that fly to the side
    keep&=~poly(f,x,y,DROP.get(n,[]));l,k=nd.label(keep&(a[...,3]>40));sz=nd.sum(l>0,l,range(1,k+1));keep&=~np.isin(l,1+np.nonzero(sz<60)[0])
    m=nd.gaussian_filter(keep.astype(np.float32),.6);a[...,3]*=np.where(keep,np.clip(m*1.6,0,1),0)
    return Image.fromarray(a.astype(np.uint8)),x,y
def legs(n,e):
    f,x,y=e;a=np.asarray(f).copy();a[:int(y+BELT[n][1]-4),:,3]=0;return Image.fromarray(a),x,y
if __name__=='__main__':
    import pickle,sys
    fr=pickle.load(open('fr0.pkl','rb'))
    for k in BELT:BELT[k]=belt(fr[k],BELT[k]);L=[legs(f'legs{i}',fr[f'legs{i}']) for i in range(4)];K=list(BELT)[4:]
    W=Image.new('RGB',(9*200,4*270),'#8a9a5b');g=ImageDraw.Draw(W)
    def put(e,ox,oy):W.paste(e[0],(round(ox-e[1]),round(oy-e[2])),e[0])
    for i in range(4):put(L[i],110+i*200,260)
    for j,n in enumerate(K):
        t=top(n,fr[n]);c=j+4;put(t,c%9*200+100,c//9*270+260);g.text((c%9*200+5,c//9*270+5),n)
        c=j+18;i=j%4;ox,oy=c%9*200+100,c//9*270+260;put(L[i],ox,oy);h=BELT[f'legs{i}'];put(t,ox+h[0]-BELT[n][0],oy+h[1]-BELT[n][1])
    W.save('tops.png')
