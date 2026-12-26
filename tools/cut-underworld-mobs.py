"""Cuts the Underworld's fighters (ghost soldier, White and Black Summoner, Ox-Head, Horse-Face) and their three talk portraits.
Usage: python3 -I tools/cut-underworld-mobs.py folder-with-the-sheets   (wukong/underworld/art-src in the project files)
Two painted sheets each, 4 by 3 poses on magenta: mob-NAME.jpg (the main poses) and mob-NAME-2.jpg (the poses between them).
Writes art/mob-ghost.webp, mob-white.webp, mob-black.webp, mob-ox.webp (cells CELL, feet on FOOT) and underworld-faces.webp.
Rows of a finished sheet: 0 stand, wind-up, strike, hit; 1 raise, slam or reach, beaten, gone; 2 to 4 the poses between;
5 and 6 the walk in eight steps (the ghost has only row 5, four drifting pictures).
Horse-Face has one sheet, mob-horse.jpg (Hayden's own design): rows 0 and 1 as above (a sweep for the slam, a leap in the third place),
2 the painted walk poses, the first is his guard, 3 and 4 the walk in eight steps. Clips are in underworld-mobs.js.
The Registrar (Hayden's drawing, two sheets): the order of his pictures is ORDER near the end, then the walk in eight steps.
WALK TUNING: STRIDE dots from the middle to a foot at its furthest, LIFT how high a foot swings, SWAY of the cloth, BOB of the body.
The walk is made here, not painted: one painted lower leg is swung under the robe, the other leg is the same one, darker."""
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw

SRC = sys.argv[1]
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
CELL, FOOT = (440, 330), (205, 306)
MARKS = {'ghost': 60, 'white': 60, 'black': 60, 'ox': 60, 'horse': 60, 'registrar': 60}     # small loose strokes under this many dots (surprise lines) go


def key(a):
    back = np.median(a[4:12, 20:1160].reshape(-1, 3), 0)
    pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    full = min(back[0], back[2]) - back[1]
    alpha = np.clip(1 - (pink - full * .1) / (full * .8), 0, 1)
    alpha[alpha < .1] = 0
    rgb = np.clip((a - back * (1 - alpha[..., None])) / np.maximum(alpha, .1)[..., None], 0, 255)
    spill = np.maximum(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0)      # what is left of the magenta
    rgb[..., 0] -= spill; rgb[..., 2] -= spill
    return np.dstack([rgb, alpha * 255])


def load(name):
    return np.asarray(Image.open(os.path.join(SRC, f'mob-{name}.jpg')).convert('RGB')).astype(np.float32)


BETWEEN = 1186 / 1085                                  # the second sheets were captured a little smaller
# The leg that is swung: its outline, heel and toe on the ground line, and the back leg's outline, which is only taken away. Whole-sheet dots.
WALK = {
    'robe': dict(leg=[(241, 597), (258, 596), (259, 606), (284, 606), (284, 637), (238, 637), (238, 612)], off=[(146, 598), (170, 603), (164, 609), (178, 624), (178, 638), (138, 638), (138, 606)],
                 heel=(246, 633), toe=(278, 622), top=(600, 609), up=34, STRIDE=46, LIFT=15, SWAY=5, BOB=4),
    'registrar': dict(leg=[(205, 600), (212, 598), (219, 596), (221, 591), (226, 594), (226, 610), (249, 618), (249, 637), (205, 632)], off=[(168, 596), (178, 598), (189, 600), (191, 630), (191, 638), (168, 638)],
                 heel=(209, 625), toe=(240, 629), top=(603, 611), up=32, STRIDE=38, LIFT=13, SWAY=4, BOB=4),
    'ox': dict(leg=[(236, 575), (233, 562), (235, 553), (246, 548), (257, 557), (266, 554), (270, 546), (277, 552), (277, 590), (308, 604), (310, 626), (254, 634), (236, 598)], off=[(134, 558), (146, 566), (165, 576), (180, 581), (166, 592), (150, 602), (147, 610), (154, 638), (104, 638), (104, 598), (128, 576)],
               heel=(256, 631), toe=(302, 620), top=(558, 566), up=30, STRIDE=62, LIFT=20, SWAY=4, BOB=6)}
