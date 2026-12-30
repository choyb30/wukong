# Builds the two pictures of the cliff path (Spirit Road): art/spirit-road/cliff.webp, the whole scene, and
# art/spirit-road/5.webp, the small picture on its encounter card.
# Source: tools/art-src/cliff-path-source.png, painted with Google's Nano Banana 2 from our prompt (2026-12-30). It came
# with a Japanese gate, so the open gate of Mount Lingtai stands there instead.
import os,cv2,numpy as np
from PIL import Image,ImageEnhance
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
GATE=(1237,827,289,284)       # the open gate in art/lingtai-props.webp (BOX.open in lingtai.js)
MIDDLE,FOOT,WIDE=384,583,206  # where it stands in the painting, in pixels
im=np.array(Image.open('tools/art-src/cliff-path-source.png').convert('RGB'))
m=np.zeros(im.shape[:2],np.uint8);m[434:494,306:466]=255;m[480:582,332:354]=255;m[480:582,414:440]=255
im=cv2.inpaint(im,m,7,cv2.INPAINT_TELEA)
x,y,w,h=GATE
g=Image.open('art/lingtai-props.webp').convert('RGBA').crop((x,y,x+w,y+h)).resize((WIDE,round(WIDE*h/w)),Image.LANCZOS)
a=g.getchannel('A');g=ImageEnhance.Color(g.convert('RGB')).enhance(.62)
g=Image.blend(g,Image.new('RGB',g.size,'#cfc8b6'),.13)   # a little mist, so it sits as far away as the rocks
out=Image.fromarray(im);out.paste(g,(MIDDLE-WIDE//2,FOOT-g.height),a)
out.save('art/spirit-road/cliff.webp',quality=86,method=6)
W,H=582,666
card=out.crop((70,330,698,330+round(628*H/W))).resize((W,H),Image.LANCZOS)
c=np.array(card,np.float32);yy,xx=np.mgrid[:H,:W]
d=np.minimum.reduce([xx/60,(W-1-xx)/60,yy/90,(H-1-yy)/110]).clip(0,1)[...,None];d=d*d*(3-2*d)   # fades into the paper like the other four
paper=np.array(Image.open('art/spirit-road/4.webp').convert('RGB').getpixel((12,12)),np.float32)
Image.fromarray((c*d+paper*(1-d)).astype(np.uint8)).save('art/spirit-road/5.webp',quality=86,method=6)
