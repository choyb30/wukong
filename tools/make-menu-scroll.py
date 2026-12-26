# The pictures of the menus that open from the Home Screen (menus.css): art/menu-frame.webp (silk
# and two rods, stretched round any menu), menu-peaks.webp and menu-hills.webp (the paintings at
# the top and bottom of the paper) and menu-close.webp (red stamp with a cross).
# Same brushes as tools/make-home-hang.py and make-game-buttons.py. Run: python3 tools/make-menu-scroll.py
import os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__));src=open(HERE+'/make-home-hang.py').read()
OUT=HERE+'/../art/'
exec(src[src.index('W,Q='):src.index('inner=RIGHT')])
def paper(fade_from,box,h,fade,name):
  a=wash(box,h,fade,770);k=np.clip(fade(np.linspace(0,1,h)),0,1)
  Image.fromarray(np.dstack([np.clip(a,0,255),np.repeat(k[:,None]*255,770,1)]).astype('uint8'),'RGBA').save(OUT+name,quality=84)
paper(0,(60,90,1130,90+int(1070*PEAKS/770)),PEAKS,lambda t:1.1-1.5*np.clip((t-.42)/.5,0,1),'menu-peaks.webp')
paper(0,(0,640,1170,640+int(1170*HILLS/770)),HILLS,lambda t:np.clip((t-.12)/.6,0,1)**1.2,'menu-hills.webp')
# the frame: SLICE below must match border-image-slice in menus.css (top 56, sides 52, bottom 56)
EDGE=BAND=26;W=52*2+320;RIGHT=W-LEFT
h=BAND+64+BAND+2;f=sheet(h);a=np.asarray(f).copy();a[BAND:h-BAND,LEFT+EDGE:RIGHT-EDGE]=0;f=Image.fromarray(a);d=ImageDraw.Draw(f)
for x in (LEFT,RIGHT-1):d.line((x,0,x,h),fill=INK,width=4)
d.rectangle((LEFT+EDGE-1,BAND-1,RIGHT-EDGE,h-BAND),outline=INK,width=3)
o=Image.new('RGBA',(W,h+2*(ROD-6)));o.alpha_composite(f,(0,ROD-6));rod(o,0);rod(o,o.height-ROD);o.save(OUT+'menu-frame.webp',quality=92);print('frame',o.size)
g=open(HERE+'/make-game-buttons.py').read();RED,CREAM,SIZE=(179,38,30),(243,226,190),126
exec(g[g.index('def noise('):g.index('def icon(')]);exec(g[g.index('def stamp('):g.index('tag(300')])
def icon(kind,S):
  m=Image.new('L',(S,S),0);d=ImageDraw.Draw(m);a,b,w=int(S*.24),int(S*.76),int(S*.12)
  for p in ((a,a,b,b),(a,b,b,a)):
    d.line(p,fill=255,width=w)
    for x,y in (p[:2],p[2:]):d.ellipse((x-w//2,y-w//2,x+w//2,y+w//2),fill=255)
  return m
# Hayden's painting now, see cut-red-square.py: stamp('close',9).save(OUT+'menu-close.webp',quality=90)
