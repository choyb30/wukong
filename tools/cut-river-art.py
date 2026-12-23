# Cuts the riverbank strip, the bridges and steps, and the two village folk for Map 1.
# Usage: python3 -I tools/cut-river-art.py SRC_DIR GAME_DIR
# SRC_DIR holds bank.jpg, bridges.jpg, elder.jpg, fisher.jpg dock.jpg, rocks.jpg, cliffs.jpg, pines.jpg,
# snowpines.jpg, willows.jpg, undergrowth.jpg, ledge.jpg, lookout.jpg and valley.jpg (Flow art on flat magenta).
# Add a third word (bank, bridges, folk, dock, rocks, woods or ledge) to cut only that one.
import sys,json
from PIL import Image
from scipy import ndimage
import numpy as np
S,G=sys.argv[1:3]
only=sys.argv[3] if len(sys.argv)>3 else None
def key(name):
  # Pink background to transparency, with the pink taken back out of the soft edges.
  p=np.asarray(Image.open(S+'/'+name+'.jpg').convert('RGB')).astype(np.float32);r,g,b=p[...,0],p[...,1],p[...,2]
  a=1-np.clip((np.minimum(r,b)-g-28)/190,0,1);a=np.where(a<.12,0,a);k=np.maximum(a,.12)[...,None]
  c=((p-(1-k)*np.array([255,0,255]))/k).clip(0,255)
  spill=np.maximum(np.minimum(c[...,0],c[...,2])-c[...,1],0)
  for i in (0,2):c[...,i]-=spill
  return np.dstack([c,a*255])
def shrink(z,w,h):
  z=z.copy();z[...,:3]*=z[...,3:]/255
  z=np.asarray(Image.fromarray(z.clip(0,255).astype('uint8'),'RGBA').resize((w,h),Image.LANCZOS)).astype(np.float32)
  z[...,:3]=(z[...,:3]*255/np.maximum(z[...,3:],1)).clip(0,255)
  return Image.fromarray(z.astype('uint8'),'RGBA')
# Bank: the last part fades into the start, which hides the line where it repeats.
if only in (None,'bank'):
  z=key('bank');rows=np.where(z[...,3].mean(1)>12)[0];z=z[rows[0]:rows[-1]-3];F=160;n=z.shape[1]-F
  t=np.linspace(0,1,F)[None,:,None];t=t*t*(3-2*t);z=np.concatenate([z[:,:F]*t+z[:,n:]*(1-t),z[:,F:n]],1)
  f=shrink(z,round(z.shape[1]*192/z.shape[0]),192);f.save(G+'/art/river-bank.webp',quality=88,method=6)
# Bridges and steps: three upright pieces, each stretched to the same 240 x 480 box.
if only in (None,'bridges'):
  z=key('bridges');W=z.shape[1];out=Image.new('RGBA',(3*248,488))
  cols=z[...,3].max(0)>90;lab,n=ndimage.label(ndimage.binary_closing(np.pad(cols,40),iterations=20)[40:-40]);assert n==3,n
  for i,s in enumerate(ndimage.find_objects(lab)):
    q=z[:,s[0]];y=np.where((q[...,3]>90).sum(1)>3)[0];out.paste(shrink(q[y[0]:y[-1]+1],240,480),(248*i+4,4))
  out.save(G+'/art/river-bridges.webp',quality=88,method=6)
