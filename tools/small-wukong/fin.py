import pickle
from PIL import Image,ImageDraw
o=pickle.load(open('frames.pkl','rb'))
def at(n,x,y):f,fx,fy=o[n];return int(fx)+x/2.5,int(fy)-175+y/2.5
def line(n,*p):
    f=o[n][0];k=4;(a,b),(c,d)=at(n,*p[:2]),at(n,*p[2:]);L=Image.new('RGBA',(f.width*k,f.height*k));g=ImageDraw.Draw(L)
    g.line([a*k,b*k,((a+c)/2)*k,((b+d)/2-.6)*k,c*k,d*k],fill=(92,66,30,255),width=int(1.7*k),joint='curve');f.alpha_composite(L.convert('RGBa').resize(f.size,Image.BOX).convert('RGBA'))
x,y=at('run0',145,126);ear=o['run0'][0].crop((int(x),int(y),int(x)+19,int(y)+21)).copy()
for n,p in {'run0':(112,108,154,134),'run1':(125,108,160,130),'run2':(118,106,154,134),'run3':(120,106,154,132),'downright0':(90,108,146,149),'downright3':(85,112,143,151),'upright0':(134,114,172,146),'upright3':(142,120,172,142),'R01':(143,98,192,125),'R30':(115,85,176,110),'R33':(115,85,170,106),'attack2':(130,140,160,152)}.items():line(n,*p)
x,y=at('dash1',179,153);o['dash1'][0].alpha_composite(ear.rotate(14,Image.BICUBIC),(int(x),int(y)))
pickle.dump(o,open('fin.pkl','wb'))
