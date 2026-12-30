"""Small Wukong with his gear on, for the Equipment screen (worn-gear.js): one bare body and a piece per slot and tier.
Sources: tools/art-src/worn (Flow, the same pose each time) and art/opening-wukong-awakening.webp (= tier 1, Hayden's own drawing).
Every painting is laid exactly over the bare one, then each piece is cut out of it: SHAPE = roughly where a piece is,
fur and skin inside it are left out by colour, unless the piece is `whole` (trousers and feet).
Run from the game folder: python3 tools/build-worn-gear.py   (needs numpy, pillow, opencv). Writes art/worn-small.webp, prints the table."""
import json,sys
import cv2,numpy as np
from PIL import Image
S='tools/art-src/worn/small-'
def cut(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(np.float32)[34:632,52:795]
    back=np.array([232,50,240.]);back=np.median(a[5:15,5:200].reshape(-1,3),0)
    pink=np.minimum(a[...,0],a[...,2])-a[...,1];full=min(back[0],back[2])-back[1]
    al=1-np.clip((pink/full-.12)/.7,0,1)
    n,lab,st,_=cv2.connectedComponentsWithStats((al>.3).astype(np.uint8));k=1+np.argmax(st[1:,4]);al*=cv2.dilate((lab==k).astype(np.uint8),np.ones((5,5)))
    rgb=(a-back*(1-al[...,None]))/np.maximum(al[...,None],.15)
    sp=np.clip(np.minimum(rgb[...,0],rgb[...,2])-rgb[...,1]-6,0,None)*(cv2.dilate((al<.5).astype(np.uint8),np.ones((7,7)))|(pink>25))
    rgb[...,0]-=sp;rgb[...,2]-=sp
    return np.dstack([np.clip(rgb,0,255),al*255]).astype(np.uint8)
def grey(i):
    a=i[...,3:]/255.;return cv2.GaussianBlur(((i[...,:3]*a+120*(1-a)).mean(-1)).astype(np.float32),(0,0),2)
base=cut(S+'bare.png');H,W=base.shape[:2]
o=Image.open('art/opening-wukong-awakening.webp').convert('RGBA');o=np.asarray(o.resize((664,598),Image.LANCZOS));t1=np.zeros_like(base);t1[:,40:704]=o
sets={'t1':t1,'t2':cut(S+'t2.png'),'t2c':cut(S+'t2-cape.png'),'t3':cut(S+'t3.png')}
# only head below the hair line, the tail and the hands must fit
xs=np.nonzero(base[...,3]>128)
m=np.zeros((H,W),np.uint8);m[110:255,:]=255;m[190:460,435:]=255;m[455:,:]=255;m[545:,:]=0
out={'bare':base}
for n,i in sets.items():
    gx=lambda q:np.nonzero(q[...,3].max(0)>128)[0]
    M=np.eye(2,3,dtype=np.float32);M[0,2]=gx(i)[-1]-gx(base)[-1]
    c,M=cv2.findTransformECC(grey(base),grey(i),M,cv2.MOTION_AFFINE,(3,400,1e-6),m,5);print(n,round(c,4),M.round(3).tolist())
    pm=i.astype(np.float32);pm[...,:3]*=pm[...,3:]/255
    w=cv2.warpAffine(pm,M,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP).clip(0,255);w[...,:3]/=np.maximum(w[...,3:]/255,.02);out[n]=w.clip(0,255).astype(np.uint8)

def poly(*ps):
    m=np.zeros((H,W),np.uint8)
    for p in ps:cv2.fillPoly(m,[np.array(p,np.int32)],255)
    return cv2.GaussianBlur(m,(0,0),.8).astype(np.float32)/255
def fur(i):                                  # orange fur and pink skin, not cloth, leather or bronze
    a=cv2.GaussianBlur(i[...,:3],(0,0),1.1).astype(np.float32);mx=a.max(-1);mn=a.min(-1);s=(mx-mn)/np.maximum(mx,1)
    r,g,b=a[...,0],a[...,1],a[...,2];return (r>g*1.17)&(g>b*1.12)&(s>.4)&(mx>105)
def red(i):
    a=cv2.GaussianBlur(i[...,:3],(0,0),1).astype(np.float32);return (a[...,0]>a[...,1]*1.75)&(a[...,0]>75)&(np.abs(a[...,1]-a[...,2])<32)
def gold(i):
    a=cv2.GaussianBlur(i[...,:3],(0,0),.7).astype(np.float32);d=np.abs(cv2.GaussianBlur(i[...,:3],(0,0),1).astype(np.float32)-cv2.GaussianBlur(out['bare'][...,:3],(0,0),1)).sum(-1);return d>46
def piece(n,*shape,whole=False,only=None,near=2.2):
    i=out[n].copy();a=i[...,3]/255.*poly(*shape)
    if not whole:
        k=((~fur(i)) if only is None else only(i)).astype(np.uint8)*(a>.4)
        k=cv2.morphologyEx(k,cv2.MORPH_OPEN,np.ones((3,3),np.uint8));k=cv2.morphologyEx(k,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))
        c,lab,st,_=cv2.connectedComponentsWithStats(k)
        for j in range(1,c):
            if st[j,4]<60:k[lab==j]=0
        inv=1-k;c,lab,st,_=cv2.connectedComponentsWithStats(inv)          # fill small holes
        for j in range(1,c):
            if st[j,4]<140:k[lab==j]=1
        a=a*np.clip(cv2.GaussianBlur(k.astype(np.float32),(0,0),.8)*1.15,0,1)
    i[...,3]=(a*255).astype(np.uint8);return i
