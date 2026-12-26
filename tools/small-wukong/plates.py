import numpy as np
from PIL import Image
from scipy import ndimage as nd
A=np.asarray(Image.open('h1.png')).astype(np.float32).copy();B=np.asarray(Image.open('h1b.png')).astype(np.float32)
C=[(299,65,0),(878,51,0),(1435,57,0),(1923,59,0),(299,597,0),(834,591,-3),(1381,591,-6),(1995,605,3),(336,1159,5),(905,1177,10),(1485,1177,12),(1938,1137,-8)]
yy,xx=np.mgrid[-70:70,-90:90].astype(np.float32)
def cut(M,x,y,dx=0,dy=0):
    P=np.pad(M,((100,100),(100,100),(0,0)));return P[y+100+dy-70:y+100+dy+70,x+100+dx-90:x+100+dx+90]
for x,y,t in C:
    a=cut(A,x,y);t=np.radians(t);u=xx*np.cos(t)+yy*np.sin(t);v=-xx*np.sin(t)+yy*np.cos(t)
    m=np.clip((40-np.abs(u))/5,0,1)*np.clip((24-np.abs(v+1))/4,0,1)
    ring=(np.abs(u)<80)&(np.abs(v)<45)&(m==0)&(a[...,3]>200)
    best=min(((np.abs(cut(B,x,y,i,j)[...,:3].mean(2)-a[...,:3].mean(2))[ring].mean(),i,j) for i in range(-9,10) for j in range(-9,10)))
    b=cut(B,x,y,*best[1:]).copy();s=ring&(b[...,3]>200)&(np.abs(u)<60)
    g=a[s][:,:3].mean(0)/b[s][:,:3].mean(0);b[...,:3]=(b[...,:3]*g).clip(0,255);print(best,g.round(2))
    o=a*(1-m[...,None])+b*m[...,None]
    y0,x0=max(0,y-70),x-90;A[y0:y+70,x0:x+90]=o[y0-(y-70):]
Image.fromarray(A.clip(0,255).astype(np.uint8)).save('h1c.png')
i=Image.open('h1c.png');W=Image.new('RGB',(2144,1607),'#8a9a5b');W.paste(i,(0,0),i)
F=Image.new('RGB',(1600,1080))
for k,(x,y,_) in enumerate(C):F.paste(W.crop((x-130,max(0,y-70),x+140,max(0,y-70)+270)).resize((400,360)) ,(k%4*400,k//4*360))
F.save('look.jpg')
