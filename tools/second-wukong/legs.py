# w8 = the four side-walk pictures with both fists up, laid over walk0-3: their belt, skirt, strips, legs and tail go under every attack on the move
import pickle,numpy as np
from PIL import Image
from scipy import ndimage as nd
D=pickle.load(open('p-m1.pkl','rb'));N=Image.open('w8.png');q=N.width/1600;A=np.asarray(N)
lab,_=nd.label(nd.binary_dilation(A[...,3]>120,iterations=3));out={}
B=[(73,11,437,490),(119,10,392,492),(71,13,440,490),(122,8,400,490)]
for i in range(4):
    d=D[f'walk{i}'];P=d['P'];W,H=[t+2*P for t in d['size']];e=d['at'][0]
    x0,y0,x1,y1=B[i];X=(i%2*800+400-(x1-x0)*1.15/2)*q;Y=(i//2*600+590-(y1-y0)*1.15)*q
    c=[int(t*q) for t in(i%2*800,i//2*600,i%2*800+800,i//2*600+600)];z=lab[c[1]:c[3],c[0]:c[2]]
    ids=[j for j in np.unique(z) if j and (z==j).sum()>.5*(lab==j).sum()];im=A.copy();im[~np.isin(lab,ids)]=0;im=Image.fromarray(im).convert('RGBa')
    old=np.asarray(d['im'].transform((W,H),Image.AFFINE,(e,0,5,0,e,5),Image.BILINEAR))[...,3]>120
    fx,fy=d['feet'][0]+P,d['feet'][1]+P;low=slice(int(fy-95),int(fy+4))
    s=e*1.15*q;best=None;red=im.resize((im.width//2,im.height//2),Image.BOX)
    bx,by=[np.nonzero(old.any(a))[0] for a in(0,1)];gx,gy=(bx[0]+bx[-1])/2,by[-1]
    for zz in np.arange(.94,1.07,.01):
        k=s/zz;ax=(i%2*800+400)*q-gx*k;ay=(i//2*600+590)*q-gy*k
        M=np.asarray(red.transform((W,H),Image.AFFINE,(k/2,0,ax/2,0,k/2,ay/2),Image.BILINEAR))[...,3]>120
        for dy in range(-6,7):
            for dx in range(-12,13):
                Q=np.roll(M,(dy,dx),(0,1))[low];u=(Q&old[low]).sum()/(Q|old[low]).sum()
                if best is None or u>best[0]:best=(u,zz,k,ax-dx*k,ay-dy*k)
    u,zz,k,ax,ay=best;print(i,'%.2f zoom %.2f'%(u,zz))
    out[f'legs{i}']=dict(im=im.crop((int(ax)-5,int(ay)-5,int(ax+W*k)+10,int(ay+H*k)+10)),at=(k,ax,ay),P=P,size=d['size'],feet=d['feet'])
pickle.dump(out,open('p-legs.pkl','wb'))
