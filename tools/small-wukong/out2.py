import pickle,json,re,sys,numpy as np
from PIL import Image
sys.argv=['x'];exec(open('build.py').read().split('fr={}')[0].replace("o=pickle.load(open('fin.pkl','rb'))",""))
src=open('pack.py').read();exec(src[src.index('def fur'):src.index('for k,v in S.items')])
D={}
for k in('t1','t2','h1','h2'):D.update(pickle.load(open(f'p-{k}.pkl','rb')))
def render(n,zoom=1):   # his picture at the old size (times zoom), P round it
    d=D[n];e,ax,ay=d['at'];P=d['P'];W,H=[round((t+2*P)*zoom) for t in d['size']];e/=zoom;ss=3 if zoom==1 else 1
    im=d['im'].transform((W*ss,H*ss),Image.AFFINE,(e/ss,0,5,0,e/ss,5),Image.BICUBIC)
    if ss>1:im=im.resize((W,H),Image.BOX)
    a=np.asarray(im.convert('RGBA')).astype(np.float32).copy();f=fur(a);mean=a[f][:,:3].mean(0);gain=np.clip(TARGET/mean,.85,1.2)
    r_,g_,b_=a[...,0],a[...,1],a[...,2];soft=np.clip((r_-b_-52)/16,0,1)*np.clip((r_*.93-g_)/8,0,1)*np.clip((g_-r_*.56)/10,0,1)
    a[...,:3]*=(1+(gain-1)*soft[...,None]);return clean(Image.fromarray(a.clip(0,255).astype(np.uint8)))
