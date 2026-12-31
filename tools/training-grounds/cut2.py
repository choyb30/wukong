import glob
from PIL import Image
L=[[1,2,3,4,5,6],[7,8,9,10,11,12],[13,14,15,148,149,150],[151,152,153,154,155,156],[157,158,159,160,161,162],[163,164,165,166,167,168],[169,170,171,172,173,174],[175,176,177,178,179,180]]
w=[16,17,18,19]+list(range(21,148,2));L+=[w[i:i+4] for i in range(0,len(w),4)]
I='ymivzf r7pehk atvbyu o1tgz3 sgqc35 0nn2d8 9e033n ssg59u 4ebit9 hqq3rg f67ee8 g660cq 3ndc27 fx7yw8 9kbx0p t7bigr 1l4gg6 sbaem7 g0gw3m 4jpz07 vbp24d 1cy18d v0dviv 4gc4cs e988x1'.split()
q=1048/2000
for n,(l,s) in enumerate(zip(L,I)):
  im=Image.open(glob.glob(f'/tmp/claude-tool-results/*/*-{s}-*')[0]).convert('RGB')
  c,W,cw,ch=(3,420,640,998) if n<8 else (2,760,1000,862)
  for i,k in enumerate(l):
    im.transform((W,655),Image.AFFINE,(cw*q/W,0,i%c*cw*q,0,ch*q/655,i//c*ch*q),Image.BICUBIC).save(f'all/{k:03d}.png')
for i in range(64):Image.open(f'staff/{i:02d}.png').save(f'all/{20+2*i:03d}.png')
