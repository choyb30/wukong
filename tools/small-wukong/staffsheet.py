import pickle,json,re
from PIL import Image
from sheets2 import T,G
fr=pickle.load(open('staffcut.pkl','rb'));W,px,py,sh,sp=1500,0,0,0,{}
for k,(f,*_) in sorted(fr.items(),key=lambda f:-f[1][0].height):
    if px+f.width>W:px,py,sh=0,py+sh+2,0
    sp[k]=(px,py);px+=f.width+2;sh=max(sh,f.height)
A=Image.new('RGBA',(W,py+sh));N={}
for k,(f,fx,fy) in fr.items():A.paste(f,sp[k]);N[k]=[*sp[k],*f.size,round(fx,1),round(fy,1)]+T[k][6:]
N['fist']=T['fist'];A.save(G+'art/small-wukong-staff.webp',quality=90,method=6);print(A.size)
p=G+'staff-moves.js';s=open(p).read();s=re.sub(r'  awakening:\{"reach".*?\},\n',lambda m:'  awakening:'+json.dumps(N,separators=(',',':'))+',\n',s,count=1)
s=s.replace("image('art/staff-'+names[form]+'.webp')","image(form?'art/staff-'+names[form]+'.webp':'art/small-wukong-staff.webp')").replace("in art/staff-<form>.webp. fist","in art/staff-<form>.webp (awakening: art/small-wukong-staff.webp). fist")
open(p,'w').write(s)
