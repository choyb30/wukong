# Cuts Havoc's broadsword out of his phase 1 sheet for the thrown-blade attack.
# The hands cover the grip in the painting, so a plain bound grip is added behind the guard.
# Run from the game folder: python3 -I tools/cut-havoc-blade.py
from PIL import Image,ImageDraw
S=Image.open('art/mob-havoc-phase1.webp').convert('RGBA')
w,h=S.width//4,S.height//4
cell=S.crop((w,h,2*w,2*h))
k=4
mask=Image.new('L',(w*k,h*k),0)
ImageDraw.Draw(mask).polygon([(x*k,y*k) for x,y in [(8,10),(148,24),(156,32),(154,42),(150,52),(147,70),(140,73),(100,66),(8,62)]],fill=255)
mask=mask.resize((w,h),Image.LANCZOS)
blade=Image.new('RGBA',(w,h));blade.paste(cell,(0,0),mask)
grip=Image.new('RGBA',(w*k,h*k));d=ImageDraw.Draw(grip)
a,b=(146*k,50*k),(216*k,64*k)
d.line([a,b],fill=(20,14,14,255),width=11*k);d.line([a,b],fill=(74,44,34,255),width=7*k)
for i in range(1,9):
    x=a[0]+(b[0]-a[0])*i/9;y=a[1]+(b[1]-a[1])*i/9
    d.line([(x+4*k,y-4*k),(x-4*k,y+4*k)],fill=(38,22,20,255),width=int(1.6*k))
d.ellipse([211*k,57*k,227*k,73*k],fill=(28,18,12,255));d.ellipse([213*k,59*k,225*k,71*k],fill=(172,126,52,255));d.ellipse([215*k,60*k,220*k,65*k],fill=(236,200,112,255))
grip=grip.resize((w,h),Image.LANCZOS)
grip.alpha_composite(blade)
out=grip.crop((10,14,230,76))
out.save('art/havoc-blade.webp',quality=90,method=6)
print(out.size)
