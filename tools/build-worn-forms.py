"""Wanderer, Disciple, Warrior and Monkey King with their gear on, for the Equipment screen (worn-gear.js), like
tools/build-worn-gear.py does for small Wukong. Sources: tools/art-src/worn/FORM-bare, -t1 to -t5, -t2-cape .png: screen captures of Flow
paintings, all in one pose. Each is laid exactly over the bare one, then cut into pieces by the outlines (x, y) in SHAPES.
What a piece hides in its own painting is taken from the bare one (trousers) or filled in (chest under belt and shoulder pieces).
Run from the game folder: python3 tools/build-worn-forms.py [form] [mix.png]   (numpy, pillow, opencv). Writes art/worn-FORM.webp
and tools/art-src/worn/FORM.json, which tools/build-worn-forms.py table puts into worn-gear.js."""
import json,sys,re
import cv2,numpy as np
from PIL import Image
D='tools/art-src/worn/';H,W=598,743
SETS={'second':['t1','t2','t2-cape','t3'],'third':['t1','t2','t2-cape','t3'],'fourth':['t1','t2','t2-cape','t3','t4'],'fifth':['t1','t2','t2-cape','t3','t4','t5']}
FIT={'second':[(293,71,378,156),(453,291,518,386),(260,331,288,364),(418,336,443,368)],'third':[(293,76,383,148),(453,266,523,401),(248,336,278,368),(410,321,440,351)],
 'fourth':[(343,111,408,171),(473,346,553,506),(193,26,238,576),(423,306,448,344)],'fifth':[(378,146,438,194),(493,351,568,491),(260,96,300,578),(453,316,478,350)]}   # face, tail, hands, staff: the same in every painting

# ---- cutting out of the pink, and laying one painting over the other ----
def cut(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(np.float32)[34:632,52:795];back=np.median(a[5:15,5:200].reshape(-1,3),0)
    pink=np.minimum(a[...,0],a[...,2])-a[...,1];full=min(back[0],back[2])-back[1];al=1-np.clip((pink/full-.12)/.7,0,1)
    n,lab,st,_=cv2.connectedComponentsWithStats((al>.3).astype(np.uint8));k=1+np.argmax(st[1:,4]);al*=cv2.dilate((lab==k).astype(np.uint8),np.ones((5,5)))
    rgb=(a-back*(1-al[...,None]))/np.maximum(al[...,None],.15)
    sp=np.clip(np.minimum(rgb[...,0],rgb[...,2])-rgb[...,1]-6,0,None)*(cv2.dilate((al<.5).astype(np.uint8),np.ones((7,7)))|(pink>25))
    rgb[...,0]-=sp;rgb[...,2]-=sp
    return np.dstack([np.clip(rgb,0,255),al*255]).astype(np.uint8)
def grey(i):
    a=i[...,3:]/255.;return cv2.GaussianBlur(((i[...,:3]*a+120*(1-a)).mean(-1)).astype(np.float32),(0,0),2)
def fitted(form):
    b=cut(D+form+'-bare.png');m=np.zeros((H,W),np.uint8);out={'bare':b}
    for x0,y0,x1,y1 in FIT[form]:m[y0:y1,x0:x1]=255
    for n in SETS[form]:
        i=cut(D+form+'-'+n+'.png');M=np.eye(2,3,dtype=np.float32);c,M=cv2.findTransformECC(grey(b),grey(i),M,cv2.MOTION_AFFINE,(3,400,1e-6),m,5)
        pm=i.astype(np.float32);pm[...,:3]*=pm[...,3:]/255
        w=cv2.warpAffine(pm,M,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP).clip(0,255);w[...,:3]/=np.maximum(w[...,3:]/255,.02);out[n]=w.clip(0,255).astype(np.uint8)
    return out

# ---- colours ----
def soft(i,s=1.1):return cv2.GaussianBlur(i[...,:3],(0,0),s).astype(np.float32)
def fur(i):
    a=soft(i);mx=a.max(-1);mn=a.min(-1);s=(mx-mn)/np.maximum(mx,1);r,g,b=a[...,0],a[...,1],a[...,2];return (r>g*1.17)&(g>b*1.12)&(s>.4)&(mx>105)
def skin(i):
    a=soft(i);return (a[...,0]>a[...,1]*1.2)&(a[...,0]>150)&(a[...,2]>a[...,0]*.52)
def red(i):
    a=soft(i,.8);return (a[...,0]>a[...,1]*1.6)&(a[...,0]>66)&(np.abs(a[...,1]-a[...,2])<34)
def beige(i):
    a=soft(i,.8);r,g,b=a[...,0],a[...,1],a[...,2];return (r>132)&(g>112)&(r>g*1.04)&(r<g*1.35)&(g>b*1.08)
def green(i):
    a=soft(i,.6);return (a[...,1]>a[...,0]*.97)&(a[...,1]>70)

# ---- pieces ----
def poly(ps,s=.7):
    m=np.zeros((H,W),np.uint8)
    for p in ps:cv2.fillPoly(m,[np.array(p,np.int32)],255)
    return cv2.GaussianBlur(m,(0,0),s).astype(np.float32)/255
def tidy(k,small=60,hole=140):
    k=cv2.morphologyEx(k.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8));k=cv2.morphologyEx(k,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    for v,lim in ((1,small),(0,hole)):
        c,lab,st,_=cv2.connectedComponentsWithStats((k==v).astype(np.uint8))
        for j in range(1,c):
            if st[j,4]<lim:k[lab==j]=1-v
    return k
def wide(m):                                 # real patches of fur, not the thin brown outlines
    return cv2.dilate(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)),np.ones((3,3),np.uint8))>0
