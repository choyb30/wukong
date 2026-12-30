# Builds the two pictures of the cliff path (Spirit Road): art/spirit-road/cliff.webp, the whole scene, and
# art/spirit-road/5.webp, the small picture on its encounter card.
# Source: tools/art-src/cliff-path-drawing.jpg, Hayden's own drawing (2026-12-30). It is only cropped, never repainted.
# If LEFT or WIDE changes, change ART and PATH in cliffGame (spirit-trials.js) too.
import os,numpy as np
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
LEFT,WIDE=554,1020                  # the upright strip a phone shows, with the path in the middle
CARD=(622,330,1462)                 # left, top and right of the card's picture
im=Image.open('tools/art-src/cliff-path-drawing.jpg').convert('RGB')
im.crop((LEFT,0,LEFT+WIDE,im.height)).save('art/spirit-road/cliff.webp',quality=86,method=6)
W,H=582,666
x,y,x2=CARD
c=np.array(im.crop((x,y,x2,y+round((x2-x)*H/W))).resize((W,H),Image.LANCZOS),np.float32);yy,xx=np.mgrid[:H,:W]
d=np.minimum.reduce([xx/60,(W-1-xx)/60,yy/90,(H-1-yy)/110]).clip(0,1)[...,None];d=d*d*(3-2*d)   # fades into the paper like the other four
paper=np.array(Image.open('art/spirit-road/4.webp').convert('RGB').getpixel((12,12)),np.float32)
Image.fromarray((c*d+paper*(1-d)).astype(np.uint8)).save('art/spirit-road/5.webp',quality=86,method=6)
