"""Builds the Dragon Palace map art from the Google Flow sheets.
Usage: python3 -I tools/cut-palace.py folder-with-the-sheets   (Hayden's copy: wukong/dragon-palace/art-src in the project files)
Writes art/palace-ground-ROW-COLUMN.webp (the painted sea floor in pieces of 600 map steps), art/palace-props.webp,
art/palace-people.webp, art/palace-faces.webp and art/mob-sea-serpent.webp, and prints the boxes for dragon-sea.js.
Needs numpy, scipy and opencv. Places are in map steps, the same numbers as PALACE PLACES in dragon-sea.js.
Boxes on the sheets are in dots of the sheets as saved (2251 by 954)."""
import os, sys
import cv2
import numpy as np
from scipy import ndimage
from PIL import Image

SRC = sys.argv[1]
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
S = 1.5                                  # picture dots per map step
W, H = 1800, 3860                        # size of the map in steps
PIECE, BAND = 600, 763                   # one piece of floor; height of one painting
DEEP = np.array([22, 62, 80], np.float32)    # the dark water round the edge
SOFT, LIGHT = .84, 1.03                  # colour strength and brightness
PATH = 900                               # middle of the main path
ROAD = 98                                # width of a path with its kerbs


def load(name):
    return np.asarray(Image.open(os.path.join(SRC, name + '.jpg')).convert('RGB')).astype(np.float32)


def tone(a, soft=SOFT, light=LIGHT):
    grey = a @ np.array([.299, .587, .114], np.float32)
    return np.clip((grey[..., None] + (a - grey[..., None]) * soft) * light, 0, 255)


def key(a):
    """Takes the pink out: colours, and how solid each dot is."""
    back = np.median(a[4:30, 20:2000].reshape(-1, 3), 0)
    pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    full = min(back[0], back[2]) - back[1]
    alpha = np.clip(1 - (pink - full * .14) / (full * .55), 0, 1)
    alpha[alpha < .15] = 0
    rgb = np.clip((a - back * (1 - alpha[..., None])) / np.maximum(alpha, .05)[..., None], 0, 255)
    spill = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, None) * (ndimage.minimum_filter(alpha, 13) < .98)
    rgb[..., 0] -= spill
    rgb[..., 2] -= spill
    return rgb, alpha


SHEETS = {}


def cut(sheet, x0, y0, x1, y1, keep=.03, clear=None):
    """One thing off a sheet. Only what is joined to the biggest shape stays. clear = a box inside it to leave out."""
    if sheet not in SHEETS:
        SHEETS[sheet] = key(load(sheet))
    rgb, alpha = SHEETS[sheet]
    al, co = alpha[y0:y1, x0:x1].copy(), tone(rgb[y0:y1, x0:x1], .9, 1.02)
    if clear:
        a, b, c, d = clear
        al[b - y0:d - y0, a - x0:c - x0] = 0
    lab, n = ndimage.label(ndimage.binary_dilation(al > .3, iterations=5))
    size_ = ndimage.sum(al > .5, lab, np.arange(1, n + 1))
    al[~np.isin(lab, 1 + np.flatnonzero(size_ > size_.max() * keep))] = 0
    ys, xs = np.nonzero(al > .3)
    box = slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)
    return np.dstack([co[box], al[box] * 255])


def size(im, w=None, h=None):
    """Resize without dark or pink edges. Give one of the two, or both to stretch."""
    k = w / im.shape[1] if w else h / im.shape[0]
    to = (round(w) if w and h else max(1, round(im.shape[1] * k)), round(h) if w and h else max(1, round(im.shape[0] * k)))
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


s = lambda v: round(v * S)
blur = lambda m, k: cv2.resize(cv2.GaussianBlur(cv2.resize(m, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), (0, 0), k / 4), (m.shape[1], m.shape[0]))


def shade(x0, y0, x1, y1, deep, spread, colour=(14, 44, 54)):
    """A soft shadow under a rectangle of steps."""
    g = spread * 3
    m = np.zeros((s(y1 - y0 + 2 * g), s(x1 - x0 + 2 * g)), np.float32)
    m[s(g):-s(g), s(g):-s(g)] = 1
    m = blur(m, s(spread)) * deep
    lay(page, np.dstack([np.full(m.shape + (3,), colour, np.float32), m * 255]), s(x0 - g), s(y0 - g))


