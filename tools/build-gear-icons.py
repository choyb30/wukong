# The 40 gear pictures of the Loadout sheet: each tier is what that form of Wukong wears (Hayden, 2026-12-30), T1 small Wukong to T5 Monkey King.
# Cuts tools/art-src/gear-t1 to -t5 (4 x 2 pieces on magenta) gear-knuckles (T2 weapon), gear-sandals (T2 shoes) and gear-helmet (T4 head) into art/gear-icons.webp:
# one row per tier, one column per slot in the order of SLOTS below, cells of CELL pixels. loadout-sheet.js reads it by that grid.
# Needs numpy, scipy, pillow. Run: python3 -I tools/build-gear-icons.py
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
SLOTS=['head','chest','belt','weapon','shoulders','gloves','pants','shoes']   # as they lie on the sheets, row by row
CELL,FILL=232,222
def cut(path):
    p=np.array(Image.open(path).convert('RGB')).astype(np.float32);h,w=p.shape[:2]
    bg=np.median(np.concatenate([p[6:30,40:-40].reshape(-1,3),p[-30:-6,40:-40].reshape(-1,3)]),0)
    m=np.minimum(p[...,0],p[...,2])-p[...,1];full=min(bg[0],bg[2])-bg[1]
    a=1-np.clip((m/full-.06)/(.74-.06),0,1)
    q=(p-(1-a[...,None])*bg)/np.maximum(a[...,None],.25)          # take the magenta out of the soft edge
    edge=nd.minimum_filter(a,5)<.98                               # what is left of it on the brown outline
    q[...,2]=np.where(edge,np.minimum(q[...,2],q[...,1]),q[...,2]);q[...,0]=np.where(edge,np.minimum(q[...,0],q[...,1]*1.18+8),q[...,0])
    a[:3]=a[-3:]=0;a[:,:3]=a[:,-3:]=0
    yy,xx=np.mgrid[:h,:w];R=22                                    # round corners of the screen capture
    dx=np.maximum(R-xx,xx-(w-1-R));dy=np.maximum(R-yy,yy-(h-1-R));a[(dx>0)&(dy>0)&(dx**2+dy**2>(R-3)**2)]=0
    lab,n=nd.label(a>.35);size=nd.sum(np.ones_like(a),lab,range(1,n+1))
    return np.dstack([np.clip(q,0,255),a*255]).astype(np.uint8),lab,[i+1 for i in range(n) if size[i]>14],nd.find_objects(lab)
def fit(rgba):
    im=Image.fromarray(rgba);im=im.crop(im.getchannel('A').point(lambda v:255*(v>30)).getbbox())
    s=min(1.25,FILL/max(im.size));im=im.convert('RGBa').resize((round(im.width*s),round(im.height*s)),Image.LANCZOS).convert('RGBA')
    out=Image.new('RGBA',(CELL,CELL));out.paste(im,((CELL-im.width)//2,(CELL-im.height)//2));return out
atlas=Image.new('RGBA',(CELL*8,CELL*5))
for t in range(5):
    rgba,lab,ids,box=cut(f'{ROOT}/tools/art-src/gear-t{t+1}.webp');h,w=lab.shape;groups={}
    big=[i for i in ids if (lab[box[i-1]]==i).sum()>600]
    mid=lambda i:((box[i-1][1].start+box[i-1][1].stop)/2,(box[i-1][0].start+box[i-1][0].stop)/2)
    cell=lambda i:min(3,int(mid(i)[0]/w*4))+4*(mid(i)[1]>h*.49)
    for i in big: groups.setdefault(cell(i),[]).append(i)
    for i in ids:                                                # crumbs (beads, hairs, leaves) go with the nearest piece
        if i in big: continue
        x,y=mid(i);d=lambda j:max(box[j-1][1].start-x,x-box[j-1][1].stop,0)+max(box[j-1][0].start-y,y-box[j-1][0].stop,0)
        j=min(big,key=d)
        if d(j)<14: groups[cell(j)].append(i)
    assert sorted(groups)==list(range(8)),(t,groups)
    for k,g in groups.items():
        one=rgba.copy();one[...,3]=np.where(nd.grey_dilation(np.isin(lab,g).astype(np.uint8),(3,3))>0,one[...,3],0)
        atlas.paste(fit(one),(k*CELL,t*CELL))
for name,k,t in (('knuckles',3,1),('sandals',7,1),('helmet',0,3)): atlas.paste(fit(cut(f'{ROOT}/tools/art-src/gear-{name}.webp')[0]),(k*CELL,t*CELL))
atlas.save(ROOT+'/art/gear-icons.webp',quality=90,method=6);print(atlas.size,os.path.getsize(ROOT+'/art/gear-icons.webp'))
bg=Image.new('RGBA',atlas.size,'#fbf6ea');bg.alpha_composite(atlas);bg.convert('RGB').save('/tmp/g/icons.png')
