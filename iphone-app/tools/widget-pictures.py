# Cuts the widget pictures: Wukong and his tree from the Home films, scenes, bamboo, seals. REPO, OUT = arguments.
import sys,os,json,subprocess;pass   # needs numpy, pillow, scipy, ffmpeg
import numpy as np
from PIL import Image,ImageEnhance
from scipy import ndimage as nd
R,O=sys.argv[1:3]
def put(im,name,**k):
    d=f'{O}/{name}.imageset';os.makedirs(d,exist_ok=True)
    e='jpg' if im.mode=='RGB' else 'png';p=f'{d}/{name}.{e}'
    if e=='jpg': im.save(p,quality=88)
    else:
        if k.get('q',1): im=im.quantize(256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.FLOYDSTEINBERG)
        im.save(p,optimize=True)
    c={"images":[{"filename":f"{name}.{e}","idiom":"universal"}],"info":{"author":"xcode","version":1}}
    if k.get('template'): c["properties"]={"template-rendering-intent":"template"}
    json.dump(c,open(d+'/Contents.json','w'),indent=1);print(name,im.size,os.path.getsize(p)//1024,'KB')
def frame(f,t):
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',f'{R}/art/home-ui/{f}.mp4','-frames:v','1','/tmp/w/fr.png'],check=True)
    a=np.asarray(Image.open('/tmp/w/fr.png').convert('RGB')).astype(float);r,g,b=a[...,0],a[...,1],a[...,2]
    k=b-np.maximum(r,g);ref=np.median(k[:60,-300:])
    al=1-np.clip((k-ref*.22)/(ref*.5),0,1);b=np.minimum(b,np.maximum(r,g)+8)
    lab,n=nd.label(al>.3);big=np.argmax(np.bincount(lab.ravel())[1:])+1
    al*=nd.binary_dilation(lab==big,iterations=2)
    return Image.fromarray(np.dstack([r,g,b,al*255]).clip(0,255).astype('uint8'))
A='awakening';W='wanderer'
for name,f,t in [('awakening-day',A,1.5),('awakening-morning',A+'-morning',1.5),('awakening-yawn',A+'-night',1.5),('awakening-peach',A,5),('awakening-tight',A+'-headband-tight',1.5),('awakening-sleep','living-sleep',1.5),
 ('second-day',W,.4),('second-morning',W+'-morning',1),('second-yawn',W+'-living-yawn',3),('second-peach',W,7),('second-tight',W+'-headband-tight',3),('second-sleep',W+'-night',1)]:
    put(frame(f,t).crop((360,60,1240,720)),name)
for name,t in [('fourth-day',7),('fourth-peach',5)]:
    put(frame('disciple',t).crop((150,0,1030,720)),name)
S=Image.open(f'{R}/art/home-scene-foothills.webp').convert('RGB')
def night(im):
    a=np.asarray(im).astype(float)/255*np.array([0x1b,0x35,0x50])/255
    h=im.height;t=np.linspace(0,1,h)[:,None,None]
    o=.8*(1-t)+.4*t;c=np.array([0x16,0x28,0x3c])*(1-t)+np.array([0x1d,0x3a,0x40])*t
    return Image.fromarray((a*255*(1-o)+c*o).clip(0,255).astype('uint8'))
def cover(w,h,zoom,px,py):   # like css background-size zoom*w, position px py
    s=1170/(w*zoom);W_,H_=w*zoom,w*zoom*1470/1170
    x=(W_-w)*px;y=(H_-h)*py
    return S.crop([round(v*s) for v in(x,y,x+w,y+h)]).resize((round(w*3),round(h*3)),Image.LANCZOS)
for n,a in {'sceneSmall':(158,158,2.3,.5,.46),'sceneMedium':(338,158,1.5,.5,.44),'sceneLarge':(338,354,1.7,.5,.40),'sceneFocus':(361,96,1.5,.30,.24)}.items():
    im=cover(*a);put(im,n)
    if n!='sceneFocus': put(night(im),n+'Night')
for i in(1,3): put(Image.open(f'{R}/art/slat{i}.png').convert('RGBA').resize((948,146),Image.LANCZOS),f'slat{i}')
for i in range(3): put(Image.open(f'{R}/art/home-seal{i}.webp').convert('RGBA').resize((96,96),Image.LANCZOS),f'seal{i}')
b=Image.open(f'{R}/art/red-brush.webp').convert('RGBA');put(b.crop(b.getbbox()).resize((735,60),Image.LANCZOS),'brush')
c=Image.open(f'{R}/icons/crown-mark.png').convert('RGBA');put(c.crop(c.getbbox()).resize((156,int(156*c.getbbox()[3]/c.getbbox()[2])),Image.LANCZOS),'crownMark',template=1,q=0)
for n in("third","monkeyking"): put(Image.open(f"{os.path.dirname(O)}/{n}.png").convert('RGBA'),n+'-day',q=0)
