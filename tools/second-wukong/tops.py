# HITTING ON THE MOVE, second form. From fr: legs0-3 without the belt's strips, and for every attack picture a "top":
# head, arms, belt, skirt and strips without trousers, feet and tail. Both are laid together at the belt.
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
BELT=dict(legs0=(-3,-128),legs1=(1,-130),legs2=(1,-130),legs3=(-1,-132),jab0=(-4,-125),jab1=(3,-125),hook=(2,-125),attack3=(6,-120),
 s_coil=(5,-103),s_half=(10,-103),s_thrust=(8,-105),s_sw1=(5,-98),s_sw2=(-5,-117),s_sw3=(0,-108),s_sm1=(-3,-110),s_sm2=(1,-108),s_sm3=(5,-103),s_up=(-13,-123))
# parts below the belt that stay (hands), and parts above it that go (tail); x, y from the feet
KEEP=dict(jab0=[[(26,-150),(80,-150),(80,-114),(30,-114)],[(-80,-150),(-36,-150),(-36,-116),(-80,-116)]],attack3=[[(-62,-140),(-22,-140),(-12,-96),(-32,-92),(-62,-104)],[(38,-150),(90,-150),(90,-82),(52,-82),(38,-105)]],s_coil=[[(-90,-140),(-40,-140),(-38,-98),(-90,-98)],[(34,-140),(90,-140),(90,-92),(40,-92)]],s_half=[[(-50,-140),(6,-140),(12,-102),(-50,-102)],[(38,-140),(100,-140),(100,-92),(42,-92)]])
DROP=dict(s_sw1=[[(-110,-125),(-52,-125),(-40,-90),(-40,0),(-110,0)]])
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
    red=nd.binary_opening(red,iterations=1);belt=nd.binary_dilation(red&(np.abs(Y-y-by)<11)&(np.abs(X-x-bx)<33),iterations=2)
    keep=(Y<y+by-3)|belt&(Y<y+by+12)|hands
    out=(Y>y+by-14)&(np.abs(X-x-bx)>33)&~hands;keep&=~(out&nd.binary_dilation(red,iterations=3))   # strips that fly to the side
    keep&=~poly(f,x,y,DROP.get(n,[]));l,k=nd.label(keep&(a[...,3]>40));sz=nd.sum(l>0,l,range(1,k+1));keep&=~np.isin(l,1+np.nonzero(sz<60)[0])
    m=nd.gaussian_filter(keep.astype(np.float32),.6);a[...,3]*=np.where(keep,np.clip(m*1.6,0,1),0)
    return Image.fromarray(a.astype(np.uint8)),x,y
def legs(n,e):
    f,x,y=e;a=np.asarray(f).copy();a[:int(y+BELT[n][1]-4),:,3]=0;return Image.fromarray(a),x,y
if __name__=='__main__':
    import pickle,sys
    fr=pickle.load(open('fr.pkl','rb'));L=[legs(f'legs{i}',fr[f'legs{i}']) for i in range(4)];K=list(BELT)[4:]
    W=Image.new('RGB',(9*200,4*270),'#8a9a5b');g=ImageDraw.Draw(W)
    def put(e,ox,oy):W.paste(e[0],(round(ox-e[1]),round(oy-e[2])),e[0])
    for i in range(4):put(L[i],110+i*200,260)
    for j,n in enumerate(K):
        t=top(n,fr[n]);c=j+4;put(t,c%9*200+100,c//9*270+260);g.text((c%9*200+5,c//9*270+5),n)
        c=j+18;i=j%4;ox,oy=c%9*200+100,c//9*270+260;put(L[i],ox,oy);h=BELT[f'legs{i}'];put(t,ox+h[0]-BELT[n][0],oy+h[1]-BELT[n][1])
    W.save('tops.png')
