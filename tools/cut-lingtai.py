"""Builds the Mount Lingtai map art from the Google Flow sheets.
Usage: python3 -I tools/cut-lingtai.py folder-with-the-sheets   (Hayden's copy: wukong/lingtai/art-src in the project files)
Writes art/lingtai-ground-ROW-COLUMN.webp (the painted floor in pieces of 600 map steps), art/lingtai-props.webp and
art/lingtai-people.webp, and prints the boxes for `BOX` in lingtai.js. Needs numpy, scipy and opencv.
All places below are in map steps, the same numbers as LINGTAI PLACES in lingtai.js."""
import os, sys
import cv2
import numpy as np
from scipy import ndimage
from PIL import Image

SRC = sys.argv[1]
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
S = 1.5                                  # picture dots per map step
W, H = 1800, 3380                        # size of the map in steps
BAND = 764                               # height of one painting
PIECE = 600
MIST = np.array([233, 238, 232], np.float32)
SUMMIT, TERRACE, YARD, FOREST = 40, 774, 1538, 2440      # top of each painting; each runs 30 steps under the next
SOFT, LIGHT = .80, 1.05                  # colour strength and brightness Hayden chose ("in between")


def load(name):
    return np.asarray(Image.open(os.path.join(SRC, name + '.jpg')).convert('RGB')).astype(np.float32)


def tone(a, soft=SOFT, light=LIGHT):
    grey = a @ np.array([.299, .587, .114], np.float32)
    return np.clip((grey[..., None] + (a - grey[..., None]) * soft) * light, 0, 255)


def key(a):
    """Takes the pink out: colours, and how solid each dot is."""
    back = np.median(a[12:40, 30:200].reshape(-1, 3), 0)
    pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    full = min(back[0], back[2]) - back[1]
    alpha = np.clip(1 - (pink - full * .14) / (full * .55), 0, 1)
    alpha[alpha < .15] = 0
    rgb = np.clip((a - back * (1 - alpha[..., None])) / np.maximum(alpha, .05)[..., None], 0, 255)
    spill = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, None) * (ndimage.minimum_filter(alpha, 9) < .98)
    rgb[..., 0] -= spill
    rgb[..., 2] -= spill
    return rgb, alpha


SHEETS = {}


def cut(sheet, x0, y0, x1, y1):
    """One thing off a sheet. The box is in the 1162 by 493 view of it; only what is joined to the biggest shape stays."""
    if sheet not in SHEETS:
        SHEETS[sheet] = key(load(sheet))
        if sheet in ('props', 'people', 'pupil', 'faces'):      # nothing on these is purple, so any purple left is the background
            c, al = SHEETS[sheet]
            extra = np.clip(np.minimum(c[..., 0], c[..., 2]) - c[..., 1], 0, None)
            c[..., 0] -= extra * .8
            c[..., 2] -= extra
            al[:] = np.clip((al - .3) / .6, 0, 1)
        if sheet == 'buildings':                                # the kitchen's smoke is left out
            k = SHEETS[sheet][1].shape[1] / 1162
            SHEETS[sheet][1][round(236 * k):round(290 * k), round(312 * k):round(375 * k)] = 0
    rgb, alpha = SHEETS[sheet]
    k = rgb.shape[1] / 1162
    a, b, c, d = [round(v * k) for v in (y0, y1, x0, x1)]
    al, co = alpha[a:b, c:d].copy(), tone(rgb[a:b, c:d], .86, 1.03)
    lab, n = ndimage.label(ndimage.binary_dilation(al > .3, iterations=max(2, round(3 * k))))
    size = ndimage.sum(al > .5, lab, np.arange(1, n + 1))
    al[~np.isin(lab, 1 + np.flatnonzero(size > size.max() * .03))] = 0
    ys, xs = np.nonzero(al > .3)
    box = slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)
    return np.dstack([co[box], al[box] * 255])


