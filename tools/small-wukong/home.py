from out2 import *
from plates import C as PL
from PIL import ImageFilter,ImageDraw
G='/home/user/wukong/'
R3=[(640,102),(1670,80),(613,905),(1691,890)];cells={};where={}
sheet=Image.new('RGBA',(1440,1440))
for r in range(4):
    for c in range(4):
        n=f'H{r}{c}';f=render(n);d=D[n];P=d['P'];e,ax,ay=d['at'];al=np.asarray(f)[...,3]
        out=[int((al[:P]>40).sum()),int((al[P+360:]>40).sum()),int((al[:,:P]>40).sum()),int((al[:,P+360:]>40).sum())]
        if any(out):print(n,'outside cell',out)
        if r<3:   # arms, legs and tail were painted browner than the head: same gold as everywhere
            a=np.asarray(f).astype(np.float32).copy();R_,G_,B_=a[...,0],a[...,1],a[...,2];L=a[...,:3]@[.3,.6,.1]
            k=np.clip((R_-B_-42)/18,0,1)*np.clip((R_*.86-G_)/10,0,1)*np.clip((G_-R_*.5)/10,0,1)*np.clip((L-40)/40,0,1)*np.clip((R_-G_*1.02)/8,0,1)
            skin=(R_>205)&(B_>120);k*=~skin;yy,xx=np.mgrid[:len(a),:a.shape[1]];px,py=(PL[r*4+c][0]-ax)/e,(PL[r*4+c][1]-ay)/e;k*=np.clip((np.hypot((xx-px+(18 if c!=3 or r<2 else 0))/1.12,yy-py-42)-68)/8,0,1)*(yy>py-12)
            a[...,:3]*=1+(np.array([1.05,1.10,1.0])-1)*k[...,None];f=Image.fromarray(a.clip(0,255).astype(np.uint8))
        cells[n]=f.crop((P,P,P+360,P+360));sheet.paste(cells[n],(c*360,r*360))
        X,Y,t=(PL[r*4+c] if r<3 else (*R3[c],0));where[n]=((X-ax)/e-P,(Y-ay)/e-P,t,e)
        print(n,[round(v,1) for v in where[n]])
sheet.save(G+'art/home-awakening.webp',quality=90,method=6);sheet.save('home.png')
yy,xx=np.mgrid[:360,:360].astype(np.float32)
def band(n):
    x,y,t,e=where[n];x-=(n[1]=='2')*2;hw,hh=((28,17) if n[1]!='3' else (49,25));t=np.radians(t);u=((xx-x)*np.cos(t)+(yy-y)*np.sin(t))*e;v=(-(xx-x)*np.sin(t)+(yy-y)*np.cos(t))*e
    a=np.asarray(cells[n]).astype(np.float32);L=a[...,:3]@[.3,.6,.1]
    m=np.clip(hw-np.abs(u),0,1)*np.clip(hh-np.abs(v),0,1)*np.clip((L-85)/40,0,1)*(a[...,3]>150);return Image.fromarray((m*255).astype(np.uint8))
def glow(m,col,wide):
    big,small=(np.asarray(m.filter(ImageFilter.GaussianBlur(s)))/255. for s in(17,4));o=np.zeros((360,360,4),np.uint8);o[...,:3]=col;o[...,3]=np.clip(big*wide+small*.75,0,.92)*255;return Image.fromarray(o)
def metal(m):o=np.zeros((360,360,4),np.uint8);o[...,:3]=(255,115,40);o[...,3]=np.asarray(m)*.7;return Image.fromarray(o)
fx=Image.new('RGBA',(1440,1440))
for c in range(4):
    for row,i in enumerate((glow(band(f'H0{c}'),(255,205,90),2.7),glow(band(f'H3{c}'),(255,205,90),2.7),glow(band(f'H2{c}'),(255,60,25),3.6),metal(band(f'H2{c}')))):fx.paste(i,(c*360,row*360))
fx.resize((720,720),Image.LANCZOS).save(G+'art/home-awakening-fx.webp',quality=80,method=6);fx.save('fx.png')
W=Image.new('RGB',(1440,1440),'#8a9a5b');W.paste(sheet,(0,0),sheet)
for c in range(4):
    i=fx.crop((c*360,1080,c*360+360,1440));W.paste(i,(c*360,720),i)
W.save('look.jpg',quality=92)

Image.fromarray(np.asarray(W)).crop((0,720,1440,900)).resize((2880,360)).save('look2.jpg')
