# The round portrait (fight screen, profile): head and shoulders of every form, cut from the big opening pictures.
# Second and third form twice: without and with the wolf's claw marks. Writes art/head-*.webp. Run after big.py in tools/second-wukong and tools/third-wukong.
from PIL import Image
import os
import numpy as np
from scipy import ndimage as nd
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SIZE=240
BOX={'awakening':(600,312,680),'second':(607,190,400),'third':(690,205,430),'warrior':(650,325,430),'monkeyking':(757,475,430)}   # middle x, middle y, width in art/opening-wukong-*.webp
def cut(src,x,y,w,name):
    o=Image.new('RGBA',src.size);o.alpha_composite(src);o=o.crop((x-w//2,y-w//2,x+w-w//2,y+w-w//2))
    a=np.array(o)
    if name=='warrior':a[:int(w*.56),:int(w*.2)]=0   # his staff's glow behind the shoulder
    l,n=nd.label(a[...,3]>40);big=np.argmax(np.bincount(l.ravel())[1:])+1;a[~nd.binary_dilation(l==big,iterations=2)]=0;o=Image.fromarray(a)   # no loose bits of tail or glow
    o=o.convert('RGBa').resize((SIZE,SIZE),Image.LANCZOS).convert('RGBA');o.save('art/head-'+name+'.webp',quality=88,method=6)
for n,(x,y,w) in BOX.items():cut(Image.open(f'art/opening-wukong-{n}.webp').convert('RGBA'),x,y,w,n)
for n,mid in(('second',430),('third',420)):   # the scarred look only exists as a portrait: same painting, smaller
    x,y,w=BOX[n];k=824/1228;s=Image.open(f'art/portrait-{n}-2.webp').convert('RGBA');cut(s,round(mid+(x-{'second':604,'third':690}[n])*k),round(836+(y-1245)*k),round(w*k),n+'-scar')
