# the fourth form's pictures laid out as pose sheets for the fifth: 12 poses each, 4 x 3, with room above for the feathers.
# Blue background, because his cape and feathers are red. Read from v166, where the fourth form's tables are.
import re,json,subprocess,io
from PIL import Image
G='/home/user/wukong/';V='2789b33';BLUE='#4f74c8';TALL,WIDE=300,326   # largest size of a pose in its 400 x 400 square
raw=lambda p:subprocess.run(['git','-C',G,'show',V+':'+p],capture_output=True).stdout
old=lambda p:Image.open(io.BytesIO(raw(p))).convert('RGBA')
table=lambda p,first:json.loads('{'+re.search(r'  warrior:\{("'+first+r'".*?)\},\n',raw(p).decode()).group(1)+'}')
T,U=table('wukong-forms.js','walk0'),table('staff-moves.js','reach')
A,B=old('art/fourth-wukong.webp'),old('art/fourth-wukong-staff.webp')
def g(n):
    b,I=(U[n[2:]],B) if n[:2]=='s_' else (T[n],A);return I.crop((b[0],b[1],b[0]+b[2],b[1]+b[3])),b[4],b[5]
st=['s_'+k for k in U if k!='fist' and not k.endswith('_top')]
four=lambda *a:[k+str(i) for k in a for i in range(4)]
S={'m1':four('walk','walkdown','walkup'),'m2':four('walkdownright','walkupright')+['idle0','ready0','ready1','jab0'],
'm3':four('run','rundown','runup'),'m4':four('rundownright','runupright')+['jab1','hook','attack0','attack1'],
'm5':['attack2','attack3']+four('hit','fall')+st[:2],'m6':st[2:14],'m7':st[14:],'w8':four('walk')}   # w8 = the side walk with both fists up, from ChatGPT's sheet of the fourth form
def layout(i,b,row=0):
    s=min(1.3,WIDE/(b[2]-b[0]),TALL/(b[3]-b[1]));w,h=round((b[2]-b[0])*s),round((b[3]-b[1])*s);return s,i%4*400+200-w//2,(i//4+row)*400+388-h,w,h
def fists():
    import numpy as np;from scipy import ndimage as nd
    a=np.asarray(Image.open('/mnt/project-files/wukong/forms/draw-wukong/sheets-fourth/chatgpt-8.png').convert('RGB')).astype(np.float32);bg=np.median(a[:40].reshape(-1,3),0)
    d=np.sqrt(((a-bg)**2).sum(2));al=np.clip((d-34)/40,0,1);l,n=nd.label(al>.5);z=nd.sum(al>.5,l,range(1,n+1));big=sorted(1+np.argsort(z)[-4:],key=lambda j:np.nonzero((l==j).any(0))[0][0])
    for j in big:
        m=al*nd.binary_dilation(l==j,iterations=2);r=((a-(1-m[...,None])*bg)/np.maximum(m,.3)[...,None]).clip(0,255);i=Image.fromarray(np.dstack([r,m*255]).astype(np.uint8));yield i.crop(i.getbbox())
low=lambda im:(lambda c:(c[0]+c[2])/2)(im.crop((0,int(im.height*.82),im.width,im.height)).getchannel('A').point(lambda v:255*(v>120)).getbbox())   # middle of his feet
def sheet(k):
    F=list(fists()) if k=='w8' else 0
    W=Image.new('RGB',(1600,1200),BLUE)
    for i,n in enumerate(S[k]):
        f=g(n)[0];b=f.getbbox();s,x,y,w,h=layout(i,b,k=='w8');p=f.crop(b).resize((w,h),3)
        if F:c=x+low(p);p=F[i].resize((round(F[i].width*h/F[i].height),h),3);x=round(c-low(p))
        W.paste(p,(x,y),p)
    return W
if __name__=='__main__':
    import sys;O=sys.argv[1]+'/';print(st,{k:len(v) for k,v in S.items()})
    N='1-walk-side-front-back 2-walk-diagonal-and-stand 3-run-side-front-back 4-run-diagonal-and-punches 5-hurt-and-defeat 6-staff-1 7-staff-2 8-walk-fists-up'.split()
    for k,n in zip(S,N):sheet(k).save(O+n+'.jpg',quality=93)
    a=Image.open('/mnt/project-files/wukong/forms/draw-wukong/wukong5-crystal.png');W=Image.new('RGB',(1100,1500),BLUE);W.paste(a,(95,95),a);W.save(O+'0-monkey-king.jpg',quality=95)
