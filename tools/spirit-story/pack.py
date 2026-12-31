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
