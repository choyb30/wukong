# Adds “ ” ‘ … to fonts/wukong-wei.woff2, made from its own ’ and full stop. Run after build-wei-font.py. Needs fonttools and brotli.
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import os
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../fonts/wukong-wei.woff2');f=TTFont(P);gs=f.getGlyphSet();cm=f.getBestCmap();q,d=cm[0x2019],cm[46]
p=BoundsPen(gs);gs[q].draw(p);x0,y0,x1,y1=p.bounds;step=(x1-x0)*1.15;W=gs[q].width;cx,cy=x0+x1,y0+y1
T={'quotedblright':(0x201D,q,[(1,0,0,1,0,0),(1,0,0,1,step,0)],W+step),'quotedblleft':(0x201C,q,[(-1,0,0,-1,cx,cy),(-1,0,0,-1,cx+step,cy)],W+step),
 'quoteleft':(0x2018,q,[(-1,0,0,-1,cx,cy)],W),'ellipsis':(0x2026,d,[(1,0,0,1,i*gs[d].width*.95,0) for i in range(3)],gs[d].width*2.9)}
for n,(u,g,ts,w) in T.items():
    pen=TTGlyphPen(None)
    for t in ts:gs[g].draw(TransformPen(pen,t))
    gl=pen.glyph();f['glyf'][n]=gl;gl.recalcBounds(f['glyf']);f['hmtx'][n]=(int(w),gl.xMin)
    for t in f['cmap'].tables:
        if t.isUnicode():t.cmap[u]=n
f.save(P)
