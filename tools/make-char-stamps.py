# Not used any more: the stamps are Hayden's own painting now, see tools/cut-red-square.py.
# Makes art/stamp-chars-old.webp: the red stamps with one Chinese character under the vows on Today.
# In a row: vow, change, done, pillar, put away. Brush font: Ma Shan Zheng (free, OFL), from
# npm pack @fontsource/ma-shan-zheng, its chinese-simplified-400 file saved as a .ttf.
# Run: python3 tools/make-char-stamps.py FONT.ttf
import os,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont
HERE=os.path.dirname(os.path.abspath(__file__))
CHARS='誓改成柱藏';SIZE=150;FILL=.70      # one stamp in pixels, how much of it the character fills
src=open(HERE+'/make-game-buttons.py').read()
RED,CREAM=(179,38,30),(243,226,190)
exec(src[src.index('def noise('):src.index('def icon(')])
exec(src[src.index('def stamp('):src.index("tag(300")])
def icon(c,S):
  m=Image.new('L',(S,S),0);d=ImageDraw.Draw(m);f=ImageFont.truetype(sys.argv[1],S)
  b=d.textbbox((0,0),c,font=f);k=S*.97/max(b[2]-b[0],b[3]-b[1]);f=ImageFont.truetype(sys.argv[1],int(S*k))
  b=d.textbbox((0,0),c,font=f,stroke_width=3);d.text((S/2-(b[0]+b[2])/2,S/2-(b[1]+b[3])/2),c,font=f,fill=255,stroke_width=3,stroke_fill=255);return m
row=Image.new('RGBA',(SIZE*len(CHARS),SIZE))
for i,c in enumerate(CHARS):row.paste(stamp(c,i+21),(i*SIZE,0))
row.save(HERE+'/../art/stamp-chars-old.webp',quality=90)
