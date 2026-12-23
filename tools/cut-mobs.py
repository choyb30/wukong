# Cuts green-screen 4x4 Flow sheets into the painted mob sheets that have running frames, and little Wukong's run.
# Run from the game folder: python3 tools/cut-mobs.py <folder with the Flow pictures> [name ...]   (needs scipy)
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
CELL={'form-awakening-run':(256,240,140,226)}
CELL_MOB=(300,256,146,236)     # cell size and where the feet stand inside it
# name: rows of (picture, painted row, painted columns). mob-anim.js and wukong-forms.js say what each row is.
SHEETS={
 'mob-imp':[('imp-a',0,'0123'),[('imp-a',1,0),('imp-a',1,1),('imp-b',1,0),('imp-b',1,3)],
            ('imp-b',2,'0123'),('imp-a',2,'0123'),('imp-b',3,'0123'),('run-peach',0,'0123')],
 'mob-foothill-run':[('run-foothills',0,'0123'),('run-foothills',1,'0123'),('run-foothills-b',2,'0123'),('run-foothills',3,'0123')],
 # Wukong: side, toward us, away, down-right, up-right
 'form-awakening-run':[('run-wukong-2',0,'0123'),('run-wukong-2',1,'0123'),('run-wukong-2',2,'0123'),('run-wukong-2',3,'0123'),('run-wukong-1',2,'0123')],
 'mob-peach-run':[('run-peach',1,'0123'),('run-peach',2,'0123'),('run-peach',3,'0121')]} # the otter's pole flips over in 3
# The imps' dark fur turned to a black blob at game size: LIFT below 1 brightens it, COLOUR above 1 strengthens reds and eyes.
LIFT={'imp-a':.8,'imp-b':.8}
COLOUR={'imp-a':1.4,'imp-b':1.4}
# The runners came out yellower than the standing raiders: how much red, green and blue to keep.
TINT={'run-foothills':(.91,.83,.79),'run-foothills-b':(.91,.83,.79)}
LYING={('imp-a',3,3),('imp-b',3,3)}   # painted lower than the rest of the row, so they get their own ground line
folder=sys.argv[1]
done={}
def key(name):
    if name in done:return done[name]
    a=np.asarray(Image.open(f'{folder}/{name}.jpg').convert('RGB')).astype(np.float32)
    bg=np.median(a[:6].reshape(-1,3),axis=0)
    excess=a[...,1]-np.maximum(a[...,0],a[...,2])
    alpha=np.clip(1-(excess-14)/(bg[1]-max(bg[0],bg[2])-50),0,1)
    alpha[alpha<.05]=0
    # Take the green out of half-covered edge pixels, then cap any green left over.
    k=np.maximum(alpha,.08)[...,None]
    rgb=np.clip((a-(1-k)*bg)/k,0,255)
    rgb[...,1]=np.minimum(rgb[...,1],np.maximum(rgb[...,0],rgb[...,2])*1.02+2)
    if name in LIFT:
        rgb=255*(rgb/255)**LIFT[name]
        grey=rgb.mean(2,keepdims=True)
        rgb=np.clip(grey+(rgb-grey)*COLOUR[name],0,255)
    if name in TINT:rgb=rgb*np.float32(TINT[name])
    label,n=nd.label(nd.binary_dilation(alpha>.12,iterations=3))
    # Each painted figure (and its slash) belongs to the grid square its middle sits in.
    step=a.shape[0]/4
    mid=nd.center_of_mass(alpha,label,range(1,n+1))
    size=nd.sum(alpha,label,range(1,n+1))
    home=[(-1,-1)]+[(int(y//step),int(x//step)) if s>25 else (-1,-1) for (y,x),s in zip(mid,size)]
    done[name]=rgb,alpha,label,home
    return done[name]
def figure(name,r,c):
    rgb,alpha,label,home=key(name)
    return rgb,alpha*np.isin(label,[i for i,h in enumerate(home) if h==(r,c)])
def bottom(al):return np.nonzero((al>.5).sum(1)>2)[0].max()
def middle(al):
    # Rubbing out thin parts first keeps spears, blades and tails from pulling him sideways.
    body=nd.binary_opening(al>.9,np.ones((15,15)))
    return int(round(np.nonzero(body)[1].mean()))
for name in sys.argv[2:] or SHEETS:
    rows=[[(r[0],r[1],int(c)) for c in r[2]] if isinstance(r,tuple) else r for r in SHEETS[name]]
    W,H,AX,AY=CELL.get(name,CELL_MOB)
    out=Image.new('RGBA',(W*4,H*len(rows)))
    for r,row in enumerate(rows):
        for c,(s,sr,sc) in enumerate(row):
            rgb,al=figure(s,sr,sc)
            # One ground line for the whole painted row, so airborne frames stay in the air.
            cols=[sc] if (s,sr,sc) in LYING else [k for k in range(4) if (s,sr,k) not in LYING]
            ground=max(bottom(figure(s,sr,k)[1]) for k in cols)
            x0,y0=middle(al)-AX,ground-AY
            ys,xs=np.nonzero(al>.5)
            if xs.min()<x0 or xs.max()>=x0+W or ys.min()<y0:print('CUT OFF',name,r,c,xs.min()-x0,xs.max()-x0,ys.min()-y0)
            cut=Image.fromarray(np.dstack([rgb,al*255]).astype(np.uint8),'RGBA').crop((x0,y0,x0+W,y0+H))
            out.paste(cut,(W*c,H*r))
            print(name,r,c,'height',ground-ys.min())
    out.save(f'art/{name}.webp',quality=88,method=6)
