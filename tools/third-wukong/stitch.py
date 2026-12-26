import sys,glob,numpy as np
from PIL import Image
from scipy import ndimage as nd
# four screen pieces of a Flow sheet -> one cut-out sheet with real transparency (1211 x 907 pieces, moved by 933 and 700)
def g(k):return np.asarray(Image.open(glob.glob(f'/tmp/claude-tool-results/*/*{k}*')[0]).convert('RGB'))
name,ks=sys.argv[1],sys.argv[2:6]
t=[g(k)[:808,:1265] for k in (ks+ks if len(ks)==2 else ks)];H,W=808,1265;dx,dy=773,713
def best(a,b,sx,sy):
    r=None
    for y in range(-4,5):
        for x in range(-4,5):
            A=a[max(0,sy+y):,max(0,sx+x):];B=b[max(0,-sy-y):,max(0,-sx-x):];h=min(len(A),len(B));w=min(A.shape[1],B.shape[1]);e=np.abs(A[10:h-10:2,10:w-10:2].astype(int)-B[10:h-10:2,10:w-10:2]).mean()
            if r is None or e<r[0]:r=(e,sx+x,sy+y)
    return r
b1=best(t[0],t[1],dx,0);b2=best(t[0],t[2],0,dy) if len(ks)>2 else (0,0,dy);b3=best(t[1],t[3],0,dy) if len(ks)>2 else (0,0,dy);print(name,b1,b2,b3)
big=np.zeros((1540,2060,3),np.uint8);big[:H,:W]=t[0]
def put(p,x,y,cx,cy):
    q=big[max(0,y+cy):y+H,x+cx:x+W];q[:]=p[cy+max(0,-(y+cy)):,cx:][:q.shape[0],:q.shape[1]]
put(t[1],b1[1],b1[2],200,8 if b1[2]<0 else 0)
if len(ks)>2:put(t[2],max(0,b2[1]),b2[2],0,40);put(t[3],b1[1]+b3[1],b1[2]+b3[2],200,40)
big=big[:1489,:1998]   # inside the rounded frame
big=np.asarray(Image.fromarray(big).resize((2025,1511),Image.LANCZOS))
for yy_,xx_ in ((slice(0,34),slice(0,34)),(slice(0,34),slice(-34,None)),(slice(-34,None),slice(0,34)),(slice(-34,None),slice(-34,None))):big=big.copy();big[yy_,xx_]=big[40,60]
M=np.array([[1.2249401,-.2249404,0],[-.0420569,1.0420571,0],[-.0196376,-.0786361,1.0982735]],np.float32)
L=np.arange(256)/255;L=np.where(L<=.04045,L/12.92,((L+.055)/1.055)**2.4).astype(np.float32)
v=np.clip(L[big]@M.T,0,1);x=(255*np.where(v<=.0031308,v*12.92,1.055*v**(1/2.4)-.055)).astype(np.float32)
# the background is not quite even: a smooth map of it
m=(x[...,2]>x[...,1]+45)&(x[...,0]>x[...,1]+55);m=nd.binary_erosion(m,iterations=3)
s=lambda a:nd.zoom(nd.gaussian_filter(a[::8,::8].astype(np.float32),18),(a.shape[0]/len(a[::8]),a.shape[1]/len(a[0,::8])),order=1)
w=s(m)+1e-4;bg=np.dstack([s(x[...,c]*m)/w for c in range(3)])[:x.shape[0],:x.shape[1]]
d=np.sqrt(((x-bg)**2).sum(2))
hue=np.minimum(x[...,0]-x[...,1],(x[...,2]-x[...,1])*1.6)/np.maximum(np.minimum(bg[...,0]-bg[...,1],(bg[...,2]-bg[...,1])*1.6),1)   # share of magenta left
al=np.clip((d-20)/48,0,1);al=np.minimum(al,np.where(hue>.45,np.clip((1.02-hue)/.5,0,1),1))
core=al<.05;al=np.where(nd.binary_dilation(core,iterations=5),al,1)
al[:16,:16]=al[:16,-16:]=al[-16:,:16]=al[-16:,-16:]=0;al[:8]=0;al[-8:]=0;al[:,:5]=0;al[:,-5:]=0
l,n=nd.label(al>.3);sz=nd.sum(al>.3,l,range(1,n+1));al*=nd.binary_dilation(np.isin(l,1+np.nonzero(sz>70)[0]),iterations=2)
# the thin stem of the wheat: dark, away from the body
body=nd.binary_dilation(nd.binary_opening(al>.5,iterations=4),iterations=4);LX=x@[.3,.6,.1];st=(LX<(bg@[.3,.6,.1])-16)&~body;st[:8]=st[-8:]=0;st[:,:5]=st[:,-5:]=0
l,n=nd.label(nd.binary_dilation(st,iterations=2));sz=nd.sum(st,l,range(1,n+1));stem=np.isin(l,1+np.nonzero(sz>22)[0])&st;stem=nd.binary_dilation(stem)
k=np.maximum(al,.25)[...,None];rgb=((x-(1-k)*bg)/k).clip(0,255)
near=nd.distance_transform_edt(al>.5);w=(np.clip((2.6-near)/1.4,0,1)*(al>0)*.72)[...,None];ink=np.array([43,29,20]);rgb=rgb*(1-w)+ink*w
mg=(rgb[...,2]>rgb[...,1]+30)&(rgb[...,0]>rgb[...,1]+45)&(near<9);rgb[mg]=ink
r_,g_,b_=rgb.transpose(2,0,1);lum=rgb@[.3,.6,.1];fur=np.clip((r_-b_-45)/40,0,1)*np.clip((r_*.97-g_)/8,0,1)*np.clip((g_-r_*.52)/12,0,1)
rgb=rgb+(lum[...,None]+(rgb-lum[...,None])*.82-rgb)*fur[...,None]
lum=(rgb@[.3,.6,.1])[...,None];pur=np.clip((rgb[...,2]-rgb[...,1]-4)/16,0,1)*np.clip((14-near)/6,0,1)*np.clip((rgb[...,0]-rgb[...,1]-8)/12,0,1)*np.clip((150-lum[...,0])/50,0,1);rgb=rgb+(lum*np.array([1.25,.95,.72])-rgb)*pur[...,None]   # purple shine in the line turns brown
# the ear of wheat: small lumps hanging on the thin stem, back to gold
op=nd.binary_opening(al>.5,iterations=4);l,n=nd.label(op);sz=nd.sum(op,l,range(1,n+1));cnt=0
for i in range(1,n+1):
    if 0:
        z=nd.binary_dilation(l==i,iterations=6)&(al>0);
        yy,xx=np.nonzero(z)
        if rgb[z][:,1].mean()<40:continue
        cnt+=1;L_=rgb[z]@[.3,.6,.1];t_=np.clip((L_-45)/(175-45),0,1)[:,None];rgb[z]=np.array([62,40,22])*(1-t_)+np.array([232,190,98])*t_