def piece(i,ps,drop=(),only=None,hole=140,small=60):
    """The part of painting i inside the outlines ps, without the colours in drop (or with only one colour)."""
    i=i.copy();a=i[...,3]/255.*poly(ps)
    if only or drop:
        k=cv2.dilate(only(i).astype(np.uint8),np.ones((3,3),np.uint8))>0 if only else ~wide(np.any([d(i) for d in drop],0))
        k=tidy(k&(a>.4),small,hole);a=a*np.clip(cv2.GaussianBlur(k.astype(np.float32),(0,0),.8)*1.15,0,1)
    i[...,3]=(a*255).astype(np.uint8);return i
def over(lo,up):
    a=up[...,3:]/255.;b=lo[...,3:]/255.;al=a+b*(1-a);rgb=(up[...,:3]*a+lo[...,:3]*b*(1-a))/np.maximum(al,.004);return np.dstack([rgb,al*255]).clip(0,255).astype(np.uint8)
def mirror(p,y,n,up=False,within=None):
    """Carries a piece on for n rows past row y (under the belt), as its own mirror image."""
    p=p.copy();lim=np.ones((H,W),np.uint8)*255 if within is None else within[...,3]
    for k in range(n):
        s,t=(y+k,y-1-k) if up else (y-k-3,y-2+k)
        new=p[s].copy();new[:,3]=np.minimum(new[:,3],lim[t]);p[t]=np.where(p[t,:,3:]>new[:,3:],p[t],new)
    return p
def fill(p,want):
    """Fills what other gear covered: inside `want`, from the colours of the piece itself."""
    have=p[...,3]>200;m=((want>.5)&~have).astype(np.uint8);near=cv2.dilate(have.astype(np.uint8),np.ones((61,61)));m&=near
    gone=cv2.erode(have.astype(np.uint8),np.ones((3,3),np.uint8))==0;zone=cv2.dilate(m,np.ones((9,9),np.uint8))>0;ys,xs=np.nonzero(zone)
    if not len(ys):return p
    b=np.s_[max(0,ys.min()-6):ys.max()+7,max(0,xs.min()-6):xs.max()+7];src=p[...,:3].copy();far=gone&~zone;src[far]=p[...,:3][have].mean(0)
    o=src.copy();o[b]=cv2.inpaint(src[b].copy(),(gone&zone).astype(np.uint8)[b],4,cv2.INPAINT_TELEA)
    q=p.copy();q[...,:3]=np.where(m[...,None]>0,o,q[...,:3]);q[...,3]=np.maximum(q[...,3],(m*255*np.clip(want,0,1)).astype(np.uint8));return q