# Folk: four poses each (still, blink, talk, pleased), feet on one line and one spot.
if only in (None,'folk'):
  out=Image.new('RGBA',(4*260,2*320));info=[]
  for j,name in enumerate(['elder','fisher']):
    z=key(name);lab,n=ndimage.label(z[...,3]>60);size=ndimage.sum(z[...,3]>60,lab,range(1,n+1))
    big=sorted(np.argsort(size)[-4:]+1,key=lambda k:ndimage.center_of_mass(lab==k)[1]);boxes=ndimage.find_objects(lab)
    mid=[(boxes[k-1][1].start+boxes[k-1][1].stop)/2 for k in big];owner=np.zeros(n+1,int)
    for k in range(1,n+1):
      c=(boxes[k-1][1].start+boxes[k-1][1].stop)/2;owner[k]=int(np.argmin([abs(c-m) for m in mid]))+1 if size[k-1]>25 else 0
    own=owner[ndimage.grey_dilation(lab,9)];H=max(boxes[k-1][0].stop-boxes[k-1][0].start for k in big);k0=300/H
    for i,k in enumerate(big):
      q=z.copy();q[...,3]*=own==i+1;y=np.where((q[...,3]>60).sum(1)>2)[0];foot=y[-1]
      # Stand on the middle of the body, not the staff: the body is wide just above the feet.
      band=(lab==k)[int(foot-.30*H):int(foot-.2*H)].sum(0);x=np.arange(len(band));dense=band>.45*band.max();cx=int(x[dense].mean())
      hw=int(130/k0);top=int(foot-316/k0);box=np.zeros((int(320/k0),2*hw,4),np.float32)
      ys=max(0,top);src=q[ys:foot+4,max(0,cx-hw):cx+hw];box[ys-top:ys-top+src.shape[0],max(0,hw-cx):max(0,hw-cx)+src.shape[1]]=src
      out.paste(shrink(box,260,320),(260*i,320*j))
  out.save(G+'/art/village-folk.webp',quality=90,method=6)
# Dock and boat, side by side, 300 px tall.
if only in (None,'dock'):
  z=key('dock');W=z.shape[1]//2;parts=[]
  for q in (z[:,:W],z[:,W:]):
    m=q[...,3]>90;y=np.where(m.sum(1)>3)[0];x=np.where(m.sum(0)>3)[0];q=q[y[0]:y[-1]+1,x[0]:x[-1]+1];parts.append(shrink(q,round(q.shape[1]*300/q.shape[0]),300))
  out=Image.new('RGBA',(sum(p.width for p in parts)+12,308));x=4
  for p in parts:out.paste(p,(x,4));print('dock.webp piece',x,4,*p.size);x+=p.width+4
  out.save(G+'/art/river-dock.webp',quality=90,method=6)
# A sheet of separate pieces: each is cut out, scaled so the tallest is H px, and packed into one picture.
def sheet(out_name,prefix,jobs,W=1800):
  cells=[]
  for name,ids,H,dirt,leaves in jobs:
    z=key(name)
    # The soft dirt round the feet picks up pink from the background: turn it back to tan.
    if dirt:
      pink=(z[...,0]-z[...,1]>7)&(z[...,2]>z[...,1]*.93);z[...,1][pink]=(z[...,0]*.35+z[...,1]*.65)[pink];z[...,2][pink]=(z[...,1]*.8)[pink]
    if leaves:
      # Leaf tips pick up the same pink: turn it to olive.
      r,g,b=z[...,0],z[...,1],z[...,2];pink=(r>g*1.03)&((b>g*.9)|(z[...,3]<225));m=(r*.25+g*.75)[pink];r[pink]=m;g[pink]=m;b[pink]=m*.62
    solid=z[...,3]>90;lab,n=ndimage.label(ndimage.binary_dilation(solid,iterations=9))
    size=ndimage.sum(solid,lab,range(1,n+1));big=np.argsort(size)[-len(ids):]+1;boxes=ndimage.find_objects(lab)
    mid=lambda k:((boxes[k-1][0].start+boxes[k-1][0].stop)/2,(boxes[k-1][1].start+boxes[k-1][1].stop)/2)
    row=lambda k:int(len(ids)>3 and mid(k)[0]>z.shape[0]/2)
    tall=max(boxes[k-1][0].stop-boxes[k-1][0].start for k in big)
    for id,k in zip(ids,sorted(big,key=lambda k:(row(k),mid(k)[1]))):
      q=z.copy();q[...,3]*=lab==k;m=q[...,3]>60;y=np.where(m.sum(1)>2)[0];x=np.where(m.sum(0)>2)[0]
      q=q[y[0]:y[-1]+1,x[0]:x[-1]+1];f=H/tall;cells.append((id,shrink(q,round(q.shape[1]*f),round(q.shape[0]*f))))
  x=y=4;h=0;place=[];rects={}
  for id,p in cells:
    if x+p.width+4>W:x=4;y+=h+4;h=0
    place.append((p,x,y));rects[prefix+id]=[x,y,*p.size];x+=p.width+4;h=max(h,p.height)
  out=Image.new('RGBA',(W,y+h+4))
  for p,x,y in place:out.paste(p,(x,y))
  out.save(G+'/art/'+out_name,quality=90,method=6);print(out_name,json.dumps(rects,separators=(',',':')))
