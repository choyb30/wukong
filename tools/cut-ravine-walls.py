# Cuts Hayden's river painting and wall sheet for Misty Ravine.
# Usage: python3 -I tools/cut-ravine-walls.py WATER.jpg WALLS.png GAME_DIR
import sys,json
from PIL import Image,ImageFilter
import numpy as np
water,walls,G=sys.argv[1:4]
# River: a strip that repeats along its length (its last part fades into its start).
im=Image.open(water).convert('RGB');w,h=im.size;top=(h-1000)//2
a=np.asarray(im.crop((60,top,w-60,top+1000))).astype(np.float32);F=360;n=a.shape[1]-F
t=np.linspace(0,1,F)[None,:,None];t=t*t*(3-2*t)
a[:,:F]=a[:,:F]*t+a[:,n:]*(1-t);a=a[:,:n]
Image.fromarray(a.clip(0,255).astype('uint8')).resize((864,360),Image.LANCZOS).save(G+'/art/ravine-water.webp',quality=84,method=6)
# Walls: four pieces, slightly darker and cooler than painted so they stand apart from the floor.
s=Image.open(walls).convert('RGBA');W,H=s.size
p=np.asarray(s).astype(np.float32);rgb,al=p[...,:3],p[...,3]
pale=(rgb.min(-1)>188)&(rgb.max(-1)-rgb.min(-1)<34)      # leftover white paper round the bases
soft=np.asarray(Image.fromarray((pale*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)))>0
al=np.where(pale|(soft&(al<250))|(al<40),0,al)
p[...,:3]=rgb*np.array([.76,.84,.94]);p[...,3]=al
s=Image.fromarray(p.clip(0,255).astype('uint8'),'RGBA')
out=Image.new('RGBA',(1300,820));R={}
for i,k in enumerate(['ledge','rootwall','stonewall','pinewall']):
  q=s.crop((W//2*(i%2),[0,H//2][i//2],W//2*(i%2)+W//2,[H//2,H][i//2]))
  # Keep only solid parts when finding the edges, so stray specks don't widen the box.
  m=q.getchannel('A').point(lambda v:255 if v>90 else 0).filter(ImageFilter.MinFilter(7));b=m.getbbox();q=q.crop((max(0,b[0]-6),max(0,b[1]-6),b[2]+6,b[3]+6))
  f=620/q.width;a=np.asarray(q).astype(np.float32);a[...,:3]*=a[...,3:]/255
  z=np.asarray(Image.fromarray(a.astype('uint8'),'RGBA').resize((620,round(q.height*f)),Image.LANCZOS)).astype(np.float32)
  z[...,:3]=(z[...,:3]*255/np.maximum(z[...,3:],1)).clip(0,255)
  z=Image.fromarray(z.astype('uint8'),'RGBA');x,y=650*(i%2),410*(i//2);out.paste(z,(x,y));R[k]=[x,y,z.width,z.height]
out.save(G+'/art/ravine-walls.webp',quality=88,method=6)
print(json.dumps(R))
