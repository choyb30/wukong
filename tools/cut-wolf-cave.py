# Cuts the magenta Flow sheets (4 x 3 figures) into the ice cave art:
# art/wolf-king.webp (4 x 12), art/wolf-free.webp (4 x 3, no collar), art/wolf-pack.webp (4 x 3),
# art/wolf-props.webp (4 x 3: ice pillar, spikes, pups), art/wolf-mouth.webp and art/wolf-den.webp (the cave floor).
# Rows of the king: 0 walk, 1 run, 2 leap, 3 bite, 4 breath and tail, 5 antler slam, 6 howl, 7 hurt, 8 bow,
# 9 towards you, 10 away, 11 crouch, leap at you, sit, leap away.
# Run from the game folder: python3 -I tools/cut-wolf-cave.py FOLDER_WITH_JPGS   (needs scipy)
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC=sys.argv[1]
W,H,AX,AY=310,304,155,276      # cell size and where the feet stand inside it
X0,Y0,X1,Y1=7,7,1095,819       # the picture inside the capture
def srgb(rgb):
    """The captures are in the Mac's P3 colours."""
    a=np.clip(rgb/255,0,1);lin=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
    m=np.array([[1.2249,-.2247,0],[-.0420,1.0419,0],[-.0197,-.0786,1.0979]])
    o=np.clip(lin@m.T,0,1);return np.where(o<=.0031308,o*12.92,1.055*o**(1/2.4)-.055)*255
def key(path,box=(X0,Y0,X1,Y1)):
    a=np.asarray(Image.open(path).convert('RGB').crop(box)).astype(np.float32)
    bg=np.median(a[8:24,8:-8].reshape(-1,3),axis=0)
    pink=np.minimum(a[...,0],a[...,2])-a[...,1];full=min(bg[0],bg[2])-bg[1]
    alpha=np.clip(1-(pink-14)/(full*.86-14),0,1);alpha[alpha<.08]=0
    k=np.maximum(alpha,.1)[...,None]
    rgb=np.clip((a-(1-k)*bg)/k,0,255)
    lim=rgb[...,1]+10                       # no pink left on the fur's edge
    rgb[...,0]=np.where(rgb[...,2]>lim,np.minimum(rgb[...,0],np.maximum(lim,0)),rgb[...,0])
    edge=(alpha<.98)
    rgb[...,2]=np.where(edge,np.minimum(rgb[...,2],rgb[...,1]+34),rgb[...,2])
    return srgb(rgb),alpha
def figures(path,least=60,rows=(271,541)):
    rgb,alpha=key(path);h,w=alpha.shape
    alpha[h-29:,w-92:]=0          # Flow's badge in the corner
    label,n=nd.label(nd.binary_dilation(alpha>.15,iterations=1))
    size=np.bincount(label.ravel(),minlength=n+1)
    yy,xx=np.mgrid[0:h,0:w];cx=nd.sum(xx,label,range(n+1))/np.maximum(size,1);cy=nd.sum(yy,label,range(n+1))/np.maximum(size,1)
    owner=((cy>rows[0]).astype(int)+(cy>rows[1]))*4+np.minimum((cx*4/w).astype(int),3)
    main={};out=[]
    for i in range(12):
        m=[l for l in range(1,n+1) if owner[l]==i and size[l]>least]
        keep=np.isin(label,m);al=alpha*keep;ys,xs=np.where(al>.5)
        cut=np.dstack([rgb,al*255]).astype(np.uint8)
        out.append((Image.fromarray(cut,'RGBA').convert('RGBa'),(xs.min(),ys.min(),xs.max(),ys.max()),al))
    return out
def place(im,fx,fy,w=W,h=H,ax=AX,ay=AY,s=1):
    return im.transform((w,h),Image.AFFINE,(1/s,0,fx-ax/s,0,1/s,fy-ay/s),Image.BICUBIC).convert('RGBA')
def sheet(names,out,own=()):
    s=Image.new('RGBA',(W*4,H*3*len(names)))
    for q,name in enumerate(names):
        f=figures(f'{SRC}/{name}.jpg')
        for row in range(3):
            four=f[row*4:row*4+4];ground=max(b[3] for _,b,_ in four)
            for i,(im,b,al) in enumerate(four):
                fy=b[3] if (name,row) in own else ground
                s.paste(place(im,(b[0]+b[2])/2,fy),(W*i,H*(q*3+row)))
                if b[2]-b[0]>W-6 or b[3]-b[1]>AY-2:print('too big',name,row,i,b)
    s.save(f'art/{out}.webp',quality=86,method=6);print(out,s.size)
if __name__=='__main__':
    sheet(['run','attack','howl','front'],'wolf-king',{('howl',2),('front',0),('front',1)})
    sheet(['free'],'wolf-free',{('free',2)});sheet(['pack'],'wolf-pack')
    p=Image.new('RGBA',(272*4,330*3))
    for i,(im,b,_) in enumerate(figures(f'{SRC}/props.jpg',20,(345,590))):
        p.paste(place(im,(b[0]+b[2])/2,b[3],272,330,136,316),(272*(i%4),330*(i//4)));print('prop',i,b[2]-b[0],b[3]-b[1])
    p.save('art/wolf-props.webp',quality=86,method=6)
    rgb,al=key(f'{SRC}/mouth.jpg')
    lab,n=nd.label(al>.3);big=np.argmax(np.bincount(lab.ravel())[1:])+1;al=al*nd.binary_dilation(lab==big,iterations=2)
    ys,xs=np.where(al>.4);m=Image.fromarray(np.dstack([rgb,al*255]).astype(np.uint8),'RGBA').crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
    m.save('art/wolf-mouth.webp',quality=86,method=6);print('mouth',m.size)
    d=np.asarray(Image.open(f'{SRC}/cave.jpg').convert('RGB').crop((54,39,868,1131))).astype(np.float32)
    Image.fromarray(srgb(d).astype(np.uint8)).save('art/wolf-den.webp',quality=86,method=6)
    # His portrait for the story scenes, from the first painting of him.
    rgb,al=key(f'{SRC}/king-portrait.png',(0,0,1034,770));al[:,625:]=0
    Image.fromarray(np.dstack([rgb,al*255]).astype(np.uint8),'RGBA').crop((240,25,625,440)).save('art/wolf-face.webp',quality=88,method=6)
