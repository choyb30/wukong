# cut-outs (lay2) in playing order -> one film: colour above, transparency below
import json,subprocess,numpy as np,cv2
from PIL import Image
S=json.load(open('seq.json'))['S'];C={}
def fr(i):
  if i not in C:
    a=np.asarray(Image.open(f'lay2/{i:03d}.png'),'float32');al=a[...,3:]/255;c=a[...,:3]
    f=c.copy();m=(al>.9).astype('float32')
    # colour spreads outwards so that packing can't pull a dark or blue rim in
    n=cv2.GaussianBlur(c*m,(0,0),3);w=cv2.GaussianBlur(m,(0,0),3)[...,None];sp=n/np.maximum(w,1e-3)
    f=np.where(al>.35,c,np.where(w>.002,sp,np.array([120,105,80],'float32')))
    pad=lambda q:np.concatenate([q,q[-1:]],0)
    C[i]=np.concatenate([pad(f),pad(np.repeat(al*255,3,2))],0).clip(0,255).astype('uint8').tobytes()
  return C[i]
p=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 760x1312 -r 24 -i - -an -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf scale=out_color_matrix=bt709 -movflags +faststart training-small.mp4'.split(),stdin=subprocess.PIPE)
for i in S:p.stdin.write(fr(i))
p.stdin.close();p.wait()