STEPS, FINE = 8, 3
ROPE = [[(20, 0), (430, 0), (430, 150), (300, 150), (290, 84), (240, 75), (213, 90), (221, 152), (188, 152), (186, 118), (178, 102), (146, 106), (143, 137), (20, 150)],
        [(20, 140), (143, 130), (138, 166), (98, 202), (86, 240), (84, 262), (93, 300), (112, 335), (136, 353), (142, 358), (134, 380), (100, 380), (20, 260)]]     # the painted lasso: the game spins its own


def shape(size, polys):
    im = Image.new('L', size)
    for q in polys: ImageDraw.Draw(im).polygon(q, fill=255)
    return np.asarray(im) > 0


def cut(p, name, second):
    """Finds the twelve figures and puts each on its own cell. Returns them by row and column."""
    H, W = p.shape[:2]
    mark, n = ndimage.label(p[..., 3] > 60)
    size = ndimage.sum(np.ones_like(mark), mark, range(1, n + 1)); box = ndimage.find_objects(mark)
    big = [i for i in range(n) if size[i] > 5000]
    mids = {i: ((box[i][0].start + box[i][0].stop) / 2, (box[i][1].start + box[i][1].stop) / 2) for i in range(n)}
    slot = {}
    for i in big:
        k = (min(2, int(mids[i][0] * 3 / H)), min(3, int(mids[i][1] * 4 / W)))
        slot.setdefault(k, []).append(i)
    assert len(slot) == 12, (name, second, sorted(slot), len(big), [mids[i] for i in big])
    owner = {}
    _, (iy, ix) = ndimage.distance_transform_edt(~np.isin(mark, [i + 1 for i in big]), return_indices=True)
    for i in range(n):                                 # loose bits (flying rope, wisps, hat) go to the nearest figure
        if i in big or size[i] < MARKS[name]: continue
        y, x = mids[i]
        j = mark[iy[int(y), int(x)], ix[int(y), int(x)]] - 1
        if name in ('white', 'black') and not second:
            if .7 * W < x < .8 * W and y < H / 3: j = slot[(0, 2)][0]                # the thrown loop
        long = max(box[i][0].stop - box[i][0].start, box[i][1].stop - box[i][1].start)
        if name != 'registrar' and long ** 2 / size[i] > 4 and size[i] < 300 and (name != 'ghost' or second and y > .72 * H and x < .3 * W): continue  # thin surprise and swish strokes
        if name == 'registrar' and p[..., 1][mark == i + 1].mean() > 130: continue      # the loose pages: the game throws its own
        owner.setdefault(j, []).append(i)
    cells = {}
    for (r, c), ids in sorted(slot.items()):
        ids = ids + [k for i in ids for k in owner.get(i, [])]
        sel = np.isin(mark, [i + 1 for i in ids]); near = ndimage.binary_dilation(sel, iterations=3) & ((mark == 0) | sel)
        q = p.copy(); q[..., 3] *= near
        body = np.isin(mark, [i + 1 for i in slot[(r, c)]])
        ys, xs = np.nonzero(near); foot = np.nonzero(body.any(1))[0].max(); bx = np.percentile(np.nonzero(body)[1], 50)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        im = Image.fromarray(np.clip(q[y0:y1, x0:x1], 0, 255).astype(np.uint8), 'RGBA')
        px, py = int(round(FOOT[0] - (bx - x0))), int(round(FOOT[1] - (foot - y0)))
        px = min(max(px, 2), CELL[0] - im.width - 2)
        if py < 0 or im.width > CELL[0] - 4: print('  too big', name, r, c, im.size, py)
        cell = Image.new('RGBA', CELL); cell.paste(im, (px, max(py, 0))); cells[(r, c)] = cell
    return cells


