# third form: small slips of the painted sheets put right, and his wheat drawn the same in every picture
import sys,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
V=2025/1400;D=2025/2000
W={}   # sheet: (mouth x, y, stalk dx, dy) in sheet pixels
def add(k,q,l):W.setdefault(k,[]).extend([(x*q,y*q,dx,dy) for x,y,dx,dy in l])
add('m1',D,[(342,103,38,20),(849,104,38,20),(1350,103,38,20),(1856,105,38,20)]+[(x,602,-40,26) for x in(252,752,1232,1732)])
add('m2',V,[(239,73,34,22),(582,73,34,22),(940,73,34,22),(1283,73,34,22),(224,771,32,20),(584,772,32,20),(934,772,32,20),(1284,772,32,20),(220,414,30,-6),(573,414,30,-6),(918,414,30,-6),(1273,414,30,-6)])
add('m3',V,[(263,84,36,18),(607,80,36,18),(965,84,36,18),(1314,80,36,18)]+[(x,428,-38,24) for x in(172,530,864,1216)])
add('m4',D,[(362,122,36,16),(872,123,36,16),(1370,123,36,16),(1872,128,36,16),(360,622,36,6),(847,604,34,2),(1361,620,36,6),(1850,606,34,2),(305,1118,34,-6),(821,1110,34,-6),(1331,1168,34,4)])
add('m5',V,[(291,217,24,26),(604,85,34,10),(579,429,30,12),(939,802,28,18),(1302,808,24,18)])
G=(1.0137,1.0148)
def sc(k,l,i,j):W.setdefault(k,[]).extend([((x+772*i)*G[0],(y+712*j)*G[1],dx,dy) for x,y,dx,dy in l])
sc('m6',[(831,104,34,12),(323,652,34,4)],0,0);sc('m6',[(530,112,32,14),(989,232,26,8),(1025,694,28,10)],1,0);sc('m6',[(838,692,30,16)],0,0);sc('m6',[(313,496,28,10),(877,468,30,16)],0,1);sc('m6',[(568,422,26,-10),(1068,440,30,8)],1,1)
sc('m7',[(388,197,32,18),(405,718,30,22),(823,660,32,14)],0,0);sc('m7',[(567,160,30,16),(1083,168,28,14),(567,680,32,14),(1080,692,30,14)],1,0)
sc('w8',[(342,104,30,14),(850,102,30,14)],0,0);sc('w8',[(576,104,30,14),(1084,104,30,14)],1,0)
def wheat(im,x,y,dx,dy):
    dx,dy=dx*.8,dy*.8   # short, so the ear sits close to his mouth at game size
    q=4;R=70;c=Image.new('RGBA',(2*R*q,2*R*q));d=ImageDraw.Draw(c);p=lambda t,o=0:((R+dx*t-dy/np.hypot(dx,dy)*o)*q,(R+dy*t-3*np.sin(t*3.1)+dx/np.hypot(dx,dy)*o)*q)
    ink=(43,29,20,255);d.line([p(t/12) for t in range(11)],fill=ink,width=23);G_=[]
    for i in range(4):
        t=.66+i*.115
        for o in(-3.6,3.6):G_.append((t,o))
    G_.append((1.12,0));L=np.hypot(dx,dy)
    for g,col in((5.8,ink),(3.6,(204,162,94,255))):
        if g<5:d.line([p(t/12) for t in range(11)],fill=(176,136,70,255),width=10)
        for t,o in G_:
            a,b=p(t-.05,o*.7),p(t+.05,o*1.25);d.line([a,b],fill=col,width=int(g*2*q*.72));[d.ellipse((z[0]-g*q*.72,z[1]-g*q*.72,z[0]+g*q*.72,z[1]+g*q*.72),fill=col) for z in(a,b)]
    c=c.resize((2*R,2*R),Image.LANCZOS);im.alpha_composite(c,(max(0,int(round(x))-R),max(0,int(round(y))-R)),(max(0,R-int(round(x))),max(0,R-int(round(y)))))
def clear(a,x,y,dx,dy):   # the painted stalk, where it hangs free
    s=np.s_[max(0,int(y-34)):int(y+48),int(min(x+3,x+dx*1.5)):int(max(x-3,x+dx*1.6))]
    al=a[...,3];o=max(0,s[0].start-30),max(0,s[1].start-30);big=al[o[0]:s[0].stop+30,o[1]:s[1].stop+30]>120
    body=nd.binary_dilation(nd.binary_opening(big,iterations=6),iterations=5);l,n=nd.label(body)
    sz=nd.sum(body,l,range(1,n+1));body=np.isin(l,1+np.nonzero(sz>900)[0]);t=body[s[0].start-o[0]:,s[1].start-o[1]:][:al[s].shape[0],:al[s].shape[1]];al[s]=np.where(t,al[s],0)
