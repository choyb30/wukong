# Hayden's three painted Flow floors (1024 x 1024) -> art/snow-floor.webp, three 720 cells side by side:
# two yard floors with soft edges, then Havoc's circle, cut round. Run: python3 -I tools/cut-snow-floor.py FOLDER_WITH_JPGS
import sys,glob
import numpy as np
from PIL import Image
C=720;TONE=np.array([226,234,241],np.float32)   # the snow around the camp
def cell(tag,round_):
    im=Image.open(glob.glob(f'{sys.argv[1]}/*{tag}.jpg')[0]).convert('RGB').resize((C,C),Image.LANCZOS)
    a=np.asarray(im).astype(np.float32)
    a=a+(TONE-a)*.2                               # a little paler, so fighters and falling shadows stand out
    y,x=np.mgrid[0:C,0:C]/(C-1)*2-1
    edge=1-np.hypot(x,y) if round_ else 1-np.maximum(abs(x),abs(y))
    alpha=np.clip(edge/.07,0,1);alpha=alpha*alpha*(3-2*alpha)
    return np.dstack([a,alpha*255]).clip(0,255).astype(np.uint8)
sheet=Image.fromarray(np.hstack([cell('758af6e2',0),cell('45b965d3',0),cell('58d8384e',1)]),'RGBA')
sheet.save('art/snow-floor.webp',quality=82,method=6);print(sheet.size)