def swing(f, k):
    """Where the heel is (dots ahead of the middle, dots off the ground) and how far the toes tip up, at f of the way round."""
    f %= 1; S, long = k['STRIDE'], np.hypot(k['toe'][0] - k['heel'][0], k['toe'][1] - k['heel'][1])
    tip = np.interp(f, [0, .08, .3, .5, .62, .9, 1], [18, 0, 0, -38, -50, 8, 18])
    ahead = S - 4 * S * f if f < .5 else None
    def toe_down(x, t): return x + long - long * np.cos(np.radians(t)), long * np.sin(np.radians(-t))       # turns over the toes
    if ahead is not None: return (*toe_down(ahead, tip), tip) if tip < 0 else (ahead, 0, tip)
    u = (f - .5) * 2; x0, y0 = toe_down(-S, -38); e = u * u * (3 - 2 * u)
    return x0 + (S - x0) * e, y0 * (1 - u) ** 2 + k['LIFT'] * np.sin(np.pi * u) ** 1.2, tip


def walk(cell, k):
    """Eight steps out of one painted stride: the cell of the second row's first picture."""
    size = cell.size; a = np.asarray(cell).astype(np.float32); at = lambda q: [(x, y - CELL[1]) for x, y in q]
    leg = a.copy(); leg[..., 3] *= shape(size, [at(k['leg'])])
    body = a.copy(); body[..., 3] *= ~shape(size, [at(k['leg']), at(k['off'])])
    torn = ndimage.binary_dilation(shape(size, [at(k['leg']), at(k['off'])]), iterations=2); body[torn, :3] *= .32          # a dark outline along the new hem
    lo, hi = (y - CELL[1] for y in k['top'])
    for n, y in enumerate(range(lo - 1, lo - 1 - k['up'], -1)): leg[y] = leg[lo + (hi - lo - 1 - n % (hi - lo))]      # more shin, hidden under the cloth
    big = lambda b: Image.fromarray(b.clip(0, 255).astype(np.uint8), 'RGBA').resize((size[0] * FINE, size[1] * FINE), Image.LANCZOS)
    leg, body = big(leg), big(body); hx, hy = k['heel'][0], k['heel'][1] - CELL[1]
    flat = np.degrees(np.arctan2(k['heel'][1] - k['toe'][1], k['toe'][0] - k['heel'][0])); mid, out = FOOT[0] - 12, []
    dark = Image.merge('RGBA', [c.point(lambda v: int(v * .74)) for c in leg.split()[:3]] + [leg.split()[3]])
    for s in range(STEPS):
        pic = Image.new('RGBA', leg.size); f = s / STEPS
        for img, ph in ((dark, f + .5), (leg, f)):
            x, up, tip = swing(ph, k)
            pic.alpha_composite(img.rotate(tip - flat, Image.BICUBIC, center=(hx * FINE, hy * FINE), translate=((mid + x - 14 - hx) * FINE, (FOOT[1] - 1 - up - hy) * FINE)))
        rise = k['BOB'] * (.5 - .5 * np.cos(4 * np.pi * f)); b = np.asarray(body); lean = np.zeros_like(b); H = b.shape[0]
        for y in range(H):                             # the cloth swings after the legs, most at the hem
            low = np.clip((y / FINE - 170) / 130, 0, 1) ** 1.6
            lean[y] = np.roll(b[y], int(round(k['SWAY'] * FINE * low * np.sin(2 * np.pi * f - .6))), 0)
        pic.alpha_composite(Image.fromarray(lean).transform(pic.size, Image.AFFINE, (1, 0, 0, 0, 1, (rise - 1) * FINE)))
        out.append(pic.resize(size, Image.LANCZOS))
    return out


