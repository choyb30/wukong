# four talking faces of small Wukong -> art/story-faces.webp and the first face of art/log-faces.webp
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
R='/home/user/wukong/art/'
a=np.asarray(Image.open('f1.png')).copy();a[:112,:,3]=0
a[800:1000,1085:1106,3]=0;a[868:905,722:,3][:,:60]=0
# broken stem of the grin
q=a;yy,xx=np.mgrid[:a.shape[0],:a.shape[1]];k=4
P=[(352,680),(286,722),(236,770)]
z=(xx>228)&(xx<346)&(yy>690)&(yy<771)&(np.abs((yy-680)-(xx-352)*(-90/116))<16);q[z,3]=0
L=Image.new('RGBA',(a.shape[1]//2*k,1000*k)) if 0 else Image.new('RGBA',(260*k,180*k));g=ImageDraw.Draw(L);ox,oy=210,620
A,B,C=(418,630),(318,686),(234,774);pts=[(((1-s)**2*A[0]+2*s*(1-s)*B[0]+s*s*C[0]-ox)*k,((1-s)**2*A[1]+2*s*(1-s)*B[1]+s*s*C[1]-oy)*k) for s in np.linspace(0,1,40)]
g.line(pts,fill=(43,29,20,255),width=int(8*k),joint='curve');g.line(pts,fill=(163,118,56,255),width=int(4*k),joint='curve')
I=Image.fromarray(q);S=L.resize((260,180),Image.LANCZOS);I.alpha_composite(S,(ox,oy));q=np.asarray(I).astype(np.float32).copy()
# all ears and stems of wheat gold, not pink
for (x,y,ux,uy,h,w) in [(196,822,-.6,.8,72,34),(1163+0,0,1,0,0,0),(1477+20,656,-.6,.8,56,26),(690,1376,.97,.25,72,22),(1300,1600,-.62,.78,72,34)]:
    if not h:continue
    u=(xx-x)*ux+(yy-y)*uy;v=-(xx-x)*uy+(yy-y)*ux;z=(np.abs(u)<h)&(np.abs(v)<w)&(q[...,3]>40)&(q[...,0]>q[...,1]+8)
    t=np.clip(((q[z][:,:3]@[.3,.6,.1])-45)/140,0,1)[:,None];q[z,:3]=np.array([62,40,22])*(1-t)+np.array([236,194,100])*t
for ps in [[(1597,565),(1540,590),(1512,628)],[(588,1356),(630,1356),(668,1364)],[(1470,1474),(1390,1494),(1330,1545)]]:pass
l,n=nd.label(q[...,3]>40);sz=nd.sum(q[...,3]>40,l,range(1,n+1));q[~nd.binary_dilation(np.isin(l,1+np.nonzero(sz>400)[0]),iterations=2),3]=0
I=Image.fromarray(q.clip(0,255).astype(np.uint8))
CELL=[((0,112,1000,904),'hero',.5825),((1100,112,2144,904),'hero_angry',.62),((0,960,1062,1700),'hero_scared',.62),((1240,960,2144,1700),'hero_sad',.655)]
BOX={'hero':(617,928,491,420),'hero_angry':(0,1392,646,420),'hero_scared':(650,1392,672,420),'hero_sad':(0,2280,491,420)}
F=Image.open(R+'story-faces.webp').convert('RGBA') if 0 else Image.open('/tmp/w/story-old.webp').convert('RGBA');out={}
for c,n,s in CELL:
    p=I.crop(c)
    if n=='hero_scared':   # the next face's hand at the right edge does not belong
        P=np.asarray(p).copy();P[700:,960:,3]=0;p=Image.fromarray(P)
    b=p.getchannel('A').point(lambda v:255*(v>30)).getbbox();p=p.crop(b);x,y,w,h=BOX[n];s=min(s,w/p.width,h/p.height);p=p.convert('RGBa').resize((round(p.width*s),round(p.height*s)),Image.LANCZOS).convert('RGBA');print(n,b,p.size,round(s,3))
    t=Image.new('RGBA',(w,h));t.paste(p,((w-p.width)//2,h-p.height));F.paste(t,(x,y));out[n]=t
F.save('/tmp/w/story-new.png');W=Image.new('RGB',(1330,860),'#e9dcb8')
for (n,t),p in zip(out.items(),[(0,0),(660,0),(0,430),(700,430)]):W.paste(t,p,t)
W.save('look.jpg',quality=90)
