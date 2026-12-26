import sys,glob,numpy as np
from PIL import Image
from scipy import ndimage as nd
a,b,out=sys.argv[1:4]
g=lambda k:Image.open(glob.glob(f'/tmp/claude-tool-results/*/*{k}*')[0]).convert('RGB')
A,B=g(a),g(b)
im=Image.new('RGB',(A.width,804));im.paste(A,(0,0));im.paste(B,(0,400))
x=np.asarray(im).astype(np.float32)
M=np.array([[1.2249401,-.2249404,0],[-.0420569,1.0420571,0],[-.0196376,-.0786361,1.0982735]],np.float32)
v=x/255;v=np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)@M.T;v=v.clip(0,1);x=(255*np.where(v<=.0031308,v*12.92,1.055*v**(1/2.4)-.055)).astype(np.float32)
bg=np.median(x[30:60,30:-30].reshape(-1,3),0);print(bg)
d=np.sqrt(((x-bg)**2).sum(2));core=nd.binary_opening(d<24,iterations=2);al=np.where(nd.binary_dilation(core,iterations=5),np.clip((d-24)/60,0,1),1.);al[:14]=0;al[-14:]=0;al[:,:14]=0;al[:,-14:]=0
l,n=nd.label(al>.3);s=nd.sum(al,l,range(1,n+1));al*=nd.binary_dilation(np.isin(l,1+np.nonzero(s>60)[0]),iterations=2)
k=np.maximum(al,.2)[...,None];rgb=((x-(1-k)*bg)/k).clip(0,255)
# no magenta left in the edge: take ink there
edge=(al>0)&~nd.binary_erosion(al>.95,iterations=2);mag=edge&(rgb[...,1]+18<np.minimum(rgb[...,0],rgb[...,2]));rgb[mag]=(43,29,20)
mg=(x[...,2]>x[...,1]+38)&(x[...,0]>x[...,1]+60);mg=nd.binary_dilation(mg,iterations=1)&(x[...,2]>x[...,1]+15);al[mg]=np.minimum(al[mg],np.clip((d[mg]-60)/60,0,1));rgb[mg]=(43,29,20)
ink=np.array([43,29,20]);near=nd.distance_transform_edt(al>.5);w=np.clip((3.2-near)/1.5,0,1)*(al>0);lum=rgb@[.3,.6,.1];w=w*np.where(rgb[...,1]>150,.75,.9)
rgb=rgb*(1-w[...,None])+ink*w[...,None]
r_,g_,b_=rgb.transpose(2,0,1);fur=np.clip((r_-b_-45)/40,0,1)*np.clip((r_*.97-g_)/8,0,1)*np.clip((g_-r_*.52)/12,0,1);grey=lum[...,None];rgb=rgb+(grey+(rgb-grey)*.82-rgb)*fur[...,None]
o=Image.fromarray(np.dstack([rgb,al*255]).astype(np.uint8));o=o.crop(o.getbbox());o.save(out);print(o.size)
