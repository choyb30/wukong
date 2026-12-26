import re,json
from PIL import Image
G='/home/user/wukong/';js=open(G+'staff-moves.js').read()
T=json.loads('{'+re.search(r'awakening:\{("reach".*?)\},\n',js).group(1)+'}')
A=Image.open(G+'art/staff-awakening.webp').convert('RGBA');H=Image.open(G+'art/home-awakening.webp').convert('RGBA')
def g(n):
    if n[0]=='H':r,c=int(n[1]),int(n[2]);return H.crop((c*360,r*360,c*360+360,r*360+360)),0,0
    b=T[n];return A.crop((b[0],b[1],b[0]+b[2],b[1]+b[3])),b[4],b[5]
K=[k for k in T if k!='fist']
S={'t1':K[:12],'t2':K[12:],'h1':[f'H{r}{c}' for r in range(3) for c in range(4)],'h2':['H30','H31','H32','H33']}
def layout(k,i,b,n):   # where the picture `b` of cell i sits: scale, x, y
    cols,cw,ch=(2,800,600) if k=='h2' else (4,400,400)
    s=1.62 if n[0]!='H' else 9;s=min(s,(cw-16)/(b[2]-b[0]),(ch-16)/(b[3]-b[1]));w,h=round((b[2]-b[0])*s),round((b[3]-b[1])*s)
    return s,i%cols*cw+cw//2-w//2,i//cols*ch+ch-12-h,w,h,(i%cols*cw,i//cols*ch,cw,ch)
if __name__=='__main__':
    print(K)
    for k,v in S.items():
        W=Image.new('RGB',(1600,1200),'#a03a78')
        for i,n in enumerate(v):
            f,*_=g(n);b=f.getbbox();s,x,y,w,h,_=layout(k,i,b,n);W.paste(p:=f.crop(b).resize((w,h),Image.LANCZOS),(x,y),p)
        W.save(G+f'tools/art-src/flow-in/{k}.jpg',quality=93)
