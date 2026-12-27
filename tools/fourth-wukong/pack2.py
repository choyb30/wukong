# staff and Home Screen sheets -> game pictures, laid over the old ones
import sys,pickle,numpy as np
from PIL import Image
from scipy import ndimage as nd
from sheets import S,g,layout
S=dict(S,w8=S['m1'][:4])   # w8: the side walk once more with both fists up, for hitting on the move
def run(k):
    P=60;out={};N=Image.open(k+'.png');q=N.width/1600;A=np.asarray(N);m=A[...,3]>120;lab,_=nd.label(nd.binary_dilation(m,iterations=3))
    for i,n in enumerate(S[k]):
        o,fx,fy=g(n);b=o.getbbox();s,x0,y0,w,h,(cx,cy,cw,ch)=(*layout(i,b),(i%4*400,i//4*400,400,400));W,H=o.width+2*P,o.height+2*P
        c0,c1,r0,r1=[int(t*q) for t in(cx,cx+cw,cy,cy+ch)];z_=lab[max(0,r0):r1,c0:c1]
        ids=[j for j in np.unique(z_) if j and (z_==j).sum()>.5*(lab==j).sum()]
        im=A.copy();im[~np.isin(lab,ids)]=0;im=Image.fromarray(im).convert('RGBa')
        def place(z,dx,dy):
            e=s*q/z;ax=((fx-b[0])*s+x0)*q-(fx+P+dx)*e;ay=((fy-b[1])*s+y0)*q-(fy+P+dy)*e
            return e,ax,ay
        O=np.zeros((H,W),bool);O[P:P+o.height,P:P+o.width]=np.asarray(o)[...,3]>120
        f=max(1,round(max(W,H)/300));Os=O[::f,::f];best=None;red=im.resize((im.width//2,im.height//2),Image.BOX)
        for z in np.arange(.94,1.081,.02):
            e,ax,ay=place(z,0,0);M=np.asarray(red.transform((W,H),Image.AFFINE,(e/2,0,ax/2,0,e/2,ay/2),Image.BILINEAR))[...,3]>120;M=M[::f,::f]
            for dy in range(-9//f*1,10//f+1):
                for dx in range(-30//f,30//f+1):
                    Q=np.roll(M,(dy,dx),(0,1));u=(Q&Os).sum()/(Q|Os).sum()
                    if best is None or u>best[0]:best=(u,z,dx*f,dy*f)
        u,z,dx,dy=best;out[n]=dict(im=im.crop((int(place(z,dx,dy)[1])-5,int(place(z,dx,dy)[2])-5,int(place(z,dx,dy)[1])+int(W*place(z,dx,dy)[0])+10,int(place(z,dx,dy)[2])+int(H*place(z,dx,dy)[0])+10)),at=place(z,dx,dy),P=P,size=o.size,feet=(fx,fy));print(n,'match %.2f'%u,'zoom %.2f'%z,dx,dy)
    if k=='w8':out={n.replace('walk','legs'):v for n,v in out.items()};k='legs'
    pickle.dump(out,open(f'p-{k}.pkl','wb'))
run(sys.argv[1])