# Rocks: six boulders and three cliffs.
if only in (None,'rocks'):
  sheet('rocks.webp','rock_',[('rocks',['round','trio','spike','slab','lean','pile'],260,1,0),('cliffs',['crag','ledge','spire'],440,1,0)])
  # The same rocks in the snow: moss turns to snow, tops get a cap, stone goes colder.
  z=np.asarray(Image.open(G+'/art/rocks.webp').convert('RGBA')).astype(np.float32);c=z[...,:3];a=z[...,3];H,W=a.shape;lum=c.mean(2)
  yy,xx=np.mgrid[0:H,0:W].astype(np.float32);rough=np.sin(xx/9+np.sin(yy/13)*2)*.5+np.sin(xx/23+yy/17)*.5
  moss=np.clip((c[...,1]-(c[...,0]+c[...,2])/2-2)/9,0,1)
  gap=np.zeros((H,W),np.float32);run=np.zeros(W,np.float32)   # how far each pixel is below the top of its rock
  for y in range(H):run=np.where(a[y]>120,run+1,0);gap[y]=run
  cap=np.clip((26+rough*13-gap)/9,0,1)*(gap>0);s=np.maximum(moss*.96,cap)*np.clip((lum-26)/40,.25,1)
  cold=c*.5+lum[...,None]*.5*np.array([.96,1.01,1.08],np.float32)+6;snow=np.stack([226+lum*.1,235+lum*.08,243+lum*.05],2)
  z=np.concatenate([cold*(1-s[...,None])+snow*s[...,None],a[...,None]],2)
  Image.fromarray(z.clip(0,255).astype('uint8'),'RGBA').save(G+'/art/rocks-snow.webp',quality=90,method=6)
# Woods: pines, snowy pines, willows and undergrowth.
if only in (None,'woods'):
  sheet('woods.webp','',[('pines',['pine_twist','pine_tall','pine_wide'],400,0,1),('snowpines',['snow_pine_twist','snow_pine_tall','snow_pine_wide'],400,0,0),
    ('willows',['willow_old','willow_slim','willow_lean'],340,0,1),('undergrowth',['wood_log','wood_stump','wood_bush','wood_bloom','wood_grass','wood_gold','wood_fern','wood_sticks'],170,0,1)])
