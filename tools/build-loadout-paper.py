# Fits Hayden's willow and mountain painting to the loadout sheet: art/loadout-ui/paper.webp (upright)
# and paper-wide.webp (sideways). The sheet is shorter than the painting, so the plain middle is
# faded away and the willows and mountains stay whole. Run: python3 tools/build-loadout-paper.py
import os
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
im=Image.open(R+'/tools/art-src/loadout-paper.webp').convert('RGB');W,H=im.size
def join(im,h,a,b):   # top of the painting down to row b, crossfading from row a into its bottom
    d=im.height-h;o=im.crop((0,d,im.width,im.height));m=Image.new('L',(1,h),0)
    for y in range(h):m.putpixel((0,y),255 if y<a else 0 if y>=b else round(255*(b-y)/(b-a)))
    o.paste(im.crop((0,0,im.width,h)),(0,0),m.resize((im.width,h)));return o
k=W/1449
tall=join(im,round(2010*k),round(930*k),round(1150*k)).resize((1290,1790),Image.LANCZOS)
tall.save(R+'/art/loadout-ui/paper.webp',quality=84,method=6)
# sideways: the painting's left and right thirds at the edges, plain paper between them
s=1000/W;t=tall.resize((760,1055),Image.LANCZOS);t=join(t,560,250,330)
wide=t.resize((1290,560),Image.LANCZOS)
mask=Image.linear_gradient('L').rotate(90)   # dark to light, left to right
for x,f in ((0,mask.transpose(Image.FLIP_LEFT_RIGHT)),(910,mask)):
    p=t.crop((0,0,380,560)) if x==0 else t.crop((380,0,760,560))
    f=f.resize((380,560)).point(lambda v:min(255,v*2));f0=f
    wide.paste(p,(x,0),f0)
wide.save(R+'/art/loadout-ui/paper-wide.webp',quality=84,method=6)
