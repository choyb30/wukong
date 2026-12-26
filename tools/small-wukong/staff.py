from out2 import *
from sheets2 import T,K
from PIL import ImageDraw
fr={}
for n in K:
    f=render(n);d=D[n];P=d['P'];b=f.getchannel('A').point(lambda v:255 if v>10 else 0).getbbox();fr[n]=(f.crop(b),d['feet'][0]+P-b[0],d['feet'][1]+P-b[1])
pickle.dump(fr,open('staffcut.pkl','wb'))
W=Image.new('RGB',(8*270,3*250),'#8a9a5b');g=ImageDraw.Draw(W)
from sheets2 import g as old
for j,n in enumerate(K):
    f,fx,fy=fr[n];X,Y=j%8*270+130,j//8*250+240;W.paste(f,(int(X-fx),int(Y-fy)),f);t=T[n]
    if len(t)>7 and n not in('half','coil'):g.ellipse((X+t[6]-3,Y+t[7]-3,X+t[6]+3,Y+t[7]+3),outline='red')
    g.text((X-120,Y-235),n)
W.save('look.jpg',quality=92)