def like(i,mask,ref,refmask):
    """Gives the masked colours of i the mean and spread of ref."""
    q=i.astype(np.float32)
    A=i[mask][:,:3].astype(np.float32);B=ref[refmask][:,:3].astype(np.float32);t=(q[...,:3]-A.mean(0))*np.clip(B.std(0)/A.std(0),.7,1.3)+B.mean(0)
    w=cv2.GaussianBlur(mask.astype(np.float32),(0,0),1.5)[...,None];q[...,:3]=q[...,:3]*(1-w)+t*w;return q.clip(0,255).astype(np.uint8)
def discs(l):
    m=np.zeros((H*4,W*4),np.uint8)
    for x,y,a,b in l:cv2.ellipse(m,(int(x*4),int(y*4)),(int(a*4),int(b*4)),0,0,360,255,-1)
    return cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def trousers(o,n,S):
    """Trousers of a set: what shows below the skirts from its own painting, the rest is the bare one's in the same colour; knee pads on top."""
    b=piece(o['bare'],[S['trousers']]);wider=np.clip(cv2.dilate(poly([S['trousers']]),np.ones((9,9)))*1.0,0,1);f=wide(fur(o['bare']))|wide(skin(o['bare']))
    b[...,3]=(o['bare'][...,3]*np.maximum(poly([S['trousers']]),wider*(1-cv2.GaussianBlur(f.astype(np.float32),(0,0),.7)))).astype(np.uint8)   # with its whole outline
    if n=='bare':return b
    i=o[n];see=poly([S['see'][n]],2.5);pad=discs(S['pads'][n]);near=cv2.dilate(pad,np.ones((9,9)))
    if n=='t5':                                               # dark brown: only the light and shade of the bare one
        l=b[...,:3].astype(np.float32).mean(-1,keepdims=True);m=l[b[...,3]>240].mean();b[...,:3]=(np.clip(l/m,.2,1.25)*np.array([112,88,76])).clip(0,255)
    else:
        cloth=(see>.9)&(i[...,3]>240)&beige(i)&(near<.1);bc=(b[...,3]>240)&beige(b);b=like(b,bc|((b[...,3]>0)&~bc),i,cloth)
        up=i.copy();bad=cv2.dilate((red(i)|fur(i)&~beige(i)).astype(np.uint8),np.ones((5,5),np.uint8))
        up[...,3]=(i[...,3]*see*(1-near)*(1-cv2.GaussianBlur(tidy(bad>0,80,20).astype(np.float32),(0,0),1))).astype(np.uint8);b=over(b,up)
    k=i.copy();k[...,3]=(i[...,3]*pad).astype(np.uint8);return over(b,k)

# His story marks, taken off his big pictures (art/portrait-FORM-0 to 3): his master's name on the belt, the claw marks on face and arm.
def flat(p):
    a=np.asarray(Image.open(p).convert('RGBA')).astype(np.float32);return a[...,:3]*a[...,3:]/255+150*(1-a[...,3:]/255)
