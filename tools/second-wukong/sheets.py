# the old teal pictures laid out as Flow reference sheets: 12 poses each, 4 x 3
import re,json
from PIL import Image
G='/home/user/wukong/';import subprocess,io
old=lambda p:Image.open(io.BytesIO(subprocess.run(['git','-C',G,'show','42d63f3:'+p],capture_output=True).stdout)).convert('RGBA')
txt=lambda p:subprocess.run(['git','-C',G,'show','42d63f3:'+p],capture_output=True,text=True).stdout
T=json.loads('{'+re.search(r'  infant:\{("walk0".*?)\},\n',txt('wukong-forms.js')).group(1)+'}')
U=json.loads('{'+re.search(r'  infant:\{("reach".*?)\},\n',txt('staff-moves.js')).group(1)+'}')
A,B=old('art/form-infant.webp'),old('art/staff-infant.webp')
def g(n):
    b,I=(U[n[2:]],B) if n[:2]=='s_' else (T[n],A);return I.crop((b[0],b[1],b[0]+b[2],b[1]+b[3])),b[4],b[5]
st=['s_'+k for k in U if k!='fist']
S={'m1':'walk0 walk1 walk2 walk3 walkdown0 walkdown1 walkdown2 walkdown3 walkup0 walkup1 walkup2 walkup3'.split(),
'm2':'walkdownright0 walkdownright1 walkdownright2 walkdownright3 walkupright0 walkupright1 walkupright2 walkupright3 idle0 ready0 ready1 jab0'.split(),
'm3':'run0 run1 run2 run3 rundown0 rundown1 rundown2 rundown3 runup0 runup1 runup2 runup3'.split(),
'm4':'rundownright0 rundownright1 rundownright2 rundownright3 runupright0 runupright1 runupright2 runupright3 jab1 hook attack0 attack1'.split(),
'm5':'attack2 attack3 hit0 hit1 hit2 hit3 fall0 fall1 fall2 fall3'.split()+st[:2],'m6':st[2:14],'m7':st[14:]}
def layout(i,b):
    s=min(1.5,384/(b[2]-b[0]),384/(b[3]-b[1]));w,h=round((b[2]-b[0])*s),round((b[3]-b[1])*s);return s,i%4*400+200-w//2,i//4*400+390-h,w,h
if __name__=='__main__':
    import os;os.makedirs(G+'tools/art-src/flow-in',exist_ok=True);print(st,[len(v) for v in S.values()])
    for k,v in S.items():
        W=Image.new('RGB',(1600,1200),'#a03a78')
        for i,n in enumerate(v):
            f=g(n)[0];b=f.getbbox();s,x,y,w,h=layout(i,b);p=f.crop(b).resize((w,h),3);W.paste(p,(x,y),p)
        W.save(G+f'tools/art-src/flow-in/{k}.jpg',quality=93)
    D='/mnt/project-files/wukong/forms/draw-wukong/';a=Image.open(D+'w2-clean.png').convert('RGBA');f=Image.open(D+'wukong2-final-clean.png').convert('RGBA')
    a.paste(f.crop((0,0,a.width,560)),(0,0));a.save(D+'wukong2-final-plain.png')
    W=Image.new('RGB',(1000,1400),'#a03a78');W.paste(a,(500-a.width//2,70),a);W.save(G+'tools/art-src/flow-in/wukong2.jpg',quality=95)