# Horse-Face's legs show from the knee down, so each is cut in shin and hoof and bends at knee and ankle. Dots on his guard picture (one cell).
TROT = dict(hip=(203, 178), thigh=72, STRIDE=50, LIFT=16, SWAY=4, BOB=5, gone=[[(138, 244), (146, 233), (160, 246), (166, 250), (172, 262), (215, 264), (215, 330), (90, 330), (90, 264), (128, 262)], [(222, 250), (227, 240), (247, 240), (245, 252), (290, 264), (290, 330), (215, 330), (215, 262)]], thighs=[(226, 200), (252, 215), (253, 241), (226, 241)],
            near=dict(shin=[(146, 232), (152, 240), (156, 246), (156, 257), (148, 270), (143, 289), (124, 289), (122, 280), (134, 248)], hoof=[(125, 283), (143, 283), (144, 310), (116, 310), (118, 294)],
                      knee=(154, 241), ankle=(133, 285), heel=(121, 304), toe=(141, 304)),
            far=dict(shin=[(224, 239), (249, 239), (245, 250), (262, 276), (262, 287), (246, 289), (240, 276), (234, 284), (228, 266), (220, 262), (224, 252)], hoof=[(245, 280), (262, 280), (278, 298), (274, 304), (249, 304), (249, 290)],
                     knee=(236, 239), ankle=(253, 284), heel=(253, 299), toe=(274, 298)))


def trot(cell):
    """Eight steps for Horse-Face out of his guard picture: the feet move as in swing(), the knee follows from the length of the leg."""
    k, size, F = TROT, cell.size, FINE; a = np.asarray(cell).astype(np.float32)
    piece = lambda poly, dark: Image.fromarray(np.dstack([a[..., :3] * dark, a[..., 3] * shape(size, [poly])]).clip(0, 255).astype(np.uint8), 'RGBA').resize((size[0] * F, size[1] * F), Image.LANCZOS)
    legs = [(k['far'], .7, .5), (k['near'], 1, 0)]; art = [(piece(q['shin'], d), piece(q['hoof'], d)) for q, d, _ in legs]
    body = a.copy(); off = shape(size, k['gone']); body[..., 3] *= ~off
    under = shape(size, [k['thighs']]); body[under & (a[..., :3].max(-1) < 118), :3] *= .45                                # the painted thigh sinks into the shade of the skirt
    body[ndimage.binary_dilation(off, iterations=2), :3] *= .4
    body = np.asarray(Image.fromarray(body.clip(0, 255).astype(np.uint8), 'RGBA').resize((size[0] * F, size[1] * F), Image.LANCZOS)); out = []
    turn = lambda img, deg, frm, to: img.rotate(deg, Image.BICUBIC, center=(frm[0] * F, frm[1] * F), translate=((to[0] - frm[0]) * F, (to[1] - frm[1]) * F))
    way = lambda p, q: np.degrees(np.arctan2(p[1] - q[1], q[0] - p[0]))
    for s in range(STEPS):
        f = s / STEPS; pic = Image.new('RGBA', body.shape[1::-1]); rise = k['BOB'] * (.5 - .5 * np.cos(4 * np.pi * f)); hip = np.array([k['hip'][0], k['hip'][1] - rise])
        for (q, dark, ph), (shin, hoof) in zip(legs, art):
            x, up, tip = swing(f + ph, dict(k, heel=q['heel'], toe=q['toe'])); tip *= .8
            heel = np.array([hip[0] - 8 + x, FOOT[1] - 1 - up]); r = np.radians(tip); d = np.subtract(q['ankle'], q['heel'])
            ankle = heel + [d[0] * np.cos(r) + d[1] * np.sin(r), d[1] * np.cos(r) - d[0] * np.sin(r)]
            A, B = k['thigh'], np.hypot(*np.subtract(q['knee'], q['ankle'])); v = ankle - hip; L = min(np.hypot(*v), A + B - .5); v = v / np.hypot(*v)
            along = (A * A - B * B + L * L) / (2 * L); knee = hip + v * along + np.array([v[1], -v[0]]) * np.sqrt(max(0, A * A - along * along))
            g = ImageDraw.Draw(pic); n = np.array([-(knee - hip)[1], (knee - hip)[0]]) / np.hypot(*(knee - hip))
            for w, c in ((0, (28, 21, 18, 255)), (-2, tuple(int(v * dark * .8) for v in (72, 60, 50)) + (255,))):            # the thigh, mostly hidden by the skirt
                g.polygon([tuple(p * F) for p in (hip + n * (17 + w), knee + n * (11 + w), knee - n * (11 + w), hip - n * (17 + w))], fill=c)
                g.ellipse([*((knee - 11 - w) * F), *((knee + 11 + w) * F)], fill=c)
            pic.alpha_composite(turn(hoof, tip, q['ankle'], ankle)); pic.alpha_composite(turn(shin, way(knee, ankle) - way(q['knee'], q['ankle']), q['ankle'], ankle))
        lean = np.zeros_like(body)
        for y in range(len(body)): lean[y] = np.roll(body[y], int(round(k['SWAY'] * F * np.clip((y / F - 170) / 90, 0, 1) ** 1.6 * np.sin(2 * np.pi * f - .6))), 0)
        pic.alpha_composite(Image.fromarray(lean).transform(pic.size, Image.AFFINE, (1, 0, 0, 0, 1, (rise - 1) * F)))
        out.append(pic.resize(size, Image.LANCZOS))
    return out


