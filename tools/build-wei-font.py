"""Draws "Wukong Wei", the game's own headline font, and saves fonts/wukong-wei.woff2.

Every stroke is original. The look follows Northern Wei stone inscriptions (weibei, about 386 to 534):
square chiselled corners, wedge-shaped starts, crossbars that climb to the right, thick uprights and
sweeping blade-like diagonals. Small letters are small capitals, as carved lettering has no lower case.

Run: python3 tools/build-wei-font.py     Needs: pip install fonttools brotli shapely
"""
import math, os, random
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.geometry import MultiPoint, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

# ----- Tuning, in font units (1000 = the type size) -----
CAP = 700          # height of capitals
SMALL = .80        # small letters, as a share of the capitals
THIN, THICK = 58, 134   # crossbars and uprights
RISE = .075        # how steeply crossbars climb to the right
GAP = 44           # space either side of a letter
ROUGH = 3.2        # how uneven the chisel is

def poly(pts): return Polygon(pts).buffer(0)

def heng(x0, x1, y, k=1):
    """Crossbar: a slanted cut at the left, a chiselled peak at the right."""
    t, up = THIN * k, (x1 - x0) * RISE / 2
    a, b = y - up, y + up
    return poly([(x0 - 20, a + t * .5 + 34), (x0 + 48, a + t * .42), (x1 - 104, b + t * .42), (x1 - 36, b + t * .5 + 50),
                 (x1 + 34, b - t * .3), (x1 - 8, b - t * .62), (x0 + 30, a - t * .46), (x0 + 2, a - t * .5 - 12)])

def shu(x, y0, y1, k=1):
    """Upright from y1 down to y0: a flag cut at the top left, a slanted foot."""
    h = THICK * k / 2
    return poly([(x - h - 42, y1 - 2), (x + h - 24, y1 + 26), (x + h + 12, y1 - 16), (x + h - 9, y1 - 84), (x + h - 9, y0 + 70),
                 (x + h + 8, y0 + 8), (x - h + 10, y0 - 16), (x - h - 10, y0 + 18), (x - h + 9, y0 + 90), (x - h + 9, y1 - 62)])

def blade(p, q, w0, w1, cut0=0, cut1=0):
    """Diagonal from p to q whose width goes from w0 to w1. The cuts slant its ends."""
    dx, dy = q[0] - p[0], q[1] - p[1]; n = math.hypot(dx, dy); ux, uy = dx / n, dy / n
    def at(o, along, side): return (o[0] + ux * along - uy * side, o[1] + uy * along + ux * side)
    return poly([at(p, cut0, w0 / 2), at(p, n * .5, (w0 + w1) / 4 * .9), at(q, cut1, w1 / 2), at(q, -cut1, -w1 / 2), at(p, n * .5, -(w0 + w1) / 4 * .94), at(p, -cut0, -w0 / 2)])

def na(p, q):   # falls to the right and spreads into a flat foot
    x, y = q
    return unary_union([blade(p, (x - 44, y + 56), 66, 150), poly([(x - 100, y + 118), (x + 4, y + 74), (x + 66, y + 4), (x + 50, y - 14), (x - 74, y - 12), (x - 122, y + 40)])])
def pie(p, q): return blade(p, q, 122, 46, 16, -22)   # sweeps down to the left and thins out

def carve(pts, k=1):
    """A bent stroke: thin across, thick down, with square chiselled corners."""
    parts, ends = [], []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / n, (y1 - y0) / n
        h = (THIN + (THICK - THIN) * abs(uy) ** 1.2) * k / 2
        quad = [(x0 - uy * h, y0 + ux * h), (x0 + uy * h, y0 - ux * h), (x1 + uy * h, y1 - ux * h), (x1 - uy * h, y1 + ux * h)]
        parts.append(poly(quad)); ends.append((quad[:2], quad[2:]))
    for (_, a), (b, _) in zip(ends, ends[1:]): parts.append(MultiPoint(a + b).convex_hull)
    # Where a crossbar turns down, the chisel leaves a raised square shoulder.
    for (x0, y0), (x, y), (x2, y2) in zip(pts, pts[1:], pts[2:]):
        if k == 1 and x - x0 > 1.6 * abs(y - y0) and y2 < y - 20 and x2 > x - 60:
            parts.append(poly([(x - 66, y + 20), (x + 2, y + 62), (x + 74, y - 6), (x + 60, y - 74), (x - 30, y - 30)]))
    return unary_union(parts)

