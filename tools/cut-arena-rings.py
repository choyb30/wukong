# Cuts Hayden's two fight-ring paintings (mist and Qi) for every combat arena.
# Usage: python3 -I tools/cut-arena-rings.py MIST.png QI.png GAME_DIR
# The sizes in ArenaMist (MIST_FIT, QI_FIT in app.js) depend on this crop: 765 px from the middle to the edge.
import sys
from PIL import Image
mist,qi,G=sys.argv[1:4]
for src,out,cx,cy in ((mist,'arena-mist-ring',1360,770),(qi,'arena-qi-ring',1366,768)):
    im=Image.open(src).convert('RGBA').crop((cx-765,cy-765,cx+765,cy+765))
    im.putalpha(im.getchannel('A').point(lambda v:0 if v<8 else round((v-8)*255/247)))   # drop the faint leftover paper
    im.convert('RGBa').resize((1024,1024),Image.LANCZOS).convert('RGBA').save(f'{G}/art/{out}.webp',quality=86,method=6)
