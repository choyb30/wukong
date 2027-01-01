# Inputs (Flow pictures, empty trees) are not in the repo: project files, wukong/home-backgrounds/source. Paths under /tmp/w are that folder.
# Tall Home paintings: the sharp painting on top, the new lower part joined on underneath.
import cv2,numpy as np,sys
R='/home/user/wukong/art/';W=1170;H=4400;J0,J1=1180,1440
for a in ['peach','bamboo','lingtai','frost','palace','underworld']:
  o=cv2.imread(f'{R}home-scene-{a}.webp').astype(np.float32);t=cv2.imread(f'/tmp/w/tall/{a}.jpg').astype(np.float32)
  # affine fit then dense flow, new -> old
  g=lambda i:cv2.cvtColor(i.astype('uint8'),cv2.COLOR_BGR2GRAY)
  M=np.eye(2,3,dtype=np.float32);ho=1470
  cc,M=cv2.findTransformECC(cv2.GaussianBlur(g(o),(0,0),2),cv2.GaussianBlur(g(t[:1700]),(0,0),2),M,cv2.MOTION_AFFINE,(3,200,1e-6),None,5)
  M2=M.copy()
  T=cv2.warpAffine(t,M2,(W,H),flags=cv2.INTER_LANCZOS4|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
  d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);f=d.calc(g(o),g(T[:ho]),None);f=cv2.GaussianBlur(f,(0,0),6)
  F=np.zeros((H,W,2),np.float32);F[:ho]=f;last=f[1400:1450].mean(0)
  for y in range(1430,1430+350):F[y]=last*(1-(y-1430)/350)
  yy,xx=np.mgrid[0:H,0:W].astype(np.float32);N=cv2.remap(T,xx+F[...,0],yy+F[...,1],cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE).clip(0,255)
  # colours of the new part follow the old one at the join, fading out further down
  c=(cv2.GaussianBlur(o[J0:J1],(0,0),60)-cv2.GaussianBlur(N[J0:J1],(0,0),60)).mean(0)
  fade=np.clip(1-(np.arange(H)-J1)/900,0,1)[:,None,None];N=N+c[None]*fade
  # a little crisper lines
  b=cv2.GaussianBlur(N,(0,0),2.2);N=(N+.9*(N-b)).clip(0,255)
  k=np.zeros((H,1,1),np.float32);k[J0:J1,0,0]=np.linspace(0,1,J1-J0);k[J1:]=1;k=k*k*(3-2*k)
  O=np.zeros((H,W,3),np.float32);O[:ho]=o;out=O*(1-k)+N*k
  cv2.imwrite(f'out/{a}.png',out.clip(0,255).astype('uint8'));q=out.clip(0,255).astype('uint8')
  cv2.imwrite(f'out/home-tall-{a}.webp',q,[cv2.IMWRITE_WEBP_QUALITY,74]);print(a,round(cc,3),np.abs(f).mean().round(1),np.round(M,3).tolist())
