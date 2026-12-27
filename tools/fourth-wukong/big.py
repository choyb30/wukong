# The fourth form's big pictures, from the paintings in the project files (cut-fourth.py makes them).
# Four looks: 0 plain, 1 + name on the sash, 2 + scars on his face, 3 + the wolf's claw marks across his arm guard.
# Standing (story talks): art/portrait-fourth-0 to 3. Holding the staff (everywhere else): art/portrait-fourth-staff-0 to 3 and art/opening-wukong-fourth.
# Then run tools/make-heads.py.
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
D='/mnt/project-files/wukong/forms/draw-wukong/';G='/home/user/wukong/'
SOCKET=[(538,391),(585,366),(617,345),(645,362),(651,395),(648,425),(628,452),(605,461),(588,465),(573,452),(566,432),(548,416),(538,410)]   # around his scarred eye
EYE=[(569,418),(577,406),(588,403),(606,403),(622,406),(612,420),(596,428),(578,425)]                                                            # the eye itself stays
class Pose:
    def __init__(s,name,axis,k,claws,legs):s.name,s.axis,s.k,s.claws,s.legs=name,axis,k,claws,legs
    def at(s,pts):return [(s.axis[0]+(x-531)*s.k,s.axis[1]+(y-387)*s.k) for x,y in pts]
STAND=Pose('wukong4',(531.5,387),1,[[(962,1022),(992,1088),(1024,1178)],[(949,1068),(981,1140),(1012,1232)],[(946,1128),(970,1190),(1000,1262)]],[(300,1500),(690,1500),(212,1625),(862,1640)])
STAFF=Pose('wukong4-staff',(556,312),.8,[[(968,806),(946,856),(916,914)],[(926,818),(906,872),(872,932)],[(886,852),(868,900),(840,950)]],[(370,1200),(680,1200),(300,1300),(818,1330)])
def mask(size,pts,soft,q=4):
    m=Image.new('L',(size[0]*q,size[1]*q));ImageDraw.Draw(m).polygon([(x*q,y*q) for x,y in pts],fill=255);return nd.gaussian_filter(np.asarray(m.resize(size,Image.BOX)).astype(np.float32)/255,soft)[...,None]
def noscar(p,a):   # his other eye mirrored over the scarred one; the pupil stays, so the light in both eyes comes from the same side
    o=a.copy();ax=round(p.axis[0]*2);x0,x1=[round(p.at([(x,387)])[0][0]) for x in(500,680)];o[:,x0:x1]=a[:,ax-x1+1:ax-x0+1][:,::-1];S=(a.shape[1],a.shape[0])
    m=mask(S,p.at(SOCKET),1.6*p.k)*(1-mask(S,p.at(EYE),1.2*p.k));r=a.copy();r[...,:3]=a[...,:3]*(1-m)+o[...,:3]*m;return r
def claws(p,a):   # three gouges through the jade: a dark cut with a pale edge of bare metal
    H,W=a.shape[:2];q=4;x0,y0,x1,y1=[int(f(c[i] for l in p.claws for c in l)+d) for f,i,d in((min,0,-20),(min,1,-20),(max,0,20),(max,1,20))]
    def stroke(w,dx,dy):
        m=Image.new('L',((x1-x0)*q,(y1-y0)*q));d=ImageDraw.Draw(m)
        for A,B,C in p.claws:
            for t in np.linspace(0,1,160):
                x,y=[(1-t)**2*A[i]+2*t*(1-t)*B[i]+t*t*C[i] for i in(0,1)];r=max(.25,w*np.sin(np.pi*min(1,t*1.02+.02))**.6)*q*p.k;X,Y=(x+dx*p.k-x0)*q,(y+dy*p.k-y0)*q;d.ellipse((X-r,Y-r,X+r,Y+r),fill=255)
        z=np.zeros((H,W),np.float32);z[y0:y1,x0:x1]=np.asarray(m.resize((x1-x0,y1-y0),Image.LANCZOS)).astype(np.float32)/255;return z[...,None]
    o=a.copy();on=(a[...,3:]>200)
    for w,dx,dy,c in((7.5,3,.8,(186,198,178)),(7,0,0,(30,22,18))):
        m=stroke(w,dx,dy)*on*.94;o[...,:3]=o[...,:3]*(1-m)+np.array(c)*m
    return o
