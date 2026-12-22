# Developer tool. Cuts Hayden's HP/Qi sheet into art/hud/. Needs Pillow, numpy, scipy.
# python3 tools/cut-hud.py SHEET.png   (same layout on white, any size; boxes are fractions of the sheet)
import sys,os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
im=Image.open(sys.argv[1] if len(sys.argv)>1 else root+'/tools/art-src/wukong-hud-bars.webp').convert('RGBA')
flat=Image.new('RGBA',im.size,'white');flat.alpha_composite(im);a=np.asarray(flat.convert('RGB')).astype(np.float32)
H,W,_=a.shape
# name: x,y,w,h on a 512x288 layout, then output height
boxes={'medal':(25,36,123,117,264),'hp-full':(169,40,174,30,108),'hp-empty':(169,217,174,30,108),
 'qi-full':(360,39,135,46,138),'qi-empty':(360,205,135,46,138),'qi-ready':(360,149.7,135,46,138)}
def cut(b):
 x,y,w,h=[int(round(v*W/512)) for v in b[:4]];return a[y:y+h,x:x+w]
def mask(p,holes):
 white=p.min(2)>232;l,n=nd.label(white);edge=set(l[0])|set(l[-1])|set(l[:,0])|set(l[:,-1]);edge.discard(0)
 out=np.isin(l,list(edge))
 if holes:
  size=nd.sum(white,l,range(n+1));out|=np.isin(l,[i for i in range(1,n+1) if size[i]>40])
 solid=~out;l,n=nd.label(solid);size=nd.sum(solid,l,range(n+1));solid=l==int(np.argmax(size))  # drop stray specks
 solid=nd.binary_erosion(solid,iterations=max(1,W//1400))
 return nd.gaussian_filter(solid.astype(np.float32),W/2600)
masks={}
os.makedirs(root+'/art/hud',exist_ok=True)
for name,b in boxes.items():
 p=cut(b)
 if name=='qi-empty':p=p*.66     # darker, so the number on top stays readable
 m=masks['qi-full'] if name=='qi-ready' else mask(cut(b),name=='medal')
 masks[name]=m;m=m[:p.shape[0],:p.shape[1]]
 o=Image.fromarray(np.dstack([p,m*255]).clip(0,255).astype(np.uint8),'RGBA')
 k=min(1,b[4]/o.height);o=o.resize((round(o.width*k),round(o.height*k)),Image.LANCZOS)
 o.save(root+'/art/hud/'+name+'.webp',quality=90,method=6);print(name,o.size,'from',b[:4])
