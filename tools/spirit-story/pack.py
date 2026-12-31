# Makes the pictures of the Spirit Road story from the painted sheets in this folder (Google Flow, cut out already):
# art/mob-ferryman.webp (the duel), art/spirit-story/ferryman.webp (three faces for the talk). Then run tools/pack-road-spirits.js.
from PIL import Image
import os
os.chdir(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
CELL=(440,370);FOOT=(218,358)          # copy into `look` of the ferryman in spirit-duel.js when changed
# box in the sheet, and where his feet stand: stand, breathe, wind up, strike / hurt, angry, angry strike, kneeling
POSES=[((70,20,280,384),(165,378)),((395,20,600,384),(490,378)),((615,70,935,384),(835,374)),((970,80,1340,384),(1150,373)),
       ((30,418,325,745),(200,738)),((330,430,732,745),(510,736)),((733,412,1062,745),(842,737)),((1072,505,1306,738),(1205,730))]
s=Image.open('tools/spirit-story/ferryman-poses.webp');o=Image.new('RGBA',(CELL[0]*4,CELL[1]*2))
for i,(b,f) in enumerate(POSES):o.alpha_composite(s.crop(b),(i%4*CELL[0]+FOOT[0]-(f[0]-b[0]),i//4*CELL[1]+FOOT[1]-(f[1]-b[1])))
o.save('art/mob-ferryman.webp',quality=84,method=6)
s=Image.open('tools/spirit-story/ferryman-faces.webp');o=Image.new('RGBA',(3*450,670))
for i,(b,x) in enumerate((((36,48,492,718),0),((500,48,934,718),1),((936,48,1368,718),2))):o.alpha_composite(s.crop(b),(x*450,0)) if b[2]-b[0]<=450 else o.alpha_composite(s.crop((b[0]+6,b[1],b[0]+456,b[3])),(x*450,0))
o.resize((900,447),Image.LANCZOS).save('art/spirit-story/ferryman.webp',quality=84,method=6)
# The smallest form's sad face from art/story-faces.webp without the tears: he asks, he doesn't cry. Needs opencv.
import cv2,numpy as np
a=np.array(Image.open('art/story-faces.webp').convert('RGBA').crop((0,2280,350,2700)));r,g,b=[a[...,i].astype(int) for i in range(3)]
m=((b>r-14)&(a[...,3]>200)&(r>95)).astype(np.uint8);m[:190]=0;m[245:]=0;m=cv2.dilate(m,np.ones((9,9)))
a[...,:3]=cv2.inpaint(a[...,:3].copy(),m,4,cv2.INPAINT_TELEA);Image.fromarray(a).save('art/spirit-story/wukong.webp',quality=86,method=6)

# His smiling face, for the fire (without the tip of the tail beside him)
a=np.array(Image.open('art/story-faces.webp').convert('RGBA').crop((620,930,1000,1350)));n,l,st,_=cv2.connectedComponentsWithStats((a[...,3]>60).astype(np.uint8))
a[...,3]*=cv2.dilate((l==1+np.argmax(st[1:,4])).astype(np.uint8),np.ones((3,3)));Image.fromarray(a).save('art/spirit-story/wukong-glad.webp',quality=86,method=6)
# The Ferryman's cloak without the pink rim of the painted background
a=np.array(Image.open('art/spirit-story/ferryman.webp').convert('RGBA')).astype(int);s=np.clip(np.minimum(a[...,0],a[...,2])-a[...,1]-3,0,None);a[...,0]-=s;a[...,2]-=s
Image.fromarray(a.clip(0,255).astype(np.uint8)).save('art/spirit-story/ferryman.webp',quality=86,method=6)
# The small girl, sad and smiling, cut out of the painted magenta (the two sit on the same spot)
for name in ('girl','girl-glad'):
 f=np.array(Image.open('tools/spirit-story/'+name+'.webp').convert('RGB')).astype(float);bg=np.median(f[40:200,20:120].reshape(-1,3),0)
 mg=np.minimum(f[...,0],f[...,2])-f[...,1];al=1-np.clip((mg-14)/((min(bg[0],bg[2])-bg[1])*.86-14),0,1);al[al<.06]=0;al[:,:4]=0;al[:6]=0;al[:,-4:]=0
 fg=np.clip((f-bg*(1-al[...,None]))/np.maximum(al[...,None],.05),0,255);s=np.clip(np.minimum(fg[...,0],fg[...,2])-fg[...,1]-6,0,None);fg[...,0]-=s;fg[...,2]-=s
 n,l,st,_=cv2.connectedComponentsWithStats((al>.3).astype(np.uint8));al*=cv2.dilate((l==1+np.argmax(st[1:,4])).astype(np.uint8),np.ones((7,7)))
 Image.fromarray(np.dstack([fg,al*255]).clip(0,255).astype(np.uint8)).crop((90,45,630,852)).resize((420,628),Image.LANCZOS).save('art/spirit-story/'+name+'.webp',quality=86,method=6)
# Blinks. The Ferryman's closed eyes are painted (ferryman-closed.webp: only the eyes, on the same spot); Wukong and the girl shut theirs for
# a tenth of a second, so a lid in the colour of the skin around it and one lash line do.
Image.open('tools/spirit-story/ferryman-closed.webp').resize((900,447),Image.LANCZOS).save('art/spirit-story/ferryman-closed.webp',quality=86,method=6)
def lids(name,eyes,ink,wide):
 a=np.array(Image.open('art/spirit-story/'+name+'.webp').convert('RGBA'));m=np.zeros(a.shape[:2],np.uint8);g=np.zeros(a.shape[:2],np.uint8)
 for x,y,w,h in eyes:
  cv2.ellipse(m,(x,y),(w,h),0,0,360,255,-1);pts=np.array([(x+w*.92*np.cos(k),y+h*.1+h*.62*np.sin(k)) for k in np.linspace(.12,np.pi-.12,24)]);cv2.polylines(g,[(pts*8).astype(np.int32)],False,255,wide,cv2.LINE_AA,3)
 c=np.zeros(a.shape[:2]+(3,))
 for x,y,w,h in eyes:                      # skin: the bright half of what lies around this eye
  e=np.zeros_like(m);cv2.ellipse(e,(x,y),(w+7,h+7),0,0,360,255,-1);f=(e>0)&(m==0)&(a[...,3]>250);v=a[f][:,:3].astype(float);v=np.median(v[v.sum(1)>np.median(v.sum(1))],0);yy=np.mgrid[:a.shape[0],:a.shape[1]][0];z=e>0;c[z]=(v*(1.02-.10*np.clip((yy-y+h)/(2.*h),0,1))[...,None])[z]
 k=g[...,None]/255.;c=c*(1-k)+np.array(ink)*k
 al=np.maximum(cv2.GaussianBlur(cv2.dilate(m,np.ones((3,3))),(0,0),1),g);Image.fromarray(np.dstack([c,np.minimum(al,a[...,3])]).astype(np.uint8)).save('art/spirit-story/'+name+'-closed.webp',quality=84,method=6)
lids('wukong',[(133,209,27,20),(229,208,27,20)],(74,30,24),5);lids('wukong-glad',[(151,181,31,30),(240,181,29,30)],(74,30,24),5)
lids('girl',[(117,162,21,13),(193,168,25,14)],(52,46,46),2);lids('girl-glad',[(116,161,21,13),(191,168,25,14)],(52,46,46),2)
# What he can pick up: the branch and the two halves of the rice cake, off their plain ground
f=np.array(Image.open('tools/spirit-story/props.webp').convert('RGB')).astype(float);bg=cv2.GaussianBlur(f,(0,0),1)[20:60,20:1000].reshape(-1,3).mean(0)
mg=np.minimum(f[...,0],f[...,2])-f[...,1];al=1-np.clip((mg-22)/((min(bg[0],bg[2])-bg[1])*.8-22),0,1);al[al<.08]=0
fg=np.clip((f-bg*(1-al[...,None]))/np.maximum(al[...,None],.05),0,255);s=np.clip(np.minimum(fg[...,0],fg[...,2])-fg[...,1]-4,0,None);fg[...,0]-=s;fg[...,2]-=s
for name,(x0,x1),wide in (('branch',(60,490),300),('cake-big',(520,760),190),('cake-small',(830,1000),130)):
 q=al.copy();q[:,:x0]=0;q[:,x1:]=0;q[:15]=0;q[-15:]=0;n,l,st,_=cv2.connectedComponentsWithStats((q>.3).astype(np.uint8));b=st[1+np.argmax(st[1:,4])];q*=cv2.dilate((l==1+np.argmax(st[1:,4])).astype(np.uint8),np.ones((5,5)))
 im=Image.fromarray(np.dstack([fg,q*255]).clip(0,255).astype(np.uint8)).crop((b[0]-4,b[1]-4,b[0]+b[2]+4,b[1]+b[3]+4));im.resize((wide,round(im.height*wide/im.width)),Image.LANCZOS).save('art/spirit-story/'+name+'.webp',quality=86,method=6)
# What moves in each painting (spirit-alive.js): red = water, green = sways (trees, boat, cloaks; the number says how much), blue = the souls
# who shuffle on. Corners in tenths of the painting, as (x,y). `not` = never moves with the water.
WATER,SWAY,SOULS=0,1,2
LIVE={
 'page-1':[(SWAY,.9,[(1.7,5.2),(4,5.2),(4,6.6),(2,6.6)]),(SWAY,.8,[(7.8,7.1),(10,7),(10,8.5),(8.3,8.5)]),(SWAY,.7,[(6.4,6.5),(8.2,6.5),(8.2,7.2),(6.4,7.3)]),(SWAY,.35,[(3.8,5.2),(6.3,5.2),(6.2,7.4),(4.6,7.4)])],
 'page-2':[(SWAY,1,[(6.7,2.8),(10,2.7),(10,5),(9,5.2),(6.8,4.8)]),(SWAY,.9,[(1.7,5.2),(3.8,5.2),(3.8,6.6),(2,6.6)]),(SWAY,.35,[(5.4,5.2),(7.9,5.2),(7.8,7.2),(6,7.4)]),(SOULS,.5,[(5.3,4),(5.8,4),(5.8,4.7),(5.3,4.7)])],
 'page-3':[(WATER,1,[(6.6,4.9),(8.2,4.4),(10,4),(10,10),(0,10),(0,8.5),(1.8,8.3),(3.4,7.9),(4.6,8.8),(8.4,8.8),(9.3,7.9),(9.3,6.6),(7.5,6.4)]),(SWAY,.9,[(0,1.8),(2.5,1.8),(2.5,3.8),(0,4.2)]),(SWAY,.8,[(3,2.3),(4.6,2.3),(4.6,3.5),(3,3.5)]),
  (SWAY,.8,[(3.2,7.1),(4.5,7.4),(8.4,6.1),(9.2,6.7),(9.2,8),(8.4,8.8),(5,8.8)]),(SWAY,.4,[(5.1,5),(7.2,5),(7.2,7.7),(5.7,7.7)]),(SOULS,1,[(1.1,4.6),(2.2,4),(4.8,3.2),(6.5,3.6),(6.5,4.1),(3.6,4.9),(3.4,7.1),(1.2,6.8)])],
 'page-4':[(WATER,1,[(0,4.2),(1.8,4.3),(1.8,5.2),(1.2,5),(0,5.4)]),(WATER,1,[(9.5,4),(10,4),(10,5.7),(9.6,5.2)]),(SWAY,1,[(0,4.8),(1.4,4.8),(1.4,6.4),(0,6.4)]),(SWAY,1,[(8.9,5.6),(10,5.5),(10,6.4),(9,6.4)]),(SWAY,.8,[(6,3.5),(8,3.5),(7.9,4.5),(6,4.6)]),
  (SWAY,1,[(8.7,3),(9.3,3),(9.3,3.8),(8.7,3.8)]),(SWAY,.5,[(7.8,5.4),(9,5.4),(9,7.2),(7.8,7)]),(SOULS,1,[(0,3.2),(2,3.2),(4.8,3.5),(4.8,3.9),(1,4.1),(0,4.3)])],
 'page-5':[(WATER,1,[(5.4,5.5),(7.6,4.8),(10,4.2),(10,7.3),(8.5,7.1),(5.4,6.1)]),(WATER,1,[(0,8.4),(3.1,7.9),(5,8.2),(6.2,8.7),(10,9),(10,10),(0,10)]),(SWAY,.9,[(0,1.8),(2.5,1.8),(2.5,3.8),(0,4.2)]),(SWAY,.8,[(3,2.3),(4.6,2.3),(4.6,3.5),(3,3.5)]),
  (SOULS,.7,[(5.5,5.1),(7.4,5.1),(7.4,7.7),(5.5,7.7)]),(SOULS,.35,[(1.8,4.3),(3.3,4.3),(3.3,7),(1.8,7)])],
 'fire':[(WATER,1,[(3,5.3),(5.8,5.3),(6.1,5),(10,4.9),(10,6.8),(9.2,6.6),(9.2,5.7),(7.6,5.8),(7.1,5.6),(4,5.6),(2.4,5.6)]),(SWAY,.9,[(0,1.8),(2.5,1.8),(2.5,3.8),(0,4.2)]),(SWAY,.7,[(1,4),(2.4,4.2),(2.4,5.7),(1.2,5.7)]),(SWAY,.4,[(2.8,5.5),(4.4,5.5),(4.4,7.2),(3,7.2)]),
  (SWAY,.4,[(5.7,5.1),(7.5,5.1),(7.6,7.1),(5.8,7.1)]),(SOULS,1,[(2.4,4.4),(4.7,4.4),(4.7,4.1),(5.6,4.1),(5.6,4.8),(2.4,5)])]}
for name,parts in LIVE.items():
 o=np.zeros((199,160,3),np.float32)
 for ch,much,pts in parts:
  k=np.zeros((199,160),np.float32);cv2.fillPoly(k,[np.array([(x*16,y*19.9) for x,y in pts]).astype(np.int32)],much);k=cv2.GaussianBlur(k,(0,0),3.2);o[...,ch]=np.maximum(o[...,ch],k)
 o[...,0]*=np.clip(1-o[...,1]*2.2,0,1);Image.fromarray((o*255).clip(0,255).astype(np.uint8)).save('art/spirit-story/live-'+name+'.webp',quality=82,method=6)