def no_sash(i,box):                          # the trousers without the ends of the sash he had on while they were painted
    x0,y0,x1,y1=box;m=np.zeros((H,W),np.uint8);m[y0:y1,x0:x1]=red(i)[y0:y1,x0:x1];m=cv2.dilate(m,np.ones((7,7),np.uint8))
    o=i.copy();o[...,3]=np.where((m>0)&(poly(LOINS)<.5),0,o[...,3])
    src=i.copy();src[...,:3][i[...,3]<200]=(120,98,78)
    o[...,:3]=cv2.inpaint(src[...,:3],m,5,cv2.INPAINT_TELEA);return o
LOINS=[(243,372),(374,372),(378,400),(388,430),(398,462),(400,520),(230,520),(230,470),(242,420)]                    # where cloth can be behind the sash
HIP=[(243,372),(378,372),(402,440),(400,470),(396,512),(362,522),(330,505),(312,470),(300,512),(262,522),(236,500),(230,470),(242,420)]
HIP3=[(243,372),(378,372),(402,440),(400,470),(396,499),(380,502),(350,503),(330,496),(312,470),(300,496),(290,501),(262,502),(236,494),(230,470),(242,420)]
legs1=[(243,375),(378,375),(400,470),(388,513),(380,508),(372,514),(363,508),(356,512),(322,490),(312,480),(300,506),(292,512),(284,507),(274,513),(262,508),(236,478),(226,462)]
FEET=[(180,598),(180,545),(252,512),(250,504),(400,504),(400,512),(450,560),(450,598)]
for n in ('t1','t2','t3'):out[n+'p']=no_sash(out[n],(250,385,392,480))
P={
 'pants':[piece('t1p',legs1,whole=True),piece('t2p',HIP,whole=True),piece('t3p',HIP3,whole=True)],
 'shoes':[piece('t1',FEET,whole=True),piece('t2',[(180,598),(180,545),(255,508),(300,508),(312,560),(340,560),(352,510),(396,510),(400,530),(450,560),(450,598)],whole=True),piece('t3',FEET,whole=True)],
 'chest':[piece('t1',[(262,250),(385,245),(376,300),(371,330),(374,392),(246,392),(256,350),(254,300)]),
          piece('t2',[(243,262),(270,252),(395,245),(398,268),(374,300),(378,392),(244,392),(256,340)]),
          piece('t3',[(232,258),(262,245),(362,240),(370,262),(383,300),(386,327),(425,327),(450,345),(405,350),(386,378),(376,350),(378,392),(246,392),(246,345),(210,330)])],
 'belt':[piece(n,s,only=red) for n,s in (('t1',[(243,368),(380,368),(392,470),(335,470),(338,402),(243,402)]),('t2',[(243,368),(380,368),(395,440),(392,470),(338,470),(342,402),(243,402)]),('t3',[(243,368),(380,368),(392,470),(325,470),(322,402),(290,402),(275,470),(255,470),(262,400),(243,400)]))],
 'gloves':[None,piece('t2',[(195,364),(250,364),(250,446),(195,446)],[(388,364),(452,364),(452,452),(388,452)]),piece('t3',[(185,330),(222,334),(251,372),(244,446),(205,444),(204,490),(180,490)],[(390,374),(420,330),(455,345),(470,480),(440,480),(425,452),(400,450)])],
 'shoulders':[piece('t1',[(262,250),(256,300),(256,350),(250,364),(205,350),(205,310)],[(385,245),(368,262),(366,330),(384,384),(392,360),(460,360),(450,310)]),
              piece('t2c',[(252,240),(292,248),(281,300),(265,372),(205,335),(205,310)],[(320,262),(340,240),(400,240),(440,325),(352,374),(338,330)]),
              piece('t3',[(366,262),(382,232),(436,240),(440,285),(434,334),(380,328),(378,300),(366,285)])],
 'head':[piece(n,[(215,95),(230,70),(265,75),(268,52),(355,52),(358,72),(418,78),(424,108),(330,96),(220,122)],only=lambda i:gold(i)) for n in ("t1","t2","t3")]
}
# The bare body without his own trousers, legs and feet: a pair of trousers and feet are always on him.
bare=out['bare'].copy();off=poly([(236,388),(374,388),(380,412),(390,440),(397,470),(400,500),(400,512),(450,560),(450,598),(180,598),(180,545),(250,512),(252,505),(247,480)])
b=bare[...,:3].astype(int);beige=(np.abs(b[...,0]-b[...,1])<26)&(b.min(-1)>95);beige[:,:225]=0;beige[:440]=0;beige[:,252:]=0
bare[...,3]=(bare[...,3]*(1-off)*(1-cv2.dilate(beige.astype(np.uint8),np.ones((3,3))))).astype(np.uint8)
knee=(out['t1'][...,3]/255*poly([(242,484),(294,484),(294,524),(258,524)],[(352,484),(394,484),(390,524),(358,524)]))[...,None]    # fur knees, so nothing gapes between short trousers and greaves
rgb=bare[...,:3]*(bare[...,3:]/255.)*(1-knee)+out['t1'][...,:3]*knee;al=1-(1-bare[...,3:]/255.)*(1-knee)
bare=np.dstack([rgb/np.maximum(al,.01),al*255]).clip(0,255).astype(np.uint8)
head=out['bare'].copy();head[...,3]=(head[...,3]*poly([(150,0),(470,0),(470,235),(400,245),(362,247),(335,258),(300,261),(272,252),(245,245),(150,235)])).astype(np.uint8)   # over his collar
X0,X1=140,560                                 # the part of the painting he fills
items=[('body',0,bare),('face',0,head)]+[(k,t,i) for k,l in P.items() for t,i in enumerate(l) if i is not None]
boxes,page,x,y,line=[],[],0,0,0
for n,t,i in sorted(items,key=lambda q:-np.ptp(np.nonzero(q[2][...,3]>8)[0])):
    ys,xs=np.nonzero(i[...,3]>8);a,b,c,d=xs.min(),ys.min(),xs.max()+1,ys.max()+1
    if x+c-a>1200:x,y,line=0,y+line+4,0
    page.append((i[b:d,a:c],x,y));boxes.append((n,t,[int(v) for v in (x,y,c-a,d-b,a-X0,b)]));x+=c-a+4;line=max(line,d-b)