# The floor ----------------------------------------------------------------------------------------------------------
page = np.zeros((s(H), s(W), 3), np.float32) + DEEP
floors = {n: tone(cv2.resize(load(n), (s(W), s(BAND)), interpolation=cv2.INTER_CUBIC)) for n in ('teal', 'sand', 'cave', 'trench')}
floors['sand'] *= np.array([.88, .925, .90], np.float32)      # sand seen through water
# the sand and the green water on the trench painting take the colours of the two big paintings
mean = lambda a: a.reshape(-1, 3).mean(0)
t, sand = floors['trench'], floors['sand']
low = np.clip((np.arange(len(t)) / S - 540) / 40, 0, 1)[:, None, None]
warm = np.clip((t[..., :1] - t[..., 2:]) / 60, 0, 1) * low
t[:] = t * (1 - warm) + np.clip((t - mean(t[s(640):s(740), s(560):s(1200)])) * .8 + mean(sand[:, s(560):s(1200)]), 0, 255) * warm


def band(name, y, top=0, bottom=BAND, blend=60, flip=False):
    """Lays rows top to bottom of a painting at height y, its first rows fading in over what is there."""
    p = floors[name][s(top):s(bottom)]
    p = p[:, ::-1] if flip else p
    fade = np.clip(np.arange(len(p)) / s(blend), 0, 1)[:, None, None] if blend else 1
    n = min(len(p), len(page) - s(y))
    page[s(y):s(y) + n] = page[s(y):s(y) + n] * (1 - (fade[:n] if blend else 1)) + p[:n] * (fade[:n] if blend else 1)


TOP, TRENCH = 40, 2052                   # where the treasury painting and the trench painting start
band('cave', TOP, blend=0)
band('teal', 790, blend=30)
band('teal', 1500, flip=True)
band('trench', TRENCH)
band('sand', 2770, 0, 763, 50)
band('sand', 3470, 60, 763, 60, True)


def clean(name, x0, y0, x1, y1, soft=34):
    """Bare floor over the painted plants, where a house, a path or a yard goes: the empty middle of the painting."""
    src = floors[name][:, s(600):s(1190)]
    h, w = s(y1 - y0), s(x1 - x0)
    src = np.concatenate([src, src[:, ::-1], src, src[:, ::-1]], 1)[:, :w]
    src = np.concatenate([src, src[::-1]], 0)[s(40):s(40) + h]
    m = np.zeros((h, w), np.float32)
    m[s(soft):-s(soft), s(soft):-s(soft)] = 1
    m = blur(m, s(soft * .45))
    lay(page, np.dstack([src, m * 255]), s(x0), s(y0))


clean('teal', 40, 820, 1760, 1600)
clean('teal', 30, 1610, 1770, 2060)
clean('sand', 40, 2790, 1760, 3240)
clean('sand', 60, 3200, 1500, 3850, 120)

# Stone: paths and yards ---------------------------------------------------------------------------------------------
stones = tone(load('floors'))
way = cv2.resize(stones[88:872, 1482:1730] * np.array([.87, .885, .83], np.float32), None, fx=s(ROAD) / 248, fy=s(ROAD) / 248, interpolation=cv2.INTER_AREA)
KERB = round(way.shape[1] * .165)


def run(n, x):
    """n dots of path, cut from a different place each time so the stones don't repeat side by side."""
    long = np.concatenate([way, way[::-1]] * 8)
    a = (x * 37) % len(way)
    return long[a:a + n]


PATHS = [                                # x0, y0, x1, y1: the middle line of each path
    (900, 800, 900, 905), (560, 905, 1240, 905), (560, 905, 560, 1448), (1240, 905, 1240, 1448), (250, 1448, 1572, 1448),
    (250, 1392, 250, 1448), (1572, 1392, 1572, 1448), (900, 1500, 900, 1540),
    (900, 1640, 900, 1700), (250, 1900, 500, 1900), (1300, 1900, 1612, 1900), (1612, 1848, 1612, 1900), (900, 2090, 900, 2284),
    (900, 2600, 900, 2860), (330, 3050, 640, 3050), (330, 2995, 330, 3050), (1160, 3050, 1480, 3050), (1480, 2995, 1480, 3050),
    (900, 3240, 900, 3520)]


def roads():
    half = ROAD / 2
    for x0, y0, x1, y1 in PATHS:
        shade(x0 - half + 4, y0 - half + 6, x1 + half - 2, y1 + half - 2, .42, 6)
    for full in (True, False):           # every kerb first, then every surface, so the paths join up
        for x0, y0, x1, y1 in PATHS:
            up = x0 == x1
            end = half if full else half - KERB / S
            n = s((y1 - y0 if up else x1 - x0) + 2 * end)
            p = run(n, x0 + y0)
            k = 0 if full else KERB
            p = p[:, k:p.shape[1] - k]
            if full:                     # a kerb across both ends too
                cap = way[:n, :KERB]
                cap = cv2.resize(np.rot90(cap[:way.shape[1]]).copy(), (p.shape[1], KERB))
                p = p.copy()
                p[:KERB], p[-KERB:] = cap, cap[::-1]
            if not up:
                p = np.rot90(p).copy()
            x, y = s(x0 - (p.shape[1] / S / 2 if up else end)), s(y0 - (end if up else p.shape[0] / S / 2))
            q = page[y:y + p.shape[0], x:x + p.shape[1]]
            q[:] = p[:q.shape[0], :q.shape[1]]