def warm(p,a):   # pink rims turn brown, the trousers beige like on the map
    A=a.copy();r,g,b=A[...,0],A[...,1],A[...,2];L=A[...,:3]@[.3,.6,.1];near=nd.distance_transform_edt(A[...,3]>128)
    w=np.clip((b-g)/8,0,1)*np.clip((r-g*1.12)/12,0,1)*np.clip((95-L)/30,0,1);w=np.maximum(w,np.clip((7-near)/3,0,1)*np.clip((b-g*.8)/10,0,1)*np.clip((150-L)/40,0,1))[...,None]
    A[...,:3]=A[...,:3]*(1-w)+(L[...,None]*np.array([1.25,.93,.68])).clip(0,255)*w
    r,g,b,al=A.transpose(2,0,1);gold=(al>240)&(r-b>45)&(r>105)&(g>r*.58)&(g<r*.92);l,n=nd.label(gold);ids=set()
    for x,y in p.legs:
        z=l[y-25:y+25,x-25:x+25];z=z[z>0]
        if len(z):ids.add(np.bincount(z).argmax())
    leg=nd.binary_closing(np.isin(l,list(ids)),iterations=7);m=nd.gaussian_filter(leg.astype(np.float32),.8)*np.clip((r-b-22)/24,0,1)*np.clip((L-52)/36,0,1);L=A[...,:3]@[.3,.6,.1]
    m=m[...,None];A[...,:3]=A[...,:3]*(1-m)+(L/np.median(L[leg]))[...,None]*np.array([184,152,104.])*m
    hot=(np.clip((r*.77-g)/10,0,1)*np.clip((b-r*.42)/12,0,1)*np.clip((L-84)/24,0,1))[...,None];A[...,:3]*=1+(np.array([1,1.045,.9])-1)*hot   # skin a little less pink
    l,n=nd.label(A[...,3]>90,np.ones((3,3)));k=nd.sum(A[...,3]>90,l,range(1,n+1));A[...,3]*=nd.binary_dilation(l==1+int(np.argmax(k)),iterations=3)   # loose crumbs around the fur
    return A.clip(0,255)
def looks(p):
    P=lambda n:np.asarray(Image.open(D+f'{p.name}-{n}.png').convert('RGBA')).astype(np.float32)
    plain,named=P('plain'),P('final');gold=p.at([(0,340)])[0][1]                                     # the crown was put right only in the named picture
    plain[:int(gold)]=named[:int(gold)];clean=noscar(p,plain);sash=(np.abs(named-plain).sum(2)>6)[...,None]
    n0=np.where(sash,named,clean);im=[clean,n0,named,claws(p,named)]
    return [Image.fromarray(warm(p,a).astype(np.uint8)) for a in im]
def lay(big,size,height,mid,cx,foot,sq=1):
    k=height/big.height;i=big.convert('RGBa').resize((round(big.width*k),round(height*sq)),Image.LANCZOS).convert('RGBA');o=Image.new('RGBA',size);x=round(cx-mid*k);y=round(foot-height*sq)
    o.alpha_composite(i,(max(0,x),max(0,y)),(max(0,-x),max(0,-y)));return o
if __name__=='__main__':
    S,F=looks(STAND),looks(STAFF)
    def save(big,mid,name,cx=420):
        p=[lay(big,(840,840),824,mid,cx,836,q) for q in(1,.985)];p[0].save(G+f'art/portrait-fourth-{name}.webp',save_all=True,append_images=p[1:],duration=700,loop=0,quality=88,method=6)
    for j,b in enumerate(S):save(b,531,j)
    for j in range(4):save(F[j],556,f'staff-{j}')
    lay(F[0],(1400,1260),1228,556,690,1245).save(G+'art/opening-wukong-fourth.webp',quality=86,method=6)
    W=Image.new('RGB',(2100,1330),'#8a9a5b')
    for j,b in enumerate(S):i=lay(b,(420,840),824,531,205,836);W.paste(i,(j*420,0),i);c=b.crop((330,280,740,640)).resize((410,360));W.paste(c,(j*420,850),c)
    i=lay(F[0],(440,840),800,440,215,836);W.paste(i,(1660,0),i);c=S[3].crop((800,960,1083,1320)).resize((205,261));W.paste(c,(1690,850),c);c=F[0].crop((400,240,720,500)).resize((210,171));W.paste(c,(1890,850),c)
    W.save('/tmp/f4/looks.png')
