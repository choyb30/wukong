import numpy as np
def key(c):
  k=np.median(c[10:60,-120:-20].reshape(-1,3),0)
  cc=lambda q:np.stack([-.168736*q[...,0]-.331264*q[...,1]+.5*q[...,2],.5*q[...,0]-.418688*q[...,1]-.081312*q[...,2]],-1)
  ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
  d=np.linalg.norm(cc(c)-cc(k),axis=-1);be=c[...,2]-np.maximum(c[...,0],c[...,1])
  a=np.clip(np.maximum(ss(.085,.195,d),(1-ss(.11,.24,be))*ss(.055,.115,d)),0,1);a[(d<.075)&(be>.14)]=0;lum=lambda q:q@np.array([.3,.59,.11]);a0=a;a=np.maximum(a,ss(.07,.24,lum(k)-lum(c)));a[a<.02]=0
  sp=np.maximum(0,be-.035);sw=np.clip(1-ss(.08,.28,d),0,1);su=.96*np.clip(1-ss(.16,.40,d),0,1);c=c.copy()
  c[...,2]-=sp*su;c[...,0]+=sp*su*.14;c[...,1]+=sp*su*.1;return np.clip(c,0,1),a
