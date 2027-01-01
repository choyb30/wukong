# Inputs (Flow pictures, empty trees) are not in the repo: project files, wukong/home-backgrounds/source. Paths under /tmp/w are that folder.
# Run after any change of a Wukong film: python3 matte.py EMPTY_TREE.png film-name ... , then copy /tmp/w/matte/*.webp to art/home-ui/trees/matte/
# Wukong's outline in every film, small: art/home-ui/matte/<film>.webp = 12 columns of 176x180 pictures, one per two film frames, the part x .22 to .77 of the film.
import sys,subprocess,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor
SRC='/home/user/wukong/art/home-ui/';X0,X1=282,986;CW,CH,COL=176,180,12
def one(a):
  n,ref=a;E=cv2.imread(ref).astype(np.float32);Eb=cv2.GaussianBlur(E,(0,0),2)
  raw=subprocess.run(['ffmpeg','-v','error','-i',f'{SRC}{n}.mp4','-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True).stdout
  V=np.frombuffer(raw,np.uint8).reshape(-1,720,1280,3)
  key=np.median(V[0][10:60,-120:-20].reshape(-1,3),0).astype(np.float32)
  # the film's own shade of the tree against the painted reference, over the trunk where he never is
  kn=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
  out=[]
  for f in V:
    g=cv2.GaussianBlur(f.astype(np.float32),(0,0),2);d=np.abs(g-Eb).max(-1)
    blue=(f[...,0].astype(int)-np.maximum(f[...,1],f[...,2]).astype(int)>38)
    hi=(d>44)&~blue;hi=cv2.morphologyEx(hi.astype(np.uint8),cv2.MORPH_OPEN,kn(2))
    lo=((d>27)&~blue).astype(np.uint8);l,lab=cv2.connectedComponents(lo);keep=np.unique(lab[hi>0]);m=np.isin(lab,keep[keep>0]).astype(np.uint8)
    # faint blue streaks of wind in the film: not his, they looked like smears on a pale painting (sweat and breath are bright, they stay)
    l,lab,st,_=cv2.connectedComponentsWithStats(cv2.dilate(m,kn(1)));big=1+int(np.argmax(st[1:,4])) if l>1 else 0
    for j in range(1,l):
      if j!=big:
        q=f[(lab==j)&(m>0)].astype(float)
        if len(q) and (q[:,0]-q[:,1:].max(1)).mean()>4 and q[:,1:].max(1).mean()<185:m[lab==j]=0
    out.append(m)
  M=np.stack(out);n2=len(M)
  res=[]
  for i in range(0,n2,2):
    m=np.maximum.reduce(M[max(0,i):min(n2,i+2)])
    c=cv2.morphologyEx(m,cv2.MORPH_CLOSE,kn(15))
    ff=c.copy();ct,h=cv2.findContours(c,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    if h is not None:
      for q,hh in zip(ct,h[0]):
        if hh[3]>=0 and cv2.contourArea(q)<2500:cv2.drawContours(ff,[q],-1,1,-1)
    l,lab,st,_=cv2.connectedComponentsWithStats(ff)
    for j in range(1,l):
      if st[j,4]<60:ff[lab==j]=0
    ff=cv2.dilate(ff,kn(2))
    res.append(cv2.resize(cv2.GaussianBlur(ff.astype(np.float32),(0,0),1.5)[:,X0:X1],(CW,CH),interpolation=cv2.INTER_AREA))
  R=-(-len(res)//COL);S=np.zeros((R*CH,COL*CW),np.uint8)
  for i,r in enumerate(res):S[i//COL*CH:(i//COL+1)*CH,i%COL*CW:(i%COL+1)*CW]=(r*255).round()
  p=f'/tmp/w/matte/{n}.webp';cv2.imwrite(p,S,[cv2.IMWRITE_WEBP_QUALITY,60]);return n,len(V),R,__import__('os').path.getsize(p),key.tolist()
if __name__=='__main__':
  import os,glob;os.makedirs('/tmp/w/matte',exist_ok=True)
  N=sys.argv[2:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(SRC+'*.mp4') if 'disciple' not in f)
  with ProcessPoolExecutor(4) as p:
    for r in p.map(one,[(n,sys.argv[1]) for n in N]):print(*r)
