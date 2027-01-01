# Inputs (Flow pictures, empty trees) are not in the repo: project files, wukong/home-backgrounds/source. Paths under /tmp/w are that folder.
# The Warrior's tree: Flow pictures -> film position -> cut out
import cv2,numpy as np
from PIL import Image
from scipy import ndimage as nd
F=cv2.imread('fr/disciple-2.png');H,W=720,1280
def load(a):
  i=cv2.imread(f'war/{a}.src')[1:-1,1:-1];h,w=i.shape[:2];m=np.zeros((h,w),np.uint8)
  yy,xx=np.mgrid[0:h,0:w];R=26
  for cx,cy,sx,sy in((R,R,-1,-1),(w-R,R,1,-1),(R,h-R,-1,1),(w-R,h-R,1,1)):m|=(((xx-cx)*sx>0)&((yy-cy)*sy>0)&((xx-cx)**2+(yy-cy)**2>(R-3)**2)).astype(np.uint8)
  m[:2]=m[-2:]=1;m[:,:2]=m[:,-2:]=1
  i=cv2.inpaint(i,m*255,5,cv2.INPAINT_TELEA)
  if a=='lingtai':i[455:,695:]=i[380:380+h-455,695:]
  return i
B=lambda i:cv2.resize(i,(W,H),interpolation=cv2.INTER_CUBIC)
e=B(load('empty'));S=np.eye(2,3,dtype=np.float32)
g=lambda i:cv2.GaussianBlur(cv2.cvtColor(i,cv2.COLOR_BGR2GRAY),(0,0),2)
mask=np.zeros((H,W),np.uint8);mask[:,:440]=255;mask[200:520,960:1130]=255
cc,M=cv2.findTransformECC(g(F),g(e),S.copy(),cv2.MOTION_AFFINE,(3,200,1e-6),mask,3);print('fit',cc,M)
P=lambda i:cv2.warpAffine(i,M,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
E=P(e)
# the painted reference takes the film's own shade
cv2.imwrite('war/empty.png',E)
import tree_key as tk
for a in ['peach','bamboo','lingtai','frost','palace','underworld']:
  c,al=tk.key(P(B(load(a)))[...,::-1].astype(float)/255)
  o=(np.dstack([c,al])*255).round()
  L={'palace':.95,'peach':1.0,'lingtai':.92,'bamboo':.85,'frost':1.35}.get(a,9)
  o[...,2]=np.minimum(o[...,2],np.maximum(o[...,1]*L,0))
  Image.fromarray(o.astype('uint8')).save(f'war/{a}-skin.png');Image.fromarray(o.astype('uint8')).save(f'/home/user/wukong/art/home-ui/trees/warrior-{a}.webp',quality=82,alpha_quality=88,method=6)