sheet=np.zeros((y+line,1200,4),np.uint8)
for i,a,b in page:sheet[b:b+i.shape[0],a:a+i.shape[1]]=i
Image.fromarray(sheet).save('art/worn-small.webp',quality=88,method=6)
t={}
for n,k,b in sorted(boxes,key=lambda q:q[1]):t.setdefault(n,{})[k]=b
print('size',X1-X0,H,sheet.shape);print(json.dumps(t,separators=(',',':')))
if len(sys.argv)>1:                            # a picture with some mixes, to look at
    ORDER=['body','shoes','pants','chest','belt','gloves','shoulders','face','head'];S1=['pants','shoes','chest','belt','gloves','shoulders','head']
    mixes=[dict.fromkeys(S1,0),dict.fromkeys(S1,1),dict.fromkeys(S1,2)]+[dict(zip(S1,m)) for m in ((0,2,1,1,2,0,1),(2,0,0,2,1,2,0),(1,2,2,0,0,1,2),(0,1,2,1,2,1,0),(2,1,1,0,1,2,1))]
    w=Image.new('RGBA',(4*420,2*H),(228,214,184,255))
    for q,m in enumerate(mixes):
        for n in ORDER:
            b=t[n].get(m.get(n,0))
            if b:p=Image.fromarray(sheet[b[1]:b[1]+b[3],b[0]:b[0]+b[2]]);w.alpha_composite(p,((q%4)*420+b[4],(q//4)*H+b[5]))
    w.convert('RGB').save(sys.argv[1])