def tip(x, y, d=1):   # wedge that closes an open curve
    return poly([(x - 46, y + 34 * d), (x + 50, y + 62 * d), (x + 58, y - 30 * d), (x - 34, y - 26 * d)])

def letter(ch, H):
    """Strokes of one letter and its width. H is its height."""
    m, s = H / 2, H / CAP
    X = lambda v: v * s
    if ch == 'A': return [pie((X(300), H + 8), (X(20), -6)), na((X(268), H + 14), (X(560), 0)), heng(X(130), X(440), H * .30)], X(580)
    if ch == 'B': return [shu(X(60), 0, H), carve([(X(40), H - 24), (X(320), H - 6), (X(400), H - 90 * s), (X(380), m + 74 * s), (X(300), m + 16), (X(60), m)]), carve([(X(280), m + 14), (X(410), m - 26), (X(444), m - 120 * s), (X(420), 92 * s), (X(320), 24), (X(50), 26)])], X(490)
    if ch == 'C': return [carve([(X(470), H - 110 * s), (X(390), H - 20), (X(180), H - 34), (X(60), H - 170 * s), (X(58), 170 * s), (X(180), 30), (X(400), 40), (X(500), 130 * s)]), tip(X(462), H - 150 * s)], X(530)
    if ch == 'D': return [shu(X(60), 0, H), carve([(X(40), H - 26), (X(300), H - 10), (X(460), H - 150 * s), (X(476), 200 * s), (X(330), 34), (X(50), 26)])], X(540)
    if ch == 'E': return [shu(X(60), 0, H), heng(X(40), X(430), H - 30), heng(X(60), X(370), m + 8), heng(X(40), X(460), 34)], X(480)
    if ch == 'F': return [shu(X(60), 0, H), heng(X(40), X(440), H - 30), heng(X(60), X(370), m + 4)], X(440)
    if ch == 'G': return [carve([(X(470), H - 110 * s), (X(390), H - 20), (X(180), H - 34), (X(60), H - 170 * s), (X(58), 170 * s), (X(180), 30), (X(380), 34), (X(480), 90 * s)]), tip(X(462), H - 150 * s), shu(X(486), 10, m - 20, .9), heng(X(320), X(540), m - 24)], X(560)
    if ch == 'H': return [shu(X(60), 0, H), shu(X(470), 0, H), heng(X(60), X(470), m + 6)], X(530)
    if ch == 'I': return [shu(X(62), 0, H)], X(124)
    if ch == 'J': return [shu(X(300), 130 * s, H), carve([(X(300), 170 * s), (X(270), 60 * s), (X(150), 20), (X(30), 100 * s)])], X(360)
    if ch == 'K': return [shu(X(60), 0, H), pie((X(450), H + 4), (X(110), m - 30 * s)), na((X(190), m + 50 * s), (X(510), 0))], X(520)
    if ch == 'L': return [shu(X(60), 0, H), heng(X(40), X(440), 34)], X(450)
    if ch == 'M': return [shu(X(56), 0, H, .92), shu(X(610), 0, H), blade((X(70), H), (X(330), 120 * s), 70, 100, 0, 20), blade((X(600), H - 6), (X(330), 120 * s), 74, 50, 0, 10)], X(670)
    if ch == 'N': return [shu(X(56), 0, H, .86), shu(X(480), 0, H, .86), blade((X(50), H + 4), (X(484), 10), 72, 124, 0, 16)], X(536)
    if ch == 'O': return [carve([(X(300), H - 24), (X(200), H - 40), (X(64), H - 190 * s), (X(62), 180 * s), (X(200), 24), (X(360), 32), (X(500), 170 * s), (X(504), H - 130 * s), (X(410), H - 18), (X(200), H - 40)]), poly([(X(360), H - 4), (X(430), H + 34), (X(560), H - 110 * s), (X(500), H - 170 * s)])], X(558)
    if ch == 'P': return [shu(X(60), 0, H), carve([(X(40), H - 26), (X(330), H - 8), (X(430), H - 110 * s), (X(420), m + 60 * s), (X(320), m - 30), (X(60), m - 44)])], X(470)
    if ch == 'Q': return letter('O', H)[0] + [na((X(290), 210 * s), (X(570), -40))], X(590)
    if ch == 'R': return [shu(X(60), 0, H), carve([(X(40), H - 26), (X(320), H - 8), (X(420), H - 110 * s), (X(406), m + 70 * s), (X(310), m - 4), (X(60), m - 16)]), na((X(230), m + 10), (X(510), 0))], X(520)
    if ch == 'S': return [carve([(X(410), H - 110 * s), (X(330), H - 16), (X(150), H - 30), (X(56), H - 130 * s), (X(80), m + 70 * s), (X(370), m - 50 * s), (X(420), 150 * s), (X(320), 32), (X(140), 26), (X(40), 110 * s)]), tip(X(402), H - 140 * s)], X(470)
    if ch == 'T': return [shu(X(260), 0, H - 10), heng(X(20), X(510), H - 34)], X(520)
    if ch == 'U': return [shu(X(60), 170 * s, H), carve([(X(60), 210 * s), (X(100), 80 * s), (X(210), 26), (X(350), 34), (X(450), 130 * s)]), shu(X(470), 0, H)], X(530)
    if ch == 'V': return [blade((X(46), H + 4), (X(290), 10), 146, 96, 22, 10), blade((X(530), H + 14), (X(276), -4), 84, 50, -14, 0)], X(560)
    if ch == 'W': return [blade((X(46), H + 4), (X(230), 10), 138, 92, 20, 10), blade((X(400), H - 20), (X(216), -4), 66, 50), blade((X(390), H + 4), (X(590), 10), 138, 92, 20, 10), blade((X(790), H + 10), (X(576), -4), 82, 50, -14, 0)], X(820)
    if ch == 'X': return [pie((X(470), H + 6), (X(20), -4)), na((X(50), H + 4), (X(510), 0))], X(530)
    if ch == 'Y': return [blade((X(40), H + 4), (X(270), m - 30), 138, 96, 20, 0), blade((X(510), H + 10), (X(260), m - 40), 88, 60, -14, 0), shu(X(264), 0, m + 20)], X(530)
    if ch == 'Z': return [heng(X(40), X(460), H - 32), pie((X(440), H - 20), (X(50), 30)), heng(X(30), X(490), 34)], X(500)
    if ch == '1': return [shu(230, 0, H), blade((230, H - 20), (90, H - 150), 90, 40)], 320
    if ch == '2': return [carve([(60, H - 150), (150, H - 26), (320, H - 14), (420, H - 120), (400, m + 40), (70, 50)]), heng(40, 470, 34)], 490
    if ch == '3': return [carve([(60, H - 100), (160, H - 20), (320, H - 14), (400, H - 110), (370, m + 70), (170, m + 8)]), carve([(330, m + 40), (430, m - 60), (420, 120), (300, 26), (130, 28), (40, 120)])], 480
    if ch == '4': return [blade((330, H + 6), (40, 200), 84, 60), heng(20, 500, 180), shu(350, 0, H - 40)], 510
    if ch == '5': return [heng(90, 430, H - 30), shu(110, m - 10, H - 10, .86), carve([(90, m + 6), (300, m + 34), (420, m - 70), (410, 130), (290, 26), (120, 28), (30, 110)])], 480
    if ch == '6': return [carve([(400, H - 20), (210, H - 60), (70, m + 40), (58, 170), (170, 30), (330, 30), (430, 140), (420, m - 90), (310, m + 10), (90, m - 40)])], 490
    if ch == '7': return [heng(30, 460, H - 34), blade((430, H - 20), (190, -4), 90, 104, 0, 14)], 470
    if ch == '8': return [carve([(250, H - 14), (110, H - 60), (90, m + 100), (380, m - 60), (430, 140), (310, 28), (150, 28), (52, 140), (100, m - 60), (390, m + 100), (370, H - 70), (250, H - 14), (110, H - 60)])], 490
    if ch == '9': return [carve([(400, m + 40), (180, m - 20), (62, m + 90), (70, H - 140), (190, H - 24), (330, H - 18), (430, H - 150), (420, 260), (280, 70), (110, 10)])], 490
    if ch == '0': return [carve([(260, H - 14), (150, H - 34), (58, H - 170), (56, 170), (170, 28), (310, 32), (420, 180), (420, H - 160), (310, H - 14), (150, H - 34)])], 478
    if ch == '.': return [poly([(10, 96), (100, 112), (112, 10), (24, -10)])], 120
    if ch == ',': return [poly([(10, 96), (104, 112), (100, 0), (20, -120), (40, 0)])], 120
    if ch == '\u00b7': return [poly([(10, m + 40), (90, m + 54), (100, m - 38), (22, m - 54)])], 110
    if ch == ':': return letter('.', H)[0] + [poly([(10, 406), (100, 422), (112, 320), (24, 300)])], 120
    if ch == '!': return letter('.', H)[0] + [poly([(-4, CAP), (112, CAP + 24), (120, CAP - 20), (84, 190), (40, 180)])], 124
    if ch == '?': return [carve([(40, H - 130), (120, H - 24), (290, H - 14), (380, H - 120), (360, m + 70), (220, m - 40), (220, 180)]), poly([(166, 96), (256, 112), (268, 10), (180, -10)])], 420
    if ch in "'\u2019": return [poly([(6, CAP + 10), (104, CAP + 28), (84, CAP - 130), (40, CAP - 210), (44, CAP - 110)])], 110
    if ch in '-\u2013': return [heng(20, 280, m - 40)], 300
    if ch == '+': return [heng(20, 400, m - 30), shu(212, m - 220, m + 150, .74)], 420
    if ch == '&': return [carve([(400, m - 60), (300, 60), (150, 26), (50, 130), (90, 270), (300, m + 130), (300, H - 60), (200, H - 14), (120, H - 110), (150, m + 60)]), na((150, m + 70), (500, 0))], 510
    if ch == '/': return [blade((330, H + 20), (20, -30), 84, 70)], 350
    if ch == '%': return [blade((480, H + 10), (110, -10), 70, 56), carve([(120, H - 10), (36, H - 90), (40, m + 110), (130, m + 60), (220, m + 120), (222, H - 80), (120, H - 10), (36, H - 90)], .74), carve([(480, m - 60), (390, m - 130), (394, 80), (480, 20), (572, 80), (576, m - 130), (480, m - 60), (390, m - 130)], .74)], 620