def mark(a,b,o,turn=0,grow=26):
    """What picture b has more than a, laid on painting o where the same spot is. Returns a piece."""
    d=cv2.GaussianBlur(np.abs(flat(b)-flat(a)).sum(-1),(0,0),1);d=cv2.morphologyEx((d>45).astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8));c,lab,st,_=cv2.connectedComponentsWithStats(cv2.dilate(d,np.ones((15,15),np.uint8)))
    j=1+np.argmax(st[1:,4]);x,y,w,h=[int(v) for v in st[j,:4]];d=d*(lab==j);H0,W0=d.shape;x0,y0,x1,y1=max(0,x-grow*2),max(0,y-grow*2),min(W0,x+w+grow*2),min(H0,y+h+grow*2)
    A=flat(a)[y0:y1,x0:x1];B=flat(b)[y0:y1,x0:x1];D=cv2.GaussianBlur(cv2.dilate(d,np.ones((3,3),np.uint8)).astype(np.float32),(0,0),1.2)[y0:y1,x0:x1]
    al=o[...,3:]/255.;big=(o[...,:3]*al+150*(1-al)).astype(np.uint8);best=(-1,)
    for k in np.arange(.4,.95,.01):
        t=cv2.resize(A,None,fx=k,fy=k,interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8)
        if min(t.shape[:2])<12:continue
        v=cv2.minMaxLoc(cv2.matchTemplate(big,t,cv2.TM_CCOEFF_NORMED));best=max(best,(v[1],k,v[3]))
    q,k,(px,py)=best;print('  mark',b[13:],round(q,3),round(k,2),px,py);q=np.zeros((H,W,4),np.uint8);S=lambda i:cv2.resize(i,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    t=S(B);h,w=t.shape[:2];q[py:py+h,px:px+w]=np.dstack([t,S(D)*255]).clip(0,255);return q
def written(form,o,belts,places):
    """The four characters on each red sash (dark ink on nothing), at x, y with the width given."""
    a,b=flat('art/portrait-second-0.webp'),flat('art/portrait-second-1.webp');d=np.clip((a.mean(-1)-b.mean(-1)-14)/40,0,1);ys,xs=np.nonzero(cv2.morphologyEx((d>.4).astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8)))
    d=d[ys.min():ys.max()+1,xs.min():xs.max()+1];out={}
    for n,(x,y,w) in places.items():
        k=w/d.shape[1];t=cv2.resize(d,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);q=np.zeros((H,W,4),np.uint8);q[...,:3]=(43,22,18);q[y:y+t.shape[0],x:x+t.shape[1],3]=t*235;out[n]=q
    return out

