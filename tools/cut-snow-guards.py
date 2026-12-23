# Cuts Hayden's nine green-screen Flow sheets (1152 x 864, 4 x 3 figures) into the snow camp art:
# art/guard-yak.webp, art/guard-leopard.webp, art/guard-owl.webp (4 x 7 cells),
# art/guard-ice.webp (thrown and rising things, 4 x 3 cells of 288) and art/snow-camp.webp.
# Rows of a guard sheet: 0-2 phase one, 3-5 phase two, 6 hurt, rage, kneel, lying.
# Run from the game folder: python3 -I tools/cut-snow-guards.py FOLDER_WITH_JPGS   (needs scipy)
import sys,glob
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC=sys.argv[1]
W,H,AX,AY=340,300,170,262      # cell size and where the feet stand inside it
def find(tag):return glob.glob(f'{SRC}/*{tag}.jpg')[0]
def key(path):
    a=np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    bg=np.median(a[:10].reshape(-1,3),axis=0)
    excess=a[...,1]-np.maximum(a[...,0],a[...,2])
    alpha=np.clip(1-(excess-16)/(bg[1]-max(bg[0],bg[2])-62),0,1);alpha[alpha<.06]=0
    k=np.maximum(alpha,.08)[...,None]
    rgb=np.clip((a-(1-k)*bg)/k,0,255)
    rgb[...,1]=np.minimum(rgb[...,1],np.maximum(rgb[...,0],rgb[...,2])*1.02+2)
    return rgb,alpha
def cells(path):
    """The twelve figures: each picture part goes to the cell that holds most of it."""
    rgb,alpha=key(path)
    label,n=nd.label(nd.binary_dilation(alpha>.12,iterations=2))
    yy,xx=np.mgrid[0:alpha.shape[0],0:alpha.shape[1]]
    home=np.minimum(yy//288,2)*4+np.minimum(xx//288,3)
    owner=np.full(n+1,-1)
    for l in range(1,n+1):
        m=label==l
        owner[l]=np.bincount(home[m],minlength=12).argmax()
    out=[]
    for i in range(12):
        keep=(owner[label]==i)&(label>0)
        cut=np.dstack([rgb,alpha*keep*255]).astype(np.uint8)
        ys,xs=np.where((alpha*keep)>.5)
        out.append((Image.fromarray(cut,'RGBA').convert('RGBa'),(xs.min(),ys.min(),xs.max(),ys.max())))
    return out
# Middle of the feet and ground line of each figure, read off the pictures.
from importlib.machinery import SourceFileLoader
FEET=SourceFileLoader('feet',__file__.replace('cut-snow-guards.py','snow-guard-feet.py')).load_module().FEET
def place(im,fx,fy,s=1):
    return im.transform((W,H),Image.AFFINE,(1/s,0,fx-AX/s,0,1/s,fy-AY/s),Image.BICUBIC).convert('RGBA')
if __name__=='__main__':
    down=cells(find('6230bd32'))
    for g,(name,one,two,s1,s2,s3) in enumerate([('yak','08d5e892','82a2428d',1,1,1.03),('leopard','80f76992','0e0bd1ec',1,1,1.03),('owl','749f8c07','d3dbb0a8',1,1,1)]):
        sheet=Image.new('RGBA',(W*4,H*7))
        for p,(tag,s) in enumerate([(one,s1),(two,s2)]):
            for i,(im,_) in enumerate(cells(find(tag))):
                fx,fy=FEET[name][p*12+i];sheet.paste(place(im,fx,fy,s),(W*(i%4),H*(p*3+i//4)))
        for i in range(4):
            fx,fy=FEET[name][24+i];sheet.paste(place(down[g*4+i][0],fx,fy,s3),(W*i,H*6))
        sheet.save(f'art/guard-{name}.webp',quality=86,method=6);print(name,sheet.size)
    # Ice: spikes stand on (144,250) of their cell, the rest is centred. The chain is one strip, cut between links.
    ice=Image.new('RGBA',(1152,864))
    for i,(im,(x0,y0,x1,y1)) in enumerate(cells(find('b9ee8e27'))):
        fx,fy=((x0+x1)/2,y1-16) if i<4 or i==6 else ((x0+x1)/2,(y0+y1)/2)
        ay=250 if i<4 or i==6 else 144
        ice.paste(im.transform((288,288),Image.AFFINE,(1,0,fx-144,0,1,fy-ay),Image.BICUBIC).convert('RGBA'),(288*(i%4),288*(i//4)))
        print('ice',i,x1-x0,y1-y0)
    ice.save('art/guard-ice.webp',quality=86,method=6)
    # Camp pieces keep their own size: trimmed and packed on shelves. The script prints their boxes.
    names=['cage','cageOpen','tent','tentSmall','brazier','banner','rack','crates','throne','fence','gate','bones']
    x=y=shelf=0;items=[]
    props=cells(find('faddfb49'))
    pack=Image.new('RGBA',(1024,760))
    for n,(im,(x0,y0,x1,y1)) in sorted(zip(names,props),key=lambda q:-(q[1][1][3]-q[1][1][1])):
        x0,y0,x1,y1=max(0,x0-3),max(0,y0-3),x1+4,y1+4;w,h=int(x1-x0),int(y1-y0)
        if x+w>1024:x=0;y+=shelf+2;shelf=0
        pack.paste(im.crop((x0,y0,x1,y1)).convert('RGBA'),(x,y));items.append(f"{n}:[{x},{y},{w},{h}]");x+=w+2;shelf=max(shelf,h)
    pack=pack.crop((0,0,1024,y+shelf));pack.save('art/snow-camp.webp',quality=86,method=6);print(pack.size,','.join(items))
