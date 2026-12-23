# Cuts Hayden's two green-screen Flow sheets of Havoc into art/mob-havoc-fall.webp.
# Rows: throw, empty hands and catch, hurt, dying. Same scale as the two older Havoc sheets.
# Run from the game folder: python3 tools/cut-havoc-fall.py throw.jpg hurt.jpg   (needs scipy)
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
W,H,AX,AY=400,372,176,340      # cell size and where the feet stand inside it
SCALE=291/278                  # old standing height / new standing height
# (middle of the feet, ground line) of each figure in the 1344 x 756 pictures
FEET={
 'throw':[(164,343),(492,343),(826,343),(1160,343),(157,721),(494,721),(849,721),(1165,721)],
 'hurt':[(187,346),(530,346),(845,342),(1183,342),(180,706),(510,712),(840,714),(1175,714)]}
sheet=Image.new('RGBA',(W*4,H*4))
for part,path in enumerate(sys.argv[1:3]):
    a=np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    bg=np.median(a[:12].reshape(-1,3),axis=0)
    excess=a[...,1]-np.maximum(a[...,0],a[...,2])
    alpha=np.clip(1-(excess-14)/(bg[1]-max(bg[0],bg[2])-50),0,1)
    alpha[alpha<.05]=0
    # Take the green out of half-covered edge pixels, then cap any green left over.
    k=np.maximum(alpha,.08)[...,None]
    rgb=np.clip((a-(1-k)*bg)/k,0,255)
    rgb[...,1]=np.minimum(rgb[...,1],np.maximum(rgb[...,0],rgb[...,2])*1.02+2)
    solid=nd.binary_dilation(alpha>.12,iterations=5)
    label,_=nd.label(solid)
    for i,(fx,fy) in enumerate(FEET['throw' if part==0 else 'hurt']):
        # Keep only this figure (and its loose smoke), never a piece of its neighbour.
        x0,x1=336*(i%4),336*(i%4)+336;y0,y1=378*(i//4),378*(i//4)+378
        near=np.zeros_like(solid);near[y0+20:y1-20,x0+40:x1-40]=True
        keep=np.isin(label,np.setdiff1d(np.unique(label[near]),[0]))
        cut=np.dstack([rgb,alpha*keep*255]).astype(np.uint8)
        im=Image.fromarray(cut,'RGBA')
        # Premultiplied resize keeps the edges clean.
        im=im.convert('RGBa').transform((W,H),Image.AFFINE,(1/SCALE,0,fx-AX/SCALE,0,1/SCALE,fy-AY/SCALE),Image.BICUBIC).convert('RGBA')
        r=part*2+i//4
        sheet.paste(im,(W*(i%4),H*r))
sheet.save('art/mob-havoc-fall.webp',quality=88,method=6)
print(sheet.size)