def size(im, w=None, h=None):
    """Resize without dark or pink edges."""
    k = w / im.shape[1] if w else h / im.shape[0]
    to = (max(1, round(im.shape[1] * k)), max(1, round(im.shape[0] * k)))
    p = im.astype(np.float32).copy()
    p[..., :3] *= p[..., 3:] / 255
    p = cv2.resize(p, to, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
    al = np.clip(p[..., 3:], 0, 255)
    return np.dstack([np.clip(p[..., :3] * 255 / np.maximum(al, 1), 0, 255), al])


def lay(page, im, x, y, strength=1):
    """Paste a cut-out with its top left corner at x, y (in dots)."""
    x, y = round(x), round(y)
    a, b, c, d = max(0, y), min(page.shape[0], y + im.shape[0]), max(0, x), min(page.shape[1], x + im.shape[1])
    part = im[a - y:b - y, c - x:d - x]
    al = part[..., 3:] / 255 * strength
    page[a:b, c:d] = page[a:b, c:d] * (1 - al) + part[..., :3] * al


def straighten(im, top, bottom, w0, w1, h):
    """Turns a path painted narrower at the far end into one with the two widths asked for."""
    hh, ww = im.shape[:2]
    p = im.copy()
    p[..., :3] *= p[..., 3:] / 255
    a = np.float32([[top[0], 0], [top[1], 0], [bottom[1], hh], [bottom[0], hh]])
    b = np.float32([[(w1 - w0) / 2 + 20, 0], [(w1 + w0) / 2 + 20, 0], [w1 + 20, h], [20, h]])
    p = cv2.warpPerspective(p, cv2.getPerspectiveTransform(a, b), (round(w1 + 40), round(h)), flags=cv2.INTER_AREA)
    al = np.clip(p[..., 3:], 0, 255)
    return np.dstack([np.clip(p[..., :3] * 255 / np.maximum(al, 1), 0, 255), al])


# The floor ----------------------------------------------------------------------------------------------------------
s = lambda v: round(v * S)
page = np.zeros((s(H), s(W), 3), np.float32) + MIST
floors = {n: tone(cv2.resize(load(n), (s(W), s(BAND)), interpolation=cv2.INTER_AREA)) for n in ('summit', 'terrace', 'yard', 'forest')}


def band(name, y, top=0, bottom=BAND, blend=30):
    """Lays rows top to bottom of a painting at height y, its first rows fading in over what is there."""
    p = floors[name][s(top):s(bottom)]
    fade = np.clip(np.arange(len(p)) / s(blend), 0, 1)[:, None, None] if blend else 1
    page[s(y):s(y) + len(p)] = page[s(y):s(y) + len(p)] * (1 - fade) + p * fade


band('summit', SUMMIT, blend=0)
band('terrace', TERRACE)
band('yard', YARD)
band('terrace', YARD + 734, 650)          # two more bits of plain path, so the Moon Gate has room
band('terrace', YARD + 818, 650)
band('forest', FOREST)
floors['forest'] = floors['forest'][:, ::-1]
band('forest', FOREST + 734, 556, 762)


# The path from the sleeping hall up to the right-hand stairs and on to the terrace is a copy of the middle path.
strip = page[s(TERRACE + 640):s(TERRACE + 755), s(842):s(962)].copy()


def road(x, y0, y1):
    """A piece of upright stone path with its middle at x."""
    h, n = s(y1 - y0), len(strip)
    long = np.concatenate([strip if i % 2 == 0 else strip[::-1] for i in range(h // n + 2)])[:h]
    m = np.zeros(long.shape[:2], np.float32)
    m[s(3):-s(3), s(9):-s(9)] = 1
    m = cv2.GaussianBlur(m, (0, 0), s(3))[..., None]
    t = page[s(y0):s(y0) + h, s(x) - long.shape[1] // 2:s(x) - long.shape[1] // 2 + long.shape[1]]
    t[:] = t * (1 - m) + long * m


SIDE = 1352                              # middle of the right-hand stairs
road(SIDE, TERRACE + 410, TERRACE + 740)
road(SIDE, YARD + 20, YARD + 352)

# Cliffs, with the stairs cut into them ------------------------------------------------------------------------------
rock = cut('cliffs', 60, 35, 1105, 195)
rock = size(rock, h=s(128))
rock = rock[:, s(26):-s(30)]


def cliff(foot, h=112, gaps=(), flip=False):
    """A rock wall across the whole map standing on `foot`. gaps = (middle, half width) of the ways through it."""
    r = size(rock, h=s(h + 14))
    if flip:
        r = r[:, ::-1]
    line = np.concatenate([r, r[:, ::-1], r], 1)[:, :s(W)]
    n = line.shape[1]
    for mid, half in gaps:
        line[:, s(mid - half):s(mid + half), 3] = 0
    top = s(foot) - line.shape[0] + s(6)
    shade = np.zeros((s(46), n, 4), np.float32)          # its shadow on the ground in front
    shade[..., :3] = (38, 50, 44)
    shade[..., 3] = (np.linspace(105, 0, s(46)) ** 1.0)[:, None]
    for mid, half in gaps:
        shade[:, s(mid - half):s(mid + half), 3] = 0
    lay(page, shade, 0, s(foot) - s(4))
    lay(page, line, 0, top)


# Stairs that plainly go up. The painted flight has 18 thin steps between two dark inner walls: squeezed to the size
# of a cliff that read as a way down (Hayden spotted it). So only its lowest three steps are used, the ones that show a
# light top and a dark front, stacked eight high. The rails are as wide as the stone kerbs of the path and run straight on from them.
raw = tone(load('cliffs'))
STEPS = 8
TREADS = [(1073, 1090, 1120, 897, 1268), (1120, 1141, 1173, 885, 1282), (1173, 1197, 1227, 872, 1294)]    # top, edge, foot, left, right


def quad(src, to, w, h):
    m = cv2.getPerspectiveTransform(np.float32(src), np.float32(to))
    return cv2.warpPerspective(raw, m, (w, h), flags=cv2.INTER_AREA), cv2.warpPerspective(np.ones(raw.shape[:2], np.float32), m, (w, h))


def flight(w0, w1, h, z=3):
    """Drawn z times too big, then shrunk. w0 and w1 are the widths at the top and at the foot, in dots."""
    w0, w1, h = w0 * z, w1 * z, h * z
    rail, post = round(10.5 * S) * z, s(14) * z
    W2, H2 = w1 + 2 * post, h + s(10) * z
    out = np.zeros((H2, W2, 4), np.float32)
    half = lambda y: (w0 + (w1 - w0) * y / h) / 2

    def put(im, box, light=1.0):                     # box = the four corners it fills
        mask = np.zeros((H2, W2), np.uint8)
        cv2.fillConvexPoly(mask, np.int32(np.round(box)), 255, cv2.LINE_AA)
        m = mask[..., None] / 255.
        out[..., :3] = out[..., :3] * (1 - m) + np.clip(im * light, 0, 255) * m
        out[..., 3:] = np.maximum(out[..., 3:], m * 255)

    def line(p, q, w):
        cv2.line(out, tuple(int(round(v)) for v in p), tuple(int(round(v)) for v in q), (44, 38, 36, 255), round(w * z), cv2.LINE_AA)

    mid = W2 / 2
    for i in range(STEPS):
        top, edge, foot, l, r = TREADS[(i * 2 + 1) % 3]
        if i % 2:
            l, r = r, l
        y0, y2 = h * i / STEPS, h * (i + 1) / STEPS
        y1 = y0 + (y2 - y0) * .46                    # the light top of the step, then its dark front
        up = 1 - i / (STEPS - 1)                     # the higher, the more light
        for a, b, c, d, light in ((top + 2, edge - 1, y0, y1, .95 + .09 * up), (edge + 2, foot - 2, y1, y2, .80 + .10 * up)):
            box = [[mid - half(c), c], [mid + half(c), c], [mid + half(d), d], [mid - half(d), d]]
            put(quad([[l, a], [r, a], [r, b], [l, b]], box, W2, H2)[0], box, light)
        line((mid - half(y1), y1), (mid + half(y1), y1), .9)
        line((mid - half(y2), y2), (mid + half(y2), y2), 1.3)
    warm = np.array([.96, .90, .86], np.float32)     # the kerbs are warmer than the steps
    for side in (-1, 1):                             # the rails: the light top face, then the front end at the foot
        x0, x1, foot = mid + side * half(0), mid + side * half(h), h - s(12) * z
        box = [[x0, 0], [x0 + side * rail, 0], [x1 + side * rail, foot], [x1, foot]]
        put(quad([[962, 700], [936, 700], [822, 1074], [862, 1074]], box, W2, H2)[0], box, .97 * warm)
        end = [[x1, foot], [x1 + side * rail, foot], [x1 + side * rail, h], [x1, h]]
        put(quad([[846, 1115], [797, 1115], [799, 1200], [848, 1200]], end, W2, H2)[0], end, .9 * warm)
        for k in (0, 1):
            line((box[k][0], 0), (box[k][0], h), 1.2)
        line(end[0], end[1], 1.2)
        line(end[3], end[2], 1.3)
    al = out[..., 3:] / 255
    small = lambda v: cv2.resize(v, (W2 // z, H2 // z), interpolation=cv2.INTER_AREA)
    a = small(al)
    c = small(out[..., :3] * al)
    a = a[..., None] if a.ndim == 2 else a
    return np.dstack([np.clip(c / np.maximum(a, .004), 0, 255), a * 255])


def stairs(x, foot, h=128):
    f = flight(s(77), s(77), s(h))
    dark = np.zeros((s(26), f.shape[1], 4), np.float32)      # its shadow on the path
    dark[..., :3] = (38, 44, 44)
    dark[..., 3] = np.linspace(120, 0, s(26))[:, None]
    y = s(foot) - s(h) + s(4)
    dark[:, :s(4)] = dark[:, -s(4):] = 0
    lay(page, dark, s(x) - f.shape[1] / 2, y + s(h) - s(1))
    lay(page, f, s(x) - f.shape[1] / 2, y)


BACK, FRONT, MOON = 796, 1572, 2438      # where the three cliffs touch the ground
cliff(BACK, gaps=[(900, 49)])
stairs(900, BACK + 6)
cliff(FRONT, gaps=[(900, 49), (SIDE, 49)], flip=True)
stairs(900.7, FRONT + 6)
stairs(SIDE - .5, FRONT + 6)
cliff(MOON, 118, gaps=[(902, 70)])

# The stone bridge over the gorge
arch = cut('cliffs', 928, 230, 1155, 472)
deck = straighten(arch, (.318 * arch.shape[1], .682 * arch.shape[1]), (0, arch.shape[1]), s(118), s(142), s(262))
lay(page, deck, s(902) - deck.shape[1] / 2, s(FOREST + 26))

# Mist all round the mountain, so the map never ends in a straight cut
yy, xx = np.mgrid[0:s(H), 0:s(W)].astype(np.float32) / S
rng = np.random.default_rng(8)
puff = cv2.GaussianBlur(cv2.resize(rng.random((38, 20)).astype(np.float32), (s(W), s(H)), interpolation=cv2.INTER_CUBIC), (0, 0), 20)
puff = (puff - puff.min()) / (puff.max() - puff.min())
edge = np.minimum(np.minimum(xx, W - xx), np.minimum(yy * 1.0, H - yy))
m = np.clip(1 - (edge - 22 - puff * 95) / 95, 0, 1)
m = m * m * (3 - 2 * m)
m = m[..., None]
page = page * (1 - m) + MIST * m

for r in range(0, -(-H // PIECE)):
    for q in range(W // PIECE):
        a = page[s(r * PIECE):s((r + 1) * PIECE), s(q * PIECE):s((q + 1) * PIECE)]
        Image.fromarray(a.astype(np.uint8)).save(f'{ART}/lingtai-ground-{r}-{q}.webp', quality=80, method=6)
Image.fromarray(page.astype(np.uint8)).resize((900, H // 2)).save('/tmp/lingtai-floor.jpg', quality=88)

# Buildings and props: name, sheet, box, height in map steps ----------------------------------------------------------
THINGS = [
    ('hall', 'buildings', (0, 5, 470, 252), 250), ('pagoda', 'buildings', (470, 0, 705, 252), 250),
    ('sleep', 'buildings', (740, 50, 1140, 250), 186), ('kitchen', 'buildings', (72, 285, 360, 485), 172),
    ('house', 'buildings', (460, 295, 732, 485), 190), ('hut', 'buildings', (820, 300, 1110, 485), 168),
    ('moongate', 'cliffs', (10, 215, 280, 470), 212), ('shut', 'cliffs', (512, 250, 716, 456), 158), ('open', 'cliffs', (722, 250, 925, 456), 158),
    ('dummy', 'props', (100, 15, 200, 195), 82), ('rack', 'props', (300, 8, 490, 195), 84), ('pine', 'props', (560, 4, 806, 206), 205),
    ('clock', 'props', (875, 12, 1050, 208), 128), ('table', 'props', (20, 214, 285, 325), 62), ('altar', 'props', (328, 200, 492, 328), 60),
    ('lantern', 'props', (570, 198, 655, 332), 62), ('well', 'props', (742, 192, 864, 336), 78), ('herbs', 'props', (912, 226, 1136, 328), 52),
    ('wall', 'props', (14, 362, 297, 480), 86), ('gate', 'props', (324, 340, 446, 482), 128), ('tree', 'props', (486, 305, 576, 487), 190),
    ('bamboo', 'props', (602, 332, 726, 484), 150), ('logs', 'props', (740, 374, 852, 482), 44), ('jars', 'props', (894, 388, 1150, 478), 40)]
PEOPLE = [
    ('stand', (70, 20, 170, 246), 68), ('cheer', (280, 20, 425, 246), 78), ('clap', (525, 8, 645, 248), 80), ('sweep', (735, 12, 908, 246), 80),
    ('doze', (938, 60, 1140, 240), 56), ('woodcutter', (55, 255, 205, 492), 80), ('master', (298, 250, 438, 490), 84), ('leaving', (530, 250, 636, 488), 82),
    ('teach', (720, 258, 905, 488), 72), ('bed', (922, 355, 1160, 465), 36)]


def pack(items, out, dots, width):
    page, x, y, line, boxes = [], 0, 0, 0, {}
    for name, im, h in sorted(items, key=lambda t: -t[2]):
        im = size(im, h=h * dots)
        if x + im.shape[1] > width:
            x, y, line = 0, y + line + 4, 0
        page.append((im, x, y))
        boxes[name] = [x, y, im.shape[1], im.shape[0], h]
        x, line = x + im.shape[1] + 4, max(line, im.shape[0])
    sheet = np.zeros((y + line, width, 4), np.float32)
    for im, x, y in page:
        sheet[y:y + im.shape[0], x:x + im.shape[1]] = im
    Image.fromarray(sheet.astype(np.uint8), 'RGBA').save(f'{ART}/{out}.webp', quality=86, method=6)
    print(out, sheet.shape, str(boxes).replace("'", '').replace(' ', ''))


def leafy(name, im):
    """Bamboo and trees photographed on pink keep a pink edge. Pull their greens back to green."""
    if name not in ('bamboo', 'tree', 'herbs', 'pine'):
        return im
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    if name == 'bamboo':
        im[..., 0], im[..., 2] = np.minimum(r, g), np.minimum(b, g * .75)
    else:
        green = g >= r * .9
        im[..., 0], im[..., 2] = np.where(green, np.minimum(r, g * .95), r), np.where(green, np.minimum(b, g * .8), b)
    return im


pack([(n, leafy(n, cut(sh, *b)), h) for n, sh, b, h in THINGS], 'lingtai-props', 1.8, 1800)
pack([(n, cut('people', *b), h) for n, b, h in PEOPLE], 'lingtai-people', 2.2, 1200)

# The top pupil's fight poses: 4 across, 3 down, feet on one line, with the middle of his body in the middle of each cell ---
CELL, FEET = (300, 256), 240
POSES = [('stand', (20, 12, 200, 262), 108, 255), ('low', (260, 12, 435, 262), 345, 255), ('step', (490, 12, 655, 262), 577, 252), ('back', (700, 18, 895, 262), 800, 255),
         ('palm', (925, 18, 1155, 262), 1040, 253), ('crouch', (22, 270, 215, 490), 120, 480), ('kick', (228, 256, 475, 450), 335, 470), ('sweep', (478, 290, 724, 484), 585, 473),
         ('knocked', (722, 266, 938, 492), 815, 486), ('kneel', (948, 290, 1126, 488), 1048, 478)]
cut('pupil', 20, 12, 200, 262)
sheet = np.zeros((CELL[1] * 3, CELL[0] * 4, 4), np.float32)
solid = SHEETS['pupil'][1]
view = solid.shape[1] / 1162
for i, (name, (x0, y0, x1, y1), mid, floor) in enumerate(POSES):
    im = cut('pupil', x0, y0, x1, y1)
    if view != 1:
        im = size(im, h=im.shape[0] / view)
    part = solid[round(y0 * view):round(y1 * view), round(x0 * view):round(x1 * view)] > .5
    part = ndimage.binary_opening(part, iterations=2)
    left, top = x0 + np.nonzero(part.any(0))[0][0] / view, y0 + np.nonzero(part.any(1))[0][0] / view
    cell = sheet[i // 4 * CELL[1]:(i // 4 + 1) * CELL[1], i % 4 * CELL[0]:(i % 4 + 1) * CELL[0]]
    lay(cell[..., :3], np.dstack([im[..., :3], np.where(im[..., 3:] > 0, 255, 0)]), CELL[0] / 2 + left - mid, FEET + top - floor)
    alpha = np.zeros(cell.shape[:2] + (3,), np.float32)
    lay(alpha, np.dstack([np.repeat(im[..., 3:], 3, 2), np.full(im.shape[:2] + (1,), 255, np.float32)]), CELL[0] / 2 + left - mid, FEET + top - floor)
    cell[..., 3] = alpha[..., 0]
Image.fromarray(sheet.astype(np.uint8), 'RGBA').save(f'{ART}/lingtai-pupil.webp', quality=88, method=6)

# His four portraits for the story scenes, side by side ----------------------------------------------------------------
pack([(n, cut('faces', *b), h) for n, b, h in [('proud', (10, 20, 280, 492), 440), ('shocked', (282, 20, 592, 492), 440), ('bruised', (592, 20, 852, 492), 441), ('bow', (852, 30, 1150, 492), 430)]],
     'lingtai-faces', 1, 1300)
