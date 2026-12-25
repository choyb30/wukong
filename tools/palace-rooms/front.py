# The front of the palace as he sees it from outside: a wall with a gate, the palace roofs behind it. Run after cut.py; writes art/palace-front.webp.
# FRONT TUNING, in map steps (SC picture dots per step)
import os
from PIL import Image,ImageDraw,ImageFilter
ART=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','art'))+'/';P='/tmp/palace-rooms/'
SC=2;W,H=600,432;WALL=138;GATE=196;TOWER=164;ROOF=318;ROOF_FOOT=332   # wide, high; height of wall, gate, corner towers, palace; foot of the palace from the top
TINT=(240,235,219)   # the stone, a little darker than painted
r=Image.open(P+'ramparts-full.png').convert('RGBA');a=r.getchannel('A');r=Image.composite(r,r,a);r=Image.merge('RGBA',[c.point([v*t//255 for v in range(256)]) for c,t in zip(r.split(),TINT)]+[a]);out=Image.new('RGBA',(W*SC,H*SC))
def put(im,x,foot,h,w=None):
    w=w or round(im.width*h*SC/im.height);im=im.resize((w,round(h*SC)),Image.LANCZOS);out.alpha_composite(im,(round(x*SC-w/2),round(foot*SC-h*SC)));return w/SC
pal=Image.open(P+'palace.png').convert('RGBA');haze=Image.new('RGBA',pal.size,(79,150,160,255));haze.putalpha(pal.getchannel('A'));put(Image.blend(pal,haze,.22),W/2,ROOF_FOOT,ROOF)
piece=r.crop((124,0,284,846))                                   # one battlement and the gap after it, repeats
one=piece.width*WALL/r.height;n=round((W-30)/one);one=(W-30)/n
for i in range(n):
    put(piece,15+one*(i+.5),H-4,WALL,round(one*SC)+1)
def tower(x,crop,h):
    im=r.crop(crop);w=put(im,x,H,h);d=ImageDraw.Draw(out)
    for s in(-1,1):d.line([((x+s*(w/2-.6))*SC,(H-h+9)*SC),((x+s*(w/2-.6))*SC,(H-1)*SC)],fill=(43,29,20,255),width=2)
for x in(18,W-18):tower(x,(124,0,284,846),TOWER)
gold=pal.crop([round(v*pal.width/797) for v in(352,512,445,680)]).resize((44*SC,66*SC),Image.LANCZOS);out.paste((22,58,68,255),(W*SC//2-24*SC,(H-112)*SC,W*SC//2+24*SC,(H-50)*SC));out.alpha_composite(gold,(W*SC//2-22*SC,(H-112)*SC))   # the gold doors at the far end of the courtyard
tower(W/2,(300,0,980,852),GATE)
f=Image.open(P+'banner.png').convert('RGBA')
for x in(118,W-118):put(f,x,H-26,92)
a=out.getchannel('A');out.save(ART+'palace-front.webp',quality=90,method=6);print(out.size,os.path.getsize(ART+'palace-front.webp'))
bg=Image.new('RGBA',out.size,(90,160,170,255));bg.alpha_composite(out);bg.convert('RGB').save('/tmp/w/s.png')
