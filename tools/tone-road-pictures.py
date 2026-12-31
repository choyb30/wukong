# Tones the four encounter pictures of the Spirit Road down to the cold dusk of the road: warm paper to grey mist, red glow almost gone.
import numpy as np
from PIL import Image
import os
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','art','spirit-road')
WARM,DARK=.34,.93      # how much colour stays, how bright the light parts stay
for n in '1234':
    p=np.asarray(Image.open(f'{A}/{n}.webp').convert('RGB')).astype(float)/255
    y=(p@[.299,.587,.114])[...,None]
    q=y+(p-y)*WARM
    ink,mist=np.array([.07,.095,.135]),np.array([.80,.835,.85])
    tint=ink+(mist-ink)*y**1.05
    q=(tint*.72+q*.28)*(DARK+(1-DARK)*(1-y))
    # a little of the red stays where it burns strongest (eyes, coals, seals)
    red=np.clip((p[...,:1]-p[...,1:2]-.30)*2.2,0,.6)
    q=q*(1-red)+p*red
    Image.fromarray((np.clip(q,0,1)*255).astype('uint8')).save(f'{A}/dusk-{n}.webp',quality=86,method=6)