print('ears',cnt)
z=stem&(al<.75);rgb[z]=[92,66,30];al=np.where(z,.95,al)
pk=(rgb[...,2]>rgb[...,1]+12)&(rgb[...,0]>rgb[...,1]+18)&(rgb@[.3,.6,.1]<100)&(al>.3);L_=(rgb@[.3,.6,.1])[pk][:,None];rgb[pk]=L_*np.array([1.2,.95,.7])*.75
EARS={} if 1 else {'m1':[(375,126),(884,121),(1389,126),(1904,121),(231,635),(733,635),(1220,635),(1724,635)],
'm2':[(376,130),(872,130),(1393,130),(1891,130),(840,617),(1848,616),(360,1133)],
'm3':[(405,141),(904,135),(1420,141),(1923,135),(222,643),(735,643),(1219,643),(1731,643)],
'm4':[(410,138),(908,136),(1423,139),(1929,135),(338,1131),(867,1140),(1421,1213)],
'm5':[(430,332),(882,154),(867,635),(1898,1187)],'m6':[(864,132),(1356,136),(1806,235),(361,673),(880,704),(1844,727)],
'm7':[(409,216),(413,750),(858,681),(1373,708),(1888,711)]}
yy,xx=np.mgrid[:len(rgb),:rgb.shape[1]]
for ex,ey in EARS.get(name,[]):
    z=((xx-ex)**2+(yy-ey)**2<24**2)&(al>.2)&(rgb[...,0]>rgb[...,1]+12)&(rgb[...,2]>rgb[...,1]*.62)
    t_=np.clip(((rgb[z]@[.3,.6,.1])-45)/130,0,1)[:,None];rgb[z]=np.array([62,40,22])*(1-t_)+np.array([232,190,98])*t_
if 0:   # the white swoosh of the heavy blow: white, see-through
    q=np.s_[235:450,1470:1625];X=x[q];B=bg[q];p=(X[...,0]-X[...,2]<36)&(X[...,2]>X[...,1]+3)
    p&=~nd.binary_opening((X[...,0]-X[...,2]>=36),iterations=3);a2=np.clip((X[...,1]-B[...,1]-6)/(215-B[...,1]),0,1);R=rgb[q];A=al[q];R[p]=[244,240,228];A[p]=a2[p]
Image.fromarray(np.dstack([rgb,al*255]).clip(0,255).astype(np.uint8)).save(name+'.png')
b=Image.new('RGB',(x.shape[1],x.shape[0]),'#8a9a5b');i=Image.open(name+'.png');b.paste(i,(0,0),i);b.save(name+'-on.jpg',quality=90)