SHAPES=json.load(open(D+'shapes.json'))
def build(form,mix=None):
    S=SHAPES[form];o=fitted(form);P={};Y0,Y1=S['belt_y'];cloth=(fur,)
    # chest: down to under the thinnest belt, and out to the shoulder seams
    torso=None;P['chest']={}
    for n,(up,low) in S['chest'].items():
        whole=n=='t5';p=piece(o[n],[up],() if whole else cloth)
        if n=='t2':torso=np.where(np.arange(H)[:,None]<Y0,p[...,3]/255.,0)
        P['chest'][n]=(p,low)
    for n,(p,low) in P['chest'].items():
        if n!='t2':p=fill(p,torso*(np.arange(H)[:,None]<S['chest_end'][n]-2))
        p=mirror(p,S['chest_end'][n],max(0,Y1-S['chest_end'][n]),within=o['bare'])
        for q in low:p=over(p,mirror(piece(o[n],[q],() if n=='t5' else ((red,beige,fur) if form!='third' else (red,fur))),S['skirt_y'][n],10,True,o['bare']))
        if n in S.get('skirt_fill',{}):                       # tunic under the ends of the sash
            p=fill(p,poly(S['skirt_fill'][n]))
        P['chest'][n]=p
    # trousers and kilt
    k=piece(o['t1'],[S['kilt']],cloth,hole=60);x0,y0,x1,y1=S['sash'];m=np.zeros((H,W),np.uint8);m[y0:y1,x0:x1]=red(o['t1'])[y0:y1,x0:x1];m=cv2.dilate(m,np.ones((11,11),np.uint8));m&=(poly([S['kilt']])>.5).astype(np.uint8)
    hid=k[...,3]<60;k[hid,:3]=k[k[...,3]>240][:,:3].mean(0);k[...,3]=np.where(m>0,np.maximum(k[...,3],(o['t1'][...,3]*poly([S['kilt']])).astype(np.uint8)),k[...,3]);k[...,:3]=cv2.inpaint(k[...,:3],m,5,cv2.INPAINT_TELEA);k=mirror(k,S['kilt_y'],10,True,o['bare'])
    P['pants']={'t1':k,'t2':trousers(o,'bare',S),**{n:trousers(o,n,S) for n in S['see']}}
    P['belt']={n:piece(o[n],[p],() if n=='t5' else (),None if n=='t5' else red,hole=40) for n,p in S['belt'].items()}
    P['gloves']={n:piece(o[n],p,() if n=='t5' else cloth) for n,p in S['gloves'].items()}
    P['shoulders']={n:piece(o['t2-cape' if n=='t2' else n],p,(red,) if n=='t5' else cloth) for n,p in S['shoulders'].items()}
    g=P['gloves']['t1'];c=g[...,:3].astype(np.float32);f=(c[...,2]>c[...,1]*.9)[...,None]      # bandages: no pink left from the background
    g[...,:3]=np.where(f,np.stack([c[...,0],np.maximum(c[...,1],c[...,0]*.91),np.minimum(c[...,2],c[...,0]*.8)],-1),c).clip(0,255)
    P['shoes']={n:piece(o[n],p) for n,p in S['shoes'].items()}
    # every head whole; its fur in the colour of the bare one
    bh=piece(o['bare'],[S['head']['t2']]);bf=fur(bh)&(bh[...,3]>240)&~skin(bh);P['head']={}
    for n,p in S['head'].items():
        h=piece(o[n],[p]);f=fur(h)&(h[...,3]>240)&~skin(h)
        if 'staff' in S:h[...,3]=(h[...,3]*(1-poly([[(270,100),(294,100),(294,170),(270,170)]],.4))).astype(np.uint8)
        P['head'][n]=like(h,f,o['bare'],bf) if S.get('hair') and n in S['hair'] else h
    # the bare body: no head, trousers, feet or staff; fur legs as they are under a kilt
    b=o['bare'].copy();rim=(cv2.dilate(poly([S['trousers']]),np.ones((11,11)))>.3)&~wide(fur(b));b[...,3]=np.where(rim,0,b[...,3])
    whole=cv2.morphologyEx((b[...,3]>128).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((11,11),np.uint8));gap=rim&(whole>0);b[...,:3]=cv2.inpaint(b[...,:3].copy(),rim.astype(np.uint8),4,cv2.INPAINT_TELEA) if gap.any() else b[...,:3];b[...,3]=np.where(gap,255,b[...,3]);off=[S['trousers'],*S['legs_off'],*S.get('staff',[])];b[...,3]=(b[...,3]*(1-poly(off))).astype(np.uint8)
    b[...,3]=(b[...,3]*(1-poly([S['head_off']]))).astype(np.uint8)
    # his shoulders are broader bare than in the sleeves: what would stick out is a piece of its own, for the look with one bare arm
    R=cv2.dilate(poly(S['shoulders']['t1']),np.ones((31,31)))>.5;slim=np.where(R,np.minimum(b[...,3],o['t1'][...,3]),b[...,3]);arm=b.copy();arm[...,3]=np.where(slim<b[...,3],b[...,3],0);b[...,3]=slim
    leg=piece(o['t1'],S['knees']);leg[...,3]=np.where((tidy(fur(leg)|(soft(leg).max(-1)<95),40,400)>0)|(poly([S['trousers']])>.5),leg[...,3],0)
    one={'body':over(b,leg),'hand':piece(o['bare'],S['hands'],(beige,) if 'staff' in S else (),hole=60),'wheat':piece(o['t1'],[S['wheat']],(green,),small=25,hole=4)}
    if 'staff' in S:one['staff']=piece(o['bare'],S['staff'])
    if 'back' in S:                                           # the Monkey King's cape hangs behind him, also where others are slimmer
        c=piece(o['t5'],[S['back']],only=red,hole=40);a=soft(o['t5'],.8);c[...,3]=np.where(cv2.dilate(((a[...,1]>98)&(o['t5'][...,3]>235)&(np.arange(W)>298)).astype(np.uint8),np.ones((7,7),np.uint8))>0,0,c[...,3]);one['back']=fill(c,poly(S['back_fill'],2))
    items=[(n,0,i) for n,i in one.items()]+[('arm',2,arm)]+[(k,int(n[1])-1,i) for k,l in P.items() for n,i in l.items()]
    if form!='fifth':
        pic='art/portrait-'+form+('-staff' if form=='fourth' else '')+'-';mine=o['t4' if form=='fourth' else 't2']
        items+=[('scar',0,mark(pic+'1.webp',pic+'2.webp',mine)),('claw',0,mark(pic+'2.webp',pic+'3.webp',mine) if form!='third' else       # he crosses his arms in that picture; the painting itself has them
            piece(o['t3'],[[(404,196),(426,196),(426,242),(404,242)]],only=lambda i:(soft(i,.5)[...,0]>soft(i,.5)[...,1]*1.7)&(soft(i,.5)[...,0]<190),small=6))]
    items+=[('name',int(n[1])-1,i) for n,i in written(form,o,P['belt'],S['name']).items()]
    boxes,page,x,y,line=[],[],0,0,0
    for n,t,i in sorted(items,key=lambda q:-np.ptp(np.nonzero(q[2][...,3]>8)[0])):
        ys,xs=np.nonzero(i[...,3]>8);a,b,c,d=xs.min(),ys.min(),xs.max()+1,ys.max()+1
        if x+c-a>1200:x,y,line=0,y+line+4,0
        page.append((i[b:d,a:c],x,y));boxes.append((n,t,[int(v) for v in (x,y,c-a,d-b,a,b)]));x+=c-a+4;line=max(line,d-b)
    sheet=np.zeros((y+line,1200,4),np.uint8)
    for i,a,b in page:sheet[b:b+i.shape[0],a:a+i.shape[1]]=i
    Image.fromarray(sheet).save('art/worn-'+form+'.webp',quality=88,method=6);t={}
    for n,k,b in sorted(boxes,key=lambda q:q[1]):t.setdefault(n,{})[str(k)]=b
    t['head'].setdefault('2',t['head']['1'])                  # tier 3 wears the same headband as tier 2
    json.dump(t,open(D+form+'.json','w'),separators=(',',':'));print(form,sheet.shape)
    if mix:look(sheet,t,mix,o,form)
