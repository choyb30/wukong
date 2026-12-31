# Cuts the training grounds painting into layers, so tilting the phone gives depth: far (everything behind), pavilion, posts, rocks.
# python3 -I layers.py posts-background.png OUTDIR     (the painting is in the project files, wukong/training-grounds)
import sys,numpy as np,cv2
I=cv2.imread(sys.argv[1]).astype(np.float32);H,W=I.shape[:2];O=500;out=sys.argv[2]
# the small post on the left goes on behind the rock: its wood, mirrored
L=cv2.cvtColor(I.astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32)
def poly(pts):
    m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array([(x,y+O) for x,y in pts],np.int32)],255);return m>0
def cut(rough,limit):
    # what is as light as the clouds and touches the outside of the rough shape is not part of it
    light=(L[...,0]>limit)
    n,lab=cv2.connectedComponents((light&rough|~rough).astype(np.uint8),connectivity=4)
    return rough&(lab!=lab[0,W//2])
def fade(m,a,b):
    y=np.arange(H)[:,None]-O;return m*np.clip((b-y)/(b-a),0,1)
def soft(m,k=.8):return cv2.GaussianBlur(m.astype(np.float32),(0,0),k)
def smooth(a):return a*a*(3-2*a)
# posts: left, right, top, where the mist begins and ends; the sides below the outline are straight
POSTS=[(117,194,676,800,880),(258,350,600,880,975),(404,495,696,890,985),(556,658,546,900,995),(740,822,636,900,990),(875,951,696,860,940),(1012,1077,780,860,925)]
ropes=poly([(236,665),(360,665),(360,730),(262,735),(262,790),(236,790)])|poly([(536,640),(672,640),(672,720),(552,725),(536,725)])|poly([(645,690),(745,755),(745,735),(830,735),(830,790),(885,775),(885,830),(820,830),(812,785),(735,785),(700,790),(645,730)])
A=np.zeros((H,W),np.float32)
for l,r,t,a,b in POSTS:
    m=cut(poly([(l-6,t-8),(r+6,t-8),(r+6,b),(l-6,b)]),196)|poly([(l+7,t+45),(r-7,t+45),(r-7,b),(l+7,b)])
    A=np.maximum(A,smooth(fade(m.astype(np.float32),a,b)))
A[768+O:900+O,:123]=0;A[768+O:900+O,192:220]=0
A=np.maximum(A,cut(ropes,190).astype(np.float32))
rl=poly([(0,620),(20,650),(48,720),(82,815),(82,860),(120,815),(165,795),(216,815),(218,870),(236,915),(222,990),(212,1040),(0,1040)])
rr=poly([(1180,700),(1165,750),(1088,865),(1105,940),(1082,970),(1080,1040),(1180,1040)])
R=smooth(fade(np.maximum(cut(rl,200)|poly([(0,660),(30,720),(65,860),(200,880),(200,1040),(0,1040)]),cut(rr,200)|poly([(1180,760),(1140,900),(1120,960),(1100,1040),(1180,1040)])).astype(np.float32),900,1035))
P=cut(poly([(850,470),(850,410),(900,300),(1080,300),(1090,400),(1110,365),(1180,365),(1180,650),(1090,680),(1020,680),(985,610),(925,560),(925,520),(975,480),(900,475)]),205)|poly([(960,535),(1180,530),(1180,640),(1080,660),(1040,655),(1000,590)])
P=smooth(fade(P.astype(np.float32),575,655))*cv2.GaussianBlur(cv2.erode(np.pad(P,((0,0),(0,60)),mode='edge').astype(np.uint8),np.ones((25,25))).astype(np.float32),(0,0),9)[:,:W]**np.clip((np.arange(H)[:,None]-O-560)/50,0,1)
def fill(img,mask,grow):
    # the clouds behind: grown from their edges at a small size, then the paper's grain
    m=cv2.dilate((mask>.02).astype(np.uint8),np.ones((grow,grow)));s=4
    mi=cv2.resize(m,(W//s,H//s),interpolation=cv2.INTER_AREA)>0
    lo=cv2.resize(img,(W//s,H//s),interpolation=cv2.INTER_AREA)
    lo=cv2.inpaint(lo.astype(np.uint8),mi.astype(np.uint8)*255,5,cv2.INPAINT_TELEA).astype(np.float32);b=lo.copy()
    for _ in range(400):
        b=cv2.blur(b,(5,5));b[~mi]=lo[~mi]
    b=cv2.resize(b,(W,H),interpolation=cv2.INTER_CUBIC);b+=np.random.default_rng(1).normal(0,1.1,(H,W,1))
    k=cv2.GaussianBlur(m.astype(np.float32),(0,0),3)[...,None];k=np.maximum(k,m[...,None]*1.);return img*(1-k)+b*k
# only the posts' own layer gets the mirrored wood
J=I.copy();J[775+O:890+O,112:200]=I[660+O:775+O,112:200][::-1];J[775+O:790+O,112:200]=I[760+O:775+O,112:200][::-1]
for y in range(775,890):
    k=y-775;J[y+O,112:200]=I[774-(k%50 if (k//50)%2==0 else 49-k%50)+O,112:200]
B=fill(I,np.maximum(np.maximum(A,R),P),17)
def save(name,a,y0,y1,pic=I,pad=0):
    a=soft(a);c=pic.copy()
    # light cloud colour in the soft edge would shine at night: take the colour from inside the shape
    edge=(a>0)&(a<.9)&(np.arange(H)[:,None]-O<840)
    c8=cv2.inpaint(c.astype(np.uint8),edge.astype(np.uint8)*255,2,cv2.INPAINT_NS).astype(np.float32);c[edge]=c8[edge]
    # pad: mirrored past the page's edge, for layers that move far
    cv2.imwrite(f'{out}/{name}.png',np.pad(np.dstack([c,a*255]).round().clip(0,255).astype(np.uint8)[y0+O:y1+O],((0,0),(pad,pad),(0,0)),mode='symmetric'))
cv2.imwrite(f'{out}/far.png',B.round().clip(0,255).astype(np.uint8))
save('pavilion',P,280,700);save('posts',A,520,1010,J);save('rocks',R,600,1050,pad=59)