def nine(src, rim, w, h, k):
    """A paved yard of w by h dots: the painted border goes round, the middle is repeated, never stretched."""
    src = cv2.resize(src, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    rim = round(rim * k)

    def fill(a, hh, ww):
        a = np.concatenate([a, a[:, ::-1]] * (ww // (2 * a.shape[1]) + 1), 1)[:, :ww]
        return np.concatenate([a, a[::-1]] * (hh // (2 * a.shape[0]) + 1), 0)[:hh]
    out = np.zeros((h, w, 3), np.float32)
    out[rim:-rim, rim:-rim] = fill(src[rim:-rim, rim:-rim], h - 2 * rim, w - 2 * rim)
    for a, b, part in ((slice(0, rim), slice(rim, -rim), src[:rim, rim:-rim]), (slice(-rim, None), slice(rim, -rim), src[-rim:, rim:-rim]),
                       (slice(rim, -rim), slice(0, rim), src[rim:-rim, :rim]), (slice(rim, -rim), slice(-rim, None), src[rim:-rim, -rim:])):
        out[a, b] = fill(part, *out[a, b].shape[:2])
    for a in (slice(0, rim), slice(-rim, None)):
        for b in (slice(0, rim), slice(-rim, None)):
            out[a, b] = src[a, b]
    return out


jade = stones[86:874, 68:939] * .95


def yard(x0, y0, x1, y1, tint=(1, 1, 1), k=.82):
    shade(x0 + 3, y0 + 5, x1 - 1, y1 + 3, .5, 8)
    p = np.clip(nine(jade, 56, s(x1 - x0), s(y1 - y0), k) * np.array(tint, np.float32), 0, 255)
    page[s(y0):s(y0) + p.shape[0], s(x0):s(x0) + p.shape[1]] = p


roads()
yard(640, 1392, 1160, 1522)                                  # in front of the palace door
yard(450, 1664, 1350, 2110)                                  # the weapons yard
yard(560, 2822, 1240, 3262, (1.06, 1.0, .9))                 # the guard camp
ring = np.dstack([stones[250:710, 985:1432], np.zeros((460, 447, 1), np.float32)])
yy, xx = np.mgrid[0:460, 0:447]
ring[..., 3] = 255 * np.clip((1 - np.hypot((xx - 219.5) / 215, (yy - 230) / 220)) * 60, 0, 1)
RING = (900, 3045, 158)                                      # the round dragon stone in the middle of the camp
lay(page, size(ring, w=s(RING[2] * 2)), s(RING[0] - RING[2]), s(RING[1]) - s(RING[2] * 2) * 230 / 447)

# Ledges with the stairs up them -------------------------------------------------------------------------------------
wall = cut('stairs', 40, 40, 2215, 262)
wall = wall[:, 60:-60]


def ledge(foot, h, half, flip=False):
    """A rock ledge across the whole map standing on `foot`, open for the stairs in the middle."""
    r = size(wall, h=s(h + 8))
    r = r[:, ::-1] if flip else r
    line = np.concatenate([r, r[:, ::-1], r], 1)[:, :s(W)].copy()
    dark = np.zeros((s(44), s(W), 4), np.float32)
    dark[..., :3] = (14, 44, 54)
    dark[..., 3] = np.linspace(120, 0, s(44))[:, None]
    for a in (line, dark):
        a[:, s(PATH - half):s(PATH + half), 3] = 0
    lay(page, dark, 0, s(foot) - s(4))
    lay(page, line, 0, s(foot) - line.shape[0] + s(4))


# The painted flight has twelve steps. The lowest seven are used, so they stay big enough to read as going up.
flight = cut('stairs', 30, 270, 610, 930)
ox, oy = 47, 283                                             # where the flight starts on the sheet
flight = flight[487 - oy:]
for i in range(0, 557 - 487):                                # nothing between the top posts
    x = 487 + i
    lean = (x - 487) * .22
    flight[i, round(148 - lean) - ox:round(491 + lean) - ox, 3] = 0


def stairs(foot, h):
    f = size(flight, h=s(h) * flight.shape[0] / (890 - 557))
    top = s(foot) - f.shape[0] + round((915 - 890) * f.shape[0] / flight.shape[0])
    shade(PATH - 78, foot - 8, PATH + 78, foot + 8, .45, 7)
    lay(page, f, s(PATH) - f.shape[1] / 2, top)


ledge(878, 118, 64)
stairs(880, 122)
ledge(1656, 118, 64, True)
stairs(1658, 122)

# The bridge over the trench -----------------------------------------------------------------------------------------
b = cut('stairs', 625, 268, 1012, 925)
w0, w1, long = s(142), s(142), s(404)
hh, ww = b.shape[:2]
p = b.copy()
p[..., :3] *= p[..., 3:] / 255
m = cv2.getPerspectiveTransform(np.float32([[69, 0], [283, 0], [ww, hh], [0, hh]]), np.float32([[20, 0], [w0 + 20, 0], [w1 + 20, long], [20, long]]))
p = cv2.warpPerspective(p, m, (w1 + 40, long), flags=cv2.INTER_AREA)
al = np.clip(p[..., 3:], 0, 255)
deck = np.dstack([np.clip(p[..., :3] * 255 / np.maximum(al, 1), 0, 255), al])
shade(PATH - 66, 2300, PATH + 74, 2620, .5, 10, (4, 10, 24))
lay(page, deck, s(PATH) - deck.shape[1] / 2, s(2240))

# Dark water all round, so the map never ends in a straight cut --------------------------------------------------------
yy, xx = np.mgrid[0:s(H), 0:s(W)].astype(np.float32) / S
rng = np.random.default_rng(8)
puff = cv2.GaussianBlur(cv2.resize(rng.random((42, 20)).astype(np.float32), (s(W) // 4, s(H) // 4), interpolation=cv2.INTER_CUBIC), (0, 0), 5)
puff = cv2.resize((puff - puff.min()) / (puff.max() - puff.min()), (s(W), s(H)))
edge = np.minimum(np.minimum(xx, W - xx), np.minimum(yy, H - yy))
m = np.clip(1 - (edge - 8 - puff * 60) / 80, 0, 1)
m = (m * m * (3 - 2 * m))[..., None]
page = page * (1 - m) + DEEP * m

for r in range(0, -(-H // PIECE)):
    for q in range(W // PIECE):
        a = page[s(r * PIECE):s((r + 1) * PIECE), s(q * PIECE):s((q + 1) * PIECE)]
        Image.fromarray(a.astype(np.uint8)).save(f'{ART}/palace-ground-{r}-{q}.webp', quality=80, method=6)
Image.fromarray(page.astype(np.uint8)).resize((900, H // 2)).save('/tmp/palace-floor.jpg', quality=88)

# Buildings and props: name, sheet, box, height in map steps ----------------------------------------------------------
X = 1114                                 # the right half of a sheet starts here
THINGS = [
    ('palace', 'buildings', (5, 40, 880, 915), 470), ('library', 'buildings', (885, 45, X + 372, 510), 190), ('queen', 'buildings', (X + 398, 30, X + 1112, 505), 196),
    ('guards', 'buildings', (1015, 555, X + 290, 920), 172), ('gate', 'buildings', (X + 425, 508, X + 1125, 920), 222),
    ('wall', 'stairs', (1052, 325, X + 332, 595), 92), ('tent', 'stairs', (X + 380, 262, X + 760, 610), 132), ('rack', 'stairs', (X + 780, 285, X + 1085, 608), 88),
    ('sword', 'stairs', (1068, 630, X + 86, 930), 92), ('fork', 'stairs', (X + 140, 620, X + 272, 930), 96), ('halberd', 'stairs', (X + 328, 605, X + 480, 930), 100),
    ('stand', 'stairs', (X + 525, 795, X + 660, 930), 36), ('lamp', 'stairs', (X + 700, 635, X + 875, 930), 78), ('banner', 'stairs', (X + 900, 615, X + 1085, 925), 104),
    ('pillar', 'props', (110, 30, 325, 600), 320), ('bubbles', 'props', (430, 20, 650, 595), 170), ('ship', 'props', (730, 30, X + 200, 505), 250),
    ('clam', 'props', (X + 235, 108, X + 645, 478), 74), ('shut', 'props', (X + 665, 180, X + 1095, 450), 56),
    ('coral', 'props', (25, 630, 300, 905), 78), ('fan', 'props', (300, 645, 566, 905), 82), ('reef', 'props', (568, 665, 812, 905), 76),
    ('kelp', 'props', (808, 530, 1015, 910), 128), ('weed', 'props', (980, 615, X + 100, 898), 86), ('rocks', 'props', (X + 95, 685, X + 398, 900), 62),
    ('spire', 'props', (X + 405, 575, X + 606, 905), 128), ('chest', 'props', (X + 612, 640, X + 866, 905), 58), ('lion', 'props', (X + 860, 540, X + 1115, 915), 104)]
PEOPLE = [
    ('aoguang', (60, 25, 360, 470), 92), ('aorun', (500, 25, 830, 470), 90), ('aoqin', (955, 25, X + 245, 470), 90), ('aoshun', (X + 285, 25, X + 610, 470), 90), ('queen', (X + 740, 30, X + 1030, 470), 84),
    ('turtle', (105, 520, 365, 920), 78), ('fish', (515, 520, 780, 922), 80), ('eel', (930, 498, X + 105, 915), 84), ('guard', (X + 310, 488, X + 575, 925), 90), ('servants', (X + 625, 640, X + 1095, 925), 60)]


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


def tent(im):
    """The painted tents had red and white stripes, like a circus. Here they are sea green, like the banners."""
    out, red = im.copy(), np.clip((im[..., 0] - im[..., 1:3].mean(-1)) / 60, 0, 1)[..., None]
    grey = im[..., :3].mean(-1, keepdims=True)
    out[..., :3] = im[..., :3] * (1 - red) + grey * np.array([.52, .88, .80]) * red
    out[..., :3] = out[..., :3] * np.array([.93, .97, .92])
    return out


pack([(n, tent(cut(sh, *b)) if n == 'tent' else cut(sh, *b, keep=.0004 if n == 'bubbles' else .03), h) for n, sh, b, h in THINGS], 'palace-props', 1.7, 1800)
pack([(n, cut('people', *b), h) for n, b, h in PEOPLE], 'palace-people', 2.2, 1200)
# The Crab General's face is cut from his fight sheet, so both match. (The painted grumpy one and the shocked king were too cartoonish.)
crab = np.asarray(Image.open(ART + '/mob-crab-general.webp').convert('RGBA')).astype(np.float32)[8:186, 34:284]
pack([('crab', crab, 380)] + [(n, cut('faces', *b), h) for n, b, h in [('king', (90, 90, 510, 840), 440), ('queen', (985, 180, X + 180, 840), 400), ('turtle', (X + 708, 255, X + 1110, 840), 410)]], 'palace-faces', 1, 1500)

# The sea serpent: 4 poses across, 2 down, all facing right, feet on one line ----------------------------------------
CELL, FEET = (520, 420), 396
VIEW = 2251 / 1500                         # the numbers below were read off a 1500 wide view of the sheet
SNAKE = [('idle', (30, 15, 372, 312), 200, 302), ('rear', (415, 15, 706, 312), 575, 302), ('lunge', (740, 25, 1145, 305), 985, 292, 1), ('blow', (1120, 20, 1470, 312), 1320, 302, 1),
         ('tail', (30, 320, 408, 620), 205, 606), ('ring', (432, 335, 715, 620), 575, 603), ('dizzy', (775, 340, 1090, 620), 945, 604, 1), ('asleep', (1130, 460, 1475, 625), 1300, 604)]
sheet = np.zeros((CELL[1] * 2, CELL[0] * 4, 4), np.float32)
for i, (name, box, mid, floor, *flip) in enumerate(SNAKE):
    x0, y0, x1, y1 = [round(v * VIEW) for v in box]
    im = cut('serpent', x0, y0, x1, y1, keep=.002)
    solid = ndimage.binary_opening(SHEETS['serpent'][1][y0:y1, x0:x1] > .5, iterations=2)
    left, top = x0 / VIEW + np.nonzero(solid.any(0))[0][0] / VIEW, y0 / VIEW + np.nonzero(solid.any(1))[0][0] / VIEW
    im = size(im, h=im.shape[0] / VIEW * 1.3)
    x = CELL[0] / 2 + (left - mid) * 1.3
    if flip:
        im, x = im[:, ::-1], CELL[0] - x - im.shape[1]
    x, y = round(max(0, min(CELL[0] - im.shape[1], x))), round(max(0, FEET + (top - floor) * 1.3))
    cell = sheet[i // 4 * CELL[1]:(i // 4 + 1) * CELL[1], i % 4 * CELL[0]:(i % 4 + 1) * CELL[0]]
    im = im[:CELL[1] - y]
    cell[y:y + im.shape[0], x:x + im.shape[1]] = im
Image.fromarray(sheet.astype(np.uint8), 'RGBA').save(f'{ART}/mob-sea-serpent.webp', quality=88, method=6)