# Ledge: the cliff face between two levels of the mountain. Repeats like the bank.
if only in (None,'ledge'):
  for name,F in (('ledge',170),('ledge-snow',90)):
    z=key(name);rows=np.where(z[...,3].mean(1)>12)[0];z=z[rows[0]:rows[-1]-3];n=z.shape[1]-F
    t=np.linspace(0,1,F)[None,:,None];t=t*t*(3-2*t);z=np.concatenate([z[:,:F]*t+z[:,n:]*(1-t),z[:,F:n]],1)
    # The foot thins out unevenly into whatever ground is below.
    f=np.asarray(shrink(z,round(z.shape[1]*300/z.shape[0]),300)).astype(np.float32);H,W=f.shape[:2];yy,xx=np.mgrid[0:H,0:W].astype(np.float32);q=2*np.pi*xx/W
    f[...,3]*=np.clip((H-3-(9+6*np.sin(q*9)+5*np.sin(q*23+1)+3*np.sin(q*51+2))-yy)/13+.5,0,1)
    Image.fromarray(f.clip(0,255).astype('uint8'),'RGBA').save(G+'/art/'+name+'.webp',quality=88,method=6)
  z=key('lookout');m=z[...,3]>90;y=np.where(m.sum(1)>3)[0];x=np.where(m.sum(0)>3)[0];z=z[y[0]:y[-1]+1,x[0]:x[-1]+1]
  z=np.asarray(shrink(z,640,round(z.shape[0]*640/z.shape[1]))).astype(np.float32);H,W=z.shape[:2]
  # The painting's paving is skewed: its back edge slopes to the right. Fill the missing corner with paving
  # from the middle, then give the back one even curve, the same on both sides. Rail and lanterns stay.
  RAILX=[44,60,100,170,270,372,470,545,594];RAILY=[108,130,148,184,204,204,184,148,110]
  yy,xx=np.mgrid[0:H,0:W].astype(np.float32);floor=z.copy()
  for dx,dy,x0 in ((150,38,330),(265,58,452)):
    src=np.roll(z,(dy,dx),(0,1));t=(np.clip((xx-x0)/26,0,1)*np.clip((150-yy-(xx-x0)*.05)/22,0,1)*(src[...,3]>250))[...,None]
    floor=src*t+floor*(1-t)
  u=(xx-W/2)/(W/2-42);wave=5*np.sin(xx/17)+3*np.sin(xx/7.3+1)
  back=34+66*np.abs(u)**2.6+wave;soft=np.clip((yy-back)/15,0,1);floor[...,3]*=soft
  # Lanterns and the rail come from the untouched painting.
  front=np.interp(xx[0],RAILX,RAILY)[None,:]
  keep=np.clip((yy-front)/5,0,1);side=(xx<44)|(xx>W-46);keep=np.where(side,1,keep)[...,None]
  z=z*keep+floor*(1-keep);z[...,3]=np.where(side,z[...,3],np.where(yy<back,z[...,3]*soft,z[...,3]))
  Image.fromarray(z.clip(0,255).astype('uint8'),'RGBA').save(G+'/art/lookout.webp',quality=90,method=6)
  # The same lookout under snow: drifts at the back and along the edges, colder stone.
  a=z[...,3:].copy();c=z[...,:3];lum=c.mean(2,keepdims=True);c=c*.45+lum*.55*np.array([.97,1.01,1.07],np.float32)+10
  rough=sum(np.sin(xx/p+k+np.sin(yy/r)*1.3)*np.sin(yy/q+k*2+np.sin(xx/r)) for p,q,k,r in ((41,17,1,31),(17,9,3,23),(73,26,5,41)))/3
  inner=1-keep[...,0];drift=np.clip((back+44-yy)/26+rough*1.6,0,1)+np.clip((yy-front+34)/16+rough*1.3-.5,0,1)+np.clip(rough*3.2-.5,0,1)
  green=np.clip((z[...,1]-(z[...,0]+z[...,2])/2-3)/9,0,1);rail=np.clip(1-np.abs(yy-front-3+2*np.sin(xx/9))/4,0,1)*(~side)
  stone=np.clip((lum[...,0]-60)/50,.55,1)   # joints between the stones stay a little darker
  cap=np.maximum(np.maximum(drift.clip(0,1)*inner*stone,green*.85),rail)[...,None]*.95
  snow=np.array([236,243,248],np.float32)+rough[...,None]*7;c=c*(1-cap)+snow*cap
  Image.fromarray(np.concatenate([c,a],2).clip(0,255).astype('uint8'),'RGBA').save(G+'/art/lookout-snow.webp',quality=90,method=6)
  for name in ('valley','valley-snow'):Image.open(S+'/'+name+'.jpg').convert('RGB').save(G+'/art/'+name+'.webp',quality=82,method=6)