def build(ch, H, seed):
    strokes, width = letter(ch, H)
    shape = unary_union(strokes).buffer(-2).buffer(2, join_style=2).simplify(2)
    rnd = random.Random(seed)
    rings = []
    for g in getattr(shape, 'geoms', [shape]):
        g = orient(g, -1)
        for ring in [g.exterior, *g.interiors]:
            if Polygon(ring).area < 260: continue
            rings.append([(round(x + rnd.uniform(-ROUGH, ROUGH)) + GAP, round(y + rnd.uniform(-ROUGH, ROUGH))) for x, y in ring.coords[:-1]])
    return rings, round(width + GAP * 2)

CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:!?\'\u2019-\u2013+&/%\u00b7'
glyphs, cmap, widths = {}, {}, {}
for i, ch in enumerate(CHARS):
    name = 'u%04X' % ord(ch)
    glyphs[name], widths[name] = build(ch, CAP, i); cmap[ord(ch)] = name
    if ch.isalpha():
        low = 'u%04X' % ord(ch.lower())
        glyphs[low], widths[low] = build(ch, CAP * SMALL, i + 100); cmap[ord(ch.lower())] = low
glyphs['space'], widths['space'] = [], 260; cmap[32] = cmap[160] = 'space'
glyphs['.notdef'], widths['.notdef'] = [], 400

order = ['.notdef', 'space'] + sorted(k for k in glyphs if k[0] == 'u')
def outline(rings):
    pen = TTGlyphPen(None)
    for r in rings:
        pen.moveTo(r[0]); [pen.lineTo(p) for p in r[1:]]; pen.closePath()
    return pen.glyph()
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap)
fb.setupGlyf({k: outline(glyphs[k]) for k in order})
fb.setupHorizontalMetrics({k: (widths[k], min([x for r in glyphs[k] for x, _ in r], default=0)) for k in order})
fb.setupHorizontalHeader(ascent=860, descent=-200)
fb.setupNameTable({'familyName': 'Wukong Wei', 'styleName': 'Regular', 'copyright': "Drawn for Wukong's Vow"})
fb.setupOS2(sTypoAscender=860, sTypoDescender=-200, usWinAscent=900, usWinDescent=220, sCapHeight=CAP, sxHeight=round(CAP * SMALL))
fb.setupPost()
fb.font.flavor = 'woff2'
fb.save(os.path.join(here, 'fonts', 'wukong-wei.woff2'))
print('fonts/wukong-wei.woff2', os.path.getsize(os.path.join(here, 'fonts', 'wukong-wei.woff2')), 'bytes', len(order), 'glyphs')
