# the painted poses -> art/fourth-wukong.webp and art/fourth-wukong-staff.webp, with their tables in the code
import pickle,json,re,numpy as np
from PIL import Image,ImageOps,ImageDraw
from sheets import S,T,U,G
D={}
for k in S:D.update(pickle.load(open(f'p-{k}.pkl','rb')))
D.update(pickle.load(open('p-legs.pkl','rb')))   # legs under an attack on the move, from legs.py
def render(n):
    d=D[n];e,ax,ay=d['at'];P=d['P'];W,H=[t+2*P for t in d['size']]
    x0,y0=max(0,0),0
    im=d['im'].transform((W*3,H*3),Image.AFFINE,(e/3,0,5,0,e/3,5),Image.BICUBIC).resize((W,H),Image.BOX)
    return im.convert('RGBA')
fr={}
for n in D:
    f=render(n);d=D[n];P=d['P'];b=f.getchannel('A').point(lambda v:255 if v>10 else 0).getbbox();fr[n]=(f.crop(b),d['feet'][0]+P-b[0],d['feet'][1]+P-b[1])
f,x,y=fr['idle0']
def breathe(px):   # chest and head rise a little, the legs stand still
    a=np.asarray(f.convert('RGBa')).astype(np.float32);H=len(a);o=np.zeros((H+px,)+a.shape[1:],np.float32);belt=int(y-128);top=int(y-190)
    for j in range(H+px):
        k=j-px   # row of the old picture's frame
        s=k if k>=belt else k+px*min(1,(belt-k)/(belt-top))
        i=int(np.floor(s));t=s-i;i=max(0,min(H-1,i));o[j]=a[i]*(1-t)+a[min(H-1,i+1)]*t
    return Image.fromarray(o.clip(0,255).astype(np.uint8),'RGBa').convert('RGBA'),x,y+px
fr['idle1']=breathe(2);fr['idle2']=breathe(4);fr['idle3']=breathe(2)
grey=ImageOps.grayscale(f.convert('RGB'))
for key,low,mid,high in(('stone','#2b2723','#8b867b','#ebe6d8'),('ghost','#b07a1c','#ffd872','#fffbe0')):
    t=ImageOps.colorize(grey,low,high,mid).convert('RGBA');t.putalpha(f.getchannel('A'));fr[key]=(t,x,y)
from tops import top,legs,BELT,belt
pickle.dump(fr,open('fr0.pkl','wb'))
for k in BELT:BELT[k]=belt(fr[k],BELT[k])
print(BELT)
for k in list(BELT):   # hitting on the move: legs, and upper bodies without legs
    if k[:4]=='legs':fr[k]=legs(k,fr[k])
    else:fr[k+'_top']=top(k,fr[k])
for k in list(fr):
    if k[:4]=='legs' or k[-4:]=='_top':f,x,y=fr[k];q=f.getchannel('A').point(lambda v:255 if v>10 else 0).getbbox();fr[k]=(f.crop(q),x-q[0],y-q[1])
main={k:v for k,v in fr.items() if k[:2]!='s_'};staff={k[2:]:v for k,v in fr.items() if k[:2]=='s_'}
print('missing',set(T)-set(main),set(U)-set(staff),'extra',set(main)-set(T))
def pack(fr,W,path,extra):
    px=py=sh=0;sp={};N={}
    for k,(f,*_) in sorted(fr.items(),key=lambda f:-f[1][0].height):
        if px+f.width>W:px,py,sh=0,py+sh+2,0
        sp[k]=(px,py);px+=f.width+2;sh=max(sh,f.height)
    A=Image.new('RGBA',(W,py+sh))
    for k,(f,fx,fy) in fr.items():A.paste(f,sp[k]);N[k]=[*sp[k],*f.size,round(fx,1),round(fy,1)]+extra(k)
    A.save(G+path,quality=90,method=6);print(path,A.size);return N
a=pack(main,1600,'art/fourth-wukong.webp',lambda k:[]);b=pack(staff,1600,'art/fourth-wukong-staff.webp',lambda k:U[k.replace('_top','')][6:]);b['fist']=U['fist']
s=open(G+'wukong-forms.js').read();s=re.sub(r'  warrior:\{"(walk|idle)0".*?\},\n','  warrior:'+json.dumps(a,separators=(',',':'))+',\n',s,count=1)
B={k:'[%d,%d]'%tuple(v) for k,v in BELT.items()};s=re.sub(r'  warrior:\{walk:\[\[.*?\},\n','  warrior:{walk:['+','.join(B[f'legs{i}'] for i in range(4))+'],'+','.join(k+':'+v for k,v in B.items() if k[:4]!='legs')+'},\n',s,count=1)
open(G+'wukong-forms.js','w').write(s)
s=open(G+'staff-moves.js').read();s=re.sub(r'  warrior:\{"reach".*?\},\n','  warrior:'+json.dumps(b,separators=(',',':'))+',\n',s,count=1);open(G+'staff-moves.js','w').write(s)
W=Image.new('RGB',(12*170,9*190),'#8a9a5b')
g=ImageDraw.Draw(W)
for j,(n,(f,fx,fy)) in enumerate(fr.items()):
    q=.66;t=f.resize((int(f.width*q),int(f.height*q)),3);W.paste(t,(int(j%12*170+85-fx*q),int(j//12*190+182-fy*q)),t);g.text((j%12*170+4,j//12*190+4),n)
W.save('all.jpg',quality=92);pickle.dump(fr,open('fr.pkl','wb'))
