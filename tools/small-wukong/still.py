from out2 import *
from home import cells
from PIL import ImageFilter
from scipy import ndimage as nd
A=np.asarray(Image.open('big.png')).astype(np.float32).copy();yy,xx=np.mgrid[:len(A),:A.shape[1]]
R,Gr,B,al=A.transpose(2,0,1);near=nd.distance_transform_edt(al>128);L=A[...,:3]@[.3,.6,.1]
# edge: pink rims turn brown;  stem: pink turns to straw
w=np.clip((11-near)/5,0,1)*np.clip((B-Gr*.86)/10,0,1)*np.clip((R-Gr*1.1)/12,0,1)*(R-Gr>14)*(~((R>195)&(Gr>125)));A[...,:3]=A[...,:3]*(1-w[...,None])+np.clip(L[...,None]*np.array([1.2,.93,.62])*.7,0,255)*w[...,None]
t=((xx-415)*(168-415)+(yy-663)*(868-663))/(247**2+205**2);off=np.abs((xx-415)*205+(yy-663)*247)/np.hypot(247,205)
z=(t>-.06)&(t<1.02)&(off<32)&(A[...,3]>20)&(((B>Gr*.72)&(R>Gr*1.12))|(t>.42))
z&=~((t<.42)&(R>200)&(Gr>150));z&=(t>.2)|(off<12)
L=A[...,:3]@[.3,.6,.1];s=np.clip((L-55)/120,0,1)[...,None];col=np.array([74,48,24])*(1-s)+np.array([222,180,98])*s;A[z,:3]=col[z]
big=Image.fromarray(A.clip(0,255).astype(np.uint8));big.save('bigclean.png')
b=big.getbbox();print(b)
def lay(size,height,cx,foot,sq=1):
    k=height/(b[3]-b[1]);i=big.convert('RGBa').resize((round(big.width*k),round(big.height*k*sq)),Image.LANCZOS).convert('RGBA');o=Image.new('RGBA',size);o.alpha_composite(i,(round(cx-500*k),round(foot-b[3]*k*sq)) if foot-b[3]*k*sq>=0 else (round(cx-500*k),0));return o
p=[lay((420,420),412,176,418),lay((420,420),412,176,418,.985)]
o=Image.open(G+'art/portrait-awakening.webp')
p[0].save(G+'art/portrait-awakening.webp',save_all=True,append_images=p[1:],duration=700,loop=0,quality=90,method=6)
f=lay((420,420),412,190,418);f.resize((216,216),Image.LANCZOS).save(G+'art/face-awakening.webp',quality=90,method=6)
lay((1400,1260),1228,604,1245).save(G+'art/opening-wukong-awakening.webp',quality=86,method=6)
row=Image.new('RGBA',(3600,900))
for i,n in enumerate(('H11','H31','H33','H01')):
    q=render(n,2.5) if n[1]=='3' else cells[n].resize((900,900),Image.LANCZOS)
    if n[1]=='3':P=round(D[n]['P']*2.5);q=q.crop((P,P,P+900,P+900))
    row.paste(q,(i*900,0))
row.save(G+'art/opening-poses.webp',quality=86,method=6)
s=open(G+'tools/make-home-screen.py').read();import os;os.chdir(G);O='art/'
exec(s[s.index("h=Image.open('art/home-awakening.webp')"):])
W=Image.new('RGB',(2000,1100),'#8a9a5b')
def pp(i,x,y,h):i=i.convert('RGBA');i=i.resize((i.width*h//i.height,h));W.paste(i,(x,y),i)
pp(p[0],0,0,500);pp(Image.open('art/face-awakening.webp'),520,0,300);pp(Image.open('art/home-wukong.webp'),850,0,500);pp(Image.open('art/opening-wukong-awakening.webp'),1400,0,500);pp(row,0,560,500)
W.save('/tmp/w/look.jpg')