ORDER=['back','body','arm','shoes','pants','chest','belt','name','hand','gloves','shoulders','staff','head','scar','wheat']
def look(sheet,t,path,o,form):
    top=len(t['chest']);S1=['pants','shoes','chest','belt','gloves','shoulders','head'];r=np.random.default_rng(7)
    mixes=[dict.fromkeys(S1,k) for k in range(top)];mixes+=[dict(zip(S1,r.integers(0,top,7))) for _ in range(10-top)]
    X=130 if form in('second','third') else 170;WW=400;w=Image.new('RGBA',(5*WW,2*H),(228,214,184,255))
    for q,m in enumerate(mixes):
        for n in ORDER:
            if n=='back' and m['shoulders']!=4:continue
            if n=='claw':continue
            b=t.get(n,{}).get(str(m['shoulders'] if n=='arm' else m['belt'] if n=='name' else m.get(n,0)))
            if b:
                p=Image.new('RGBA',(W,H));p.paste(Image.fromarray(sheet[b[1]:b[1]+b[3],b[0]:b[0]+b[2]]),(b[4],b[5]));w.alpha_composite(p.crop((X,0,X+WW,H)),((q%5)*WW,(q//5)*H))
    w.convert('RGB').save(path)
if __name__=='__main__':
    if sys.argv[1:2]==['table']:
        s=open('worn-gear.js').read()
        for f in SETS:s=re.sub(r'(\n const '+f.upper()+r'=).*',lambda m:m[1]+open(D+f+'.json').read(),s)
        open('worn-gear.js','w').write(s)
    else:
        for f in ([sys.argv[1]] if len(sys.argv)>1 else SETS):build(f,sys.argv[2] if len(sys.argv)>2 else None)