def aside(cells):
    """The thrown loop and the falling hat are pieces of their own: both go to the spare cell (loop on the right, hat on the left)."""
    spare = Image.new('RGBA', CELL)
    loop = cells[2].crop((334, 60, 440, 190)); spare.paste(loop, (300, 60)); cells[2].paste((0, 0, 0, 0), (334, 60, 440, 190))
    a = np.asarray(cells[16]).copy(); hat = a.copy(); on = shape(CELL, [[(148, 28), (172, 28), (205, 42), (222, 60), (219, 68), (204, 83), (196, 84), (150, 62)]])
    hat[..., 3] *= on; a[..., 3] *= ~on
    h = Image.fromarray(hat); h = h.crop(h.getbbox()); spare.paste(h, (120 - h.width // 2, 120 - h.height // 2)); cells[16] = Image.fromarray(a); cells[14] = spare


def plant(cells):
    """How far each picture moves right so the back foot stays on its spot: SHIFT in underworld-mobs.js."""
    left = []
    for c in cells:
        a = np.asarray(c)[..., 3] > 120; rows = np.nonzero(a.any(1))[0]; low = rows.max() if len(rows) else 0
        left.append(int(np.nonzero(a[max(0, low - 12):low + 1].any(0))[0].min()) if len(rows) else 0)
    return [left[0] - v for v in left]


def paper(p):                                          # the hats came out mustard: back to old paper
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    yellow = np.clip(((r + g) / 2 - b - 34) / 30, 0, 1)
    p[..., 2] = b + yellow * (((r + g) / 2 - 26) - b) * .9
    p[..., 0] -= yellow * 10


for name in ('ghost', 'white', 'black', 'ox'):
    a = load(name)[:884, :1186]
    p = key(a); p[:3] = p[-4:] = 0; p[:, :2] = 0; p[:, -4:] = 0; p[:10, :10, 3] = p[:10, -14:, 3] = p[-10:, :10, 3] = p[-10:, -14:, 3] = 0
    if name == 'white': paper(p)
    if name in ('white', 'black'):
        p[301:303, :, 3] = 0                           # shoes and hats almost touch between the first two rows
        p[..., 3] *= ~shape((p.shape[1], p.shape[0]), [[(x / 2 + 330, y / 2) for x, y in q] for q in ROPE])
    main = cut(p, name, False)
    im = Image.open(os.path.join(SRC, f'mob-{name}-2.jpg')).convert('RGB'); im = im.resize((round(im.width * BETWEEN), round(im.height * BETWEEN)), Image.LANCZOS)
    p = key(np.asarray(im).astype(np.float32)); p[:3] = p[-3:] = 0; p[:, :3] = p[:, -3:] = 0
    for y in (slice(0, 16), slice(-16, None)):
        for x in (slice(0, 16), slice(-16, None)): p[y, x, 3] = 0
    if name == 'white': paper(p)
    if name == 'black':                                # hands and faces as grey as on the first sheet
        r, g, b = p[..., 0], p[..., 1], p[..., 2]; skin = np.clip((g - 60) / 40, 0, 1)[..., None] * .75
        skin = np.maximum(skin, .42 + .4 * (b > r)[..., None])                     # the second sheet came out browner, its chain bluer
        p[..., :3] = p[..., :3] * (1 - skin) + p[..., :3].mean(-1, keepdims=True) * skin
    if name in ('white', 'black'):
        p[579:582, :, 3] = 0                           # the same between the last two rows
        p[:300, 1118:, 3] = 0                          # the hauled rope: the game draws it from his hands
    more = cut(p, name, True)
    steps = [main[(1, c)] for c in range(4)] if name == 'ghost' else walk(main[(1, 0)], WALK['ox' if name == 'ox' else 'robe'])
    cells = [main[(0, c)] for c in range(4)] + [main[(2, c)] for c in range(4)] + [more[(r, c)] for r in range(3) for c in range(4)] + steps
    if name in ('white', 'black'): aside(cells)
    if name != 'ghost': print('SHIFT', name, plant(cells[:20]))
    out = Image.new('RGBA', (CELL[0] * 4, CELL[1] * (len(cells) // 4)))
    for i, cell in enumerate(cells): out.paste(cell, (i % 4 * CELL[0], i // 4 * CELL[1]))
    out.save(os.path.join(ART, f'mob-{name}.webp'), quality=88, method=6)
    print(name, out.size)

im = Image.open(os.path.join(SRC, 'mob-horse.jpg')).convert('RGB'); im = im.resize((round(im.width * .7), round(im.height * .7)), Image.LANCZOS)
p = key(np.asarray(im).astype(np.float32)); p[:3] = p[-9:] = 0      # the bottom edge of the painting has scraps of a fourth row
main = cut(p, 'horse', False)
leap = Image.new('RGBA', CELL); leap.paste(main[(2, 2)], (0, -26)); main[(2, 2)] = leap                  # both hooves off the ground
cells = [main[(r, c)] for r in (0, 2, 1) for c in range(4)] + trot(main[(1, 0)])
print('SHIFT horse', plant(cells[:12]))
out = Image.new('RGBA', (CELL[0] * 4, CELL[1] * 5))
for i, cell in enumerate(cells): out.paste(cell, (i % 4 * CELL[0], i // 4 * CELL[1]))
out.save(os.path.join(ART, 'mob-horse.webp'), quality=88, method=6)

# The Registrar: (sheet, row, column) of each picture. 0 to 3 stand, write, brush off the page, brush in front; 4 to 7 brush raised, stab, wind-up, sweep;
# 8 to 11 pages before and after the throw, book shut, calm step; 12 to 15 the run (land, pass, stride, looking back); 16 to 19 hit, falling, kneeling, push-off.
ORDER = [(0, 0, 0), (1, 0, 0), (1, 0, 1), (1, 0, 2), (0, 0, 2), (0, 0, 3), (1, 0, 3), (0, 2, 0), (1, 2, 1), (0, 2, 1), (1, 2, 3), (1, 2, 0), (1, 1, 2), (0, 1, 3), (0, 1, 1), (1, 1, 3), (0, 2, 2), (1, 2, 2), (0, 2, 3), (0, 1, 2)]
both = []
for n in ('registrar', 'registrar-2'):
    p = key(load(n)[16:820, 50:1127]); p[:3] = p[-3:] = 0; p[:, :3] = p[:, -3:] = 0
    for y in (slice(0, 16), slice(-16, None)):
        for x in (slice(0, 16), slice(-16, None)): p[y, x, 3] = 0
    if n == 'registrar-2': p[..., 3] *= ~shape((p.shape[1], p.shape[0]), [[(812, 92), (820, 74), (898, 58), (898, 71), (836, 80), (820, 92)]])                                      # two swish strokes over his shoulder
    light = np.clip((p[..., 1] - 130) / 50, 0, 1)[..., None] * .7                        # paper and skin came out pink
    p[..., :3] = p[..., :3] * (1 - light) + p[..., 1:2] * np.array([1.05, 1, .9]) * light
    both.append(cut(p, 'registrar', True))
cells = [both[s][(r, c)] for s, r, c in ORDER]; cells += walk(both[0][(0, 0)], WALK['registrar'])
print('SHIFT registrar', plant(cells[:20]))
out = Image.new('RGBA', (CELL[0] * 4, CELL[1] * 7))
for i, cell in enumerate(cells): out.paste(cell, (i % 4 * CELL[0], i // 4 * CELL[1]))
out.save(os.path.join(ART, 'mob-registrar.webp'), quality=88, method=6); print('registrar', out.size)

# Horse-Face's talk face, art/horse-face.webp: the bust on the right of Hayden's design (art-src/horse-face-painted.png).
im = np.asarray(Image.open(os.path.join(SRC, 'horse-face-painted.png')).convert('RGB'))[20:872, 440:1140].astype(np.float32)
im[:420, :87] = im[:512, :60] = (255, 0, 255)                                                                                             # the spear of the figure beside it
r, gr, b = im[..., 0], im[..., 1], im[..., 2]; pink = np.clip((np.minimum(r, b) - gr) / 255, 0, 1); al = np.clip(1 - pink * 1.25, 0, 1); al[al < .12] = 0
rgb = np.clip((im - np.array([255, 0, 255.]) * (1 - al[..., None])) / np.maximum(al[..., None], .15), 0, 255)
over = np.maximum(0, np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] - 12); rgb[..., 0] -= over; rgb[..., 2] -= over      # no pink rims
al *= np.clip((im.shape[0] - np.arange(im.shape[0])) / 90, 0, 1)[:, None]                                                  # the bust fades out below, like the others
out = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA'); out = out.resize((round(out.width * 470 / out.height), 470), Image.LANCZOS)
out.save(os.path.join(ART, 'horse-face.webp'), quality=88, method=6); print('horse-face', out.size)

a = load('faces')[54:862, 47:1130]; p = key(a); p[:3] = p[-3:] = 0; p[:, :3] = p[:, -3:] = 0
p[:12, :12, 3] = p[:12, -12:, 3] = p[-12:, :12, 3] = p[-12:, -12:, 3] = 0
W = [(0, 366), (370, 716)]; bottom = [520, 560]   # cut at the waist, above the rope's loop
ox = key(load('ox-face')[54:862, 47:1130]); W.append((0, 555)); bottom.append(500)   # Ox-Head: top half of the big standing figure on his own sheet
ox[:3] = 0; ox[:, :3] = 0; ox[:12, :12, 3] = 0
out = Image.new('RGBA', (1500, 440)); at = [200, 560, 1100]
for i, ((x0, x1), low) in enumerate(zip(W, bottom)):
    q = (ox if i == 2 else p)[:low, x0:x1].copy(); fade = np.clip((low - np.arange(low)) / 46, 0, 1); q[..., 3] *= fade[:, None]
    im = Image.fromarray(np.clip(q, 0, 255).astype(np.uint8), 'RGBA'); im = im.crop(im.getbbox())
    im = im.resize((round(im.width * 430 / im.height), 430), Image.LANCZOS); print('face', i, at[i] - im.width // 2, im.size)
    out.paste(im, (at[i] - im.width // 2, 10))
out.save(os.path.join(ART, 'underworld-faces.webp'), quality=88, method=6)
