# Makes art/ability-ink.webp: the 15 ability symbols in one row, brush drawings from Google Flow.
# Only the shape is used (as a CSS mask, `.ink` in game-buttons.css), so the page picks the ink colour.
# Order: stone, brew, cloud, clones, bind, sight, tiger, staff, hawk, serpent, carp, slam, pillar, decoy, plus.
# Run: python3 tools/cut-ability-ink.py
import os
import numpy as np
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));SIZE=112;FILL=.96
src=np.asarray(Image.open(HERE+'/art-src/ability-ink.webp').convert('L')).astype(np.float32)
ink=np.clip((235-src)/190,0,1);H,W=ink.shape;ink[:6]=ink[-6:]=0;ink[:,:6]=ink[:,-6:]=0
XS=[0,220,428,637,862,W];YS=[0,250,520,H]   # empty lanes between the drawings
def trim(a):
  # drop what a neighbour left at the edge of the cell: small specks that touch the border
  H,W=a.shape;seen=a<=.08
  for y0,x0 in [(y,x) for y in range(H) for x in (0,W-1)]+[(y,x) for x in range(W) for y in (0,H-1)]:
    if seen[y0,x0]:continue
    todo=[(y0,x0)];spot=[];seen[y0,x0]=True
    while todo:
      y,x=todo.pop();spot.append((y,x))
      for v in range(max(0,y-2),min(H,y+3)):
        for u in range(max(0,x-2),min(W,x+3)):
          if not seen[v,u]:seen[v,u]=True;todo.append((v,u))
    if len(spot)<1200:
      for y,x in spot:a[y,x]=0
  y,x=np.where(a>.25);return a[max(0,y.min()-2):y.max()+3,max(0,x.min()-2):x.max()+3]
def cell(a):
  h,w=a.shape;k=SIZE*FILL/max(h,w);m=Image.fromarray((a*255).astype(np.uint8)).resize((max(1,round(w*k)),max(1,round(h*k))),Image.LANCZOS)
  o=Image.new('L',(SIZE,SIZE));o.paste(m,((SIZE-m.width)//2,(SIZE-m.height)//2));return o
parts=[trim(ink[YS[i//5]:YS[i//5+1],XS[i%5]:XS[i%5+1]]) for i in range(15)]
# The slam comes from its own sheet: the first fist looked like a campfire when small
parts[11]=trim(np.clip((235-np.asarray(Image.open(HERE+'/art-src/ability-ink-fist.webp').convert('L')).astype(np.float32))/190,0,1))
# Clones: the monkey twice, the second behind and turned the other way, with a thin gap around the front one
m=parts[13];h,w=m.shape;off=int(w*.62);two=np.zeros((h+30,w+off),np.float32)
two[:h,off:]=m[:,::-1]
gap=np.asarray(Image.fromarray((m*255).astype(np.uint8)).resize((w,h)),np.float32)/255
pad=np.zeros_like(two);pad[30:30+h,:w]=gap
wide=pad.copy()
for dy in range(-9,10,3):
  for dx in range(-9,10,3):
    if dx*dx+dy*dy<=90:wide=np.maximum(wide,np.roll(pad,(dy,dx),(0,1)))
parts[3]=np.maximum(two*(1-wide),pad)
row=Image.new('L',(SIZE*15,SIZE))
for i,p in enumerate(parts):row.paste(cell(p),(i*SIZE,0))
o=Image.new('RGBA',row.size,(0,0,0,0));o.putalpha(row);o.save(HERE+'/../art/ability-ink.webp',lossless=True)
