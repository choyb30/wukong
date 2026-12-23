# Hayden's Flow gate (shut, open) and throne -> art/snow-gate.webp: two 317 x 603 gate cells, then the throne, 2.2 pixels to a game unit.
# The gate is leaned over to follow a wall that runs north to south. Run: python3 -I tools/cut-snow-gate.py FOLDER_WITH_JPGS
import sys
import numpy as np
from PIL import Image
from importlib.machinery import SourceFileLoader
cut=SourceFileLoader('cut',__file__.replace('cut-snow-gate.py','cut-snow-guards.py')).load_module()
P=2.2;U,V,W,H=-72,-218,144,274                 # what a gate cell covers, in game units from the middle of its foot
def picture(tag):
    rgb,a=cut.key(cut.find(tag));return rgb,a
rgb,a=picture('04347a89');yy,xx=np.mgrid[0:1024,0:1024]
# The short bits of fence painted beside the posts are not wanted: the camp has its own walls.
a=a*~((xx<111)&(yy>530))*~((xx>413)&(xx<520)&(yy>300))*~((xx>520)&(xx<621)&(yy>530))*~((xx>943)&(yy>300))*~((xx>921)&(yy>340)&(yy<424))
shut=a*(xx<510);opened=a*(xx>=510)
KX,KY,LEAN=.31,.27,.12
def gate(alpha,mx):
    im=Image.fromarray(np.dstack([rgb,alpha*255]).astype(np.uint8),'RGBA').convert('RGBa')
    # game (u,v) -> picture: x = mx+u/KX, y = 807+(v+LEAN*u/KX)/KY
    return im.transform((round(W*P),round(H*P)),Image.AFFINE,(1/KX/P,0,mx+U/KX,LEAN/KX/KY/P,1/KY/P,807+(V+LEAN*U/KX)/KY),Image.BICUBIC).convert('RGBA')
sheet=Image.new('RGBA',(1052,603))
sheet.paste(gate(shut,262),(0,0));sheet.paste(gate(opened,773),(317,0))
rgb,a=picture('5476c9a7')
im=Image.fromarray(np.dstack([rgb,a*255]).astype(np.uint8),'RGBA').crop((79,86,945,940)).convert('RGBa').resize((418,412),Image.LANCZOS).convert('RGBA')
sheet.paste(im,(634,0));sheet.save('art/snow-gate.webp',quality=88,method=6);print(sheet.size)
