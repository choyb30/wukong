import numpy as np
from PIL import Image,ImageDraw
from plates import C
I=Image.open('h1c.png');k=4
at=lambda n,cx,cy:(C[n][0]-130+cx/1.481,max(0,C[n][1]-70)+cy/1.333)
for n,p in {0:(238,244,326,296),1:(244,220,338,262),2:(240,236,332,272),3:(232,236,324,284),4:(232,254,326,304),5:(240,254,334,306),7:(196,263,286,324)}.items():
    (a,b),(c,d)=at(n,*p[:2]),at(n,*p[2:]);ox,oy=int(a)-10,int(b)-10;L=Image.new('RGBA',(110*k,80*k));g=ImageDraw.Draw(L)
    # rub out the broken stem first
    q=np.asarray(I).copy();yy,xx=np.mgrid[:q.shape[0],:q.shape[1]];sub=(slice(oy,oy+80),slice(ox,ox+110));X,Y=xx[sub],yy[sub]
    t=((X-a)*(c-a)+(Y-b)*(d-b))/((c-a)**2+(d-b)**2);off=np.abs((X-a)*(d-b)-(Y-b)*(c-a))/np.hypot(c-a,d-b);A=q[sub];z=(t>.25)&(t<.9)&(off<8)
    from scipy import ndimage as nd
    lab,_=nd.label(np.asarray(I)[sub][...,3]>60);opn=nd.binary_dilation(nd.binary_opening(A[...,3]>128,iterations=4),iterations=4);A[...,3][z&~opn]=0;q[sub]=A;I=Image.fromarray(q)
    pts=[];mx,my=(a+c)/2+(d-b)*.05,(b+d)/2-(c-a)*.05
    for s in np.linspace(0,1,24):pts.append((((1-s)**2*a+2*s*(1-s)*mx+s*s*c-ox)*k,((1-s)**2*b+2*s*(1-s)*my+s*s*d-oy)*k))
    g.line(pts,fill=(43,29,20,255),width=int(4.4*k),joint='curve');g.line(pts,fill=(150,108,48,255),width=int(2*k),joint='curve')
    I.alpha_composite(L.resize((110,80),Image.LANCZOS),(ox,oy))
q=np.asarray(I).astype(np.float32).copy();yy,xx=np.mgrid[:q.shape[0],:q.shape[1]]
for n,(cx,cy) in {6:(355,312),8:(305,330),9:(287,332),10:(280,338),11:(402,272)}.items():
    x,y=at(n,cx,cy);u=(xx-x)*.72+(yy-y)*.7;v=-(xx-x)*.7+(yy-y)*.72;z=(np.abs(u)<26)&(np.abs(v)<11)&(q[...,3]>60)&(q[...,2]>q[...,1]*.55)
    L=q[z][:,:3]@[.3,.6,.1];t=np.clip((L-45)/130,0,1)[:,None];q[z,:3]=np.array([62,40,22])*(1-t)+np.array([232,190,98])*t
Image.fromarray(q.clip(0,255).astype(np.uint8)).save('h1d.png')