def tint(a,poly,to):
    m=Image.new('L',(a.shape[1],a.shape[0]));ImageDraw.Draw(m).polygon([tuple(p) for p in poly],fill=1);m=np.asarray(m)>0
    p=a[...,:3].astype(float);r,g,b=p[...,0],p[...,1],p[...,2];l=p@[.3,.6,.1];w=np.clip((l-62)/30,0,1)*m*np.clip((r-b-22)/14,0,1)
    if to=='green':t=l[...,None]*np.array([1.0,1.03,.73])*.95
    a[...,:3]=(p*(1-w[...,None])+t*w[...,None]).clip(0,255)
def noscar(a,x0,y0,x1,y1):
    s=np.s_[int(y0):int(y1),int(x0):int(x1)];q=a[s].astype(float);on=a[...,3]>200;deep=nd.binary_erosion(on,iterations=5)[s];l=q[...,:3]@[.3,.6,.1]
    f=on[s]&(q[...,0]-q[...,2]>45);med=np.median(l[f]);bad=nd.binary_dilation((l<med-13)&deep,iterations=2)&deep;ok=(f&~bad).astype(float)
    n=nd.gaussian_filter(ok,5)+1e-6;fill=np.dstack([nd.gaussian_filter(q[...,c]*ok,5)/n for c in range(3)]);w=nd.gaussian_filter(bad.astype(float),.8)[...,None];q[...,:3]=q[...,:3]*(1-w)+fill*w;a[s]=q.clip(0,255)
def paste(a,box,dx,dy,poly=None):   # a piece of the sheet laid over another figure
    x0,y0,x1,y1=[int(t) for t in box];p=a[y0:y1,x0:x1].copy();m=Image.new('L',(x1-x0,y1-y0),0 if poly else 1)
    if poly:ImageDraw.Draw(m).polygon([(x-x0,y-y0) for x,y in poly],fill=1)
    m=np.asarray(m)>0;d=a[y0+dy:y1+dy,x0+dx:x1+dx];d[m]=p[m]
for k in ['m1','m2','m3','m4','m5','m6','m7','w8']:
    a=np.asarray(Image.open(f'raw/{k}.png')).copy()
    if k!='m5':
        for w in W[k]:
            if not(k in('m1','m3') and w[2]<0) :clear(a,*w)
    if k=='m1':
        for x in(314,816,1296,1796):noscar(a,x*D,648*D,(x+30)*D,700*D)
        for x in(166,690,1158,1688):noscar(a,x*D,1136*D,(x+24)*D,1180*D)
    if k=='m3':
        for x in(222,578,910,1266):noscar(a,x*V,446*V,(x+26)*V,484*V)
        z=lambda b:[t*V for t in b];paste(a,z((583,838,625,876)),int(333*V),0)
        tint(a,[(x*V,y*V) for x,y in((200,812),(250,812),(250,868),(200,868))],'green')
    if k=='m4':
        P=[(778,8),(900,8),(900,132),(872,139),(838,150),(812,134),(780,116)];P=[(x*D,y*D) for x,y in P]
        dx,dy=int(1003*D),int(4*D);x0,x1=[int(t*D)+dx for t in(778,905)];q=a[int(8*D)+dy:int(150*D)+dy,x0:x1];m=Image.new('L',(a.shape[1],a.shape[0]));ImageDraw.Draw(m).polygon([(x+dx,y+dy) for x,y in P],fill=1);a[np.asarray(m)>0]=0
        paste(a,(778*D,8*D,905*D,152*D),dx,dy,P)
        paste(a,(882*D,1118*D,985*D,1185*D),int(-501*D),int(-5*D))
    if k=='m6':
        T=lambda l,i,j:[((x+772*i)*G[0],(y+712*j)*G[1]) for x,y in l]
        tint(a,T([(250,188),(292,180),(318,244),(262,252)],0,0),'green');tint(a,T([(368,160),(402,160),(402,228),(368,228)],1,0),'green');tint(a,T([(838,222),(872,222),(878,262),(838,262)],1,0),'green')
        tint(a,T([(796,508),(846,490),(884,470),(900,476),(898,540),(830,548)],0,1),'green')
    im=Image.fromarray(a)
    for w in W[k]:wheat(im,*w)
    im.save(k+'.png');b=Image.new('RGB',im.size,'#8a9a5b');b.paste(im,(0,0),im);b.resize((1400,1045),3).save(f'v-{k}.jpg',quality=88)
