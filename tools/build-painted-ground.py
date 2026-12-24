# Makes the painted ground of Map 1 (painted-ground.js) from Hayden's Lingtai paintings: grass and bare earth,
# each a picture that repeats without a seam. Snow and frosted grass come from the painting snow.jpg, and the paving is
# laid stone by stone in the colours of the Lingtai yard.
# Run: python3 -I tools/build-painted-ground.py LINGTAI_SOURCES SNOW_JPG art
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
SRC, SNOW, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])

def ramp(n, m):
    t = np.clip(np.arange(n) / m, 0, 1)
    return t * t * (3 - 2 * t)

def wrap(a, m):
    """Folds the last m rows and columns over the first ones, so opposite edges meet."""
    a = a.astype(np.float32)
    for axis in (0, 1):
        a = np.moveaxis(a, axis, 0)
        n = a.shape[0] - m
        k = ramp(m, m)[:, None, None]
        top = a[:m] * k + a[n:n + m] * (1 - k)
        a = np.moveaxis(np.concatenate([top, a[m:n]]), 0, axis)
    return a

def join(a, b, m, axis):
    """Puts b after a with m pixels of cross-fade."""
    a, b = np.moveaxis(a.astype(np.float32), axis, 0), np.moveaxis(b.astype(np.float32), axis, 0)
    k = ramp(m, m)[:, None, None]
    return np.moveaxis(np.concatenate([a[:-m], a[-m:] * (1 - k) + b[:m] * k, b[m:]]), 0, axis)

def level(a, blur, keep):
    """Evens out big light and dark areas, which would show as a pattern when the picture repeats."""
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    low = np.asarray(im.resize((max(1, im.width // blur), max(1, im.height // blur)), Image.BOX).resize(im.size, Image.BICUBIC), np.float32)
    return a - (low - low.mean((0, 1))) * (1 - keep)

yard = np.asarray(Image.open(SRC / 'yard.jpg').convert('RGB'))
terrace = np.asarray(Image.open(SRC / 'terrace.jpg').convert('RGB'))
cut = lambda a, x, y, w, h: a[y:y + h, x:x + w]
W, H, M = 860, 500, 110
# x, y, width, height of a bare patch, then where the grass over it comes from
SPOTS = [(200, 40, 280, 165, 960, 500), (585, 130, 240, 245, 380, 190), (930, 160, 420, 180, 820, 480), (1240, 430, 310, 135, 880, 500), (320, 460, 430, 225, 800, 470)]
grass = join(join(cut(yard, 20, 60, W, H), cut(yard, 2290, 60, W, H), M, 1), join(cut(yard, 2290, 800, W, H), cut(yard, 20, 800, W, H), M, 1), M, 0)
# The bare patches would give the repeat away: each is painted over with plain grass from beside it.
def cover(a, x, y, w, h, fx, fy):
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    k = np.clip((1 - d) / .28, 0, 1)[..., None]
    a[y:y + h, x:x + w] = a[y:y + h, x:x + w] * (1 - k) + a[fy:fy + h, fx:fx + w] * k
for spot in SPOTS:
    cover(grass, *spot)
grass = wrap(level(grass, 260, .45), M)
# Bare earth: brushed together from clean pieces of the painted yards, laid at random so nothing lines up.
EARTH = (900, 560)
pieces = [cut(terrace, 1480, 500, 290, 200), cut(yard, 1568, 262, 350, 180), cut(yard, 1870, 700, 180, 190), cut(yard, 1960, 480, 150, 380), cut(yard, 1250, 760, 300, 130)]
rng = np.random.default_rng(7)
earth = np.zeros((EARTH[1], EARTH[0], 3), np.float32) + np.array([222, 180, 116], np.float32)
for n in range(150):
    p = pieces[n % len(pieces)]
    if rng.random() < .5: p = p[:, ::-1]
    if rng.random() < .5: p = p[::-1]
    p = p.astype(np.float32)
    # Only earth: moss, cracks and stone rims are left out.
    clean = (p[..., 1] < p[..., 0] * .87) & (p[..., 0] > 165) & (p.max(2) - p.min(2) > 40)
    clean = Image.fromarray((clean * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(2))
    h, w = p.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]; ph = rng.random(4) * 6.28
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    d += .09 * np.sin(xx * .045 + ph[0]) + .08 * np.sin(yy * .06 + ph[1]) + .05 * np.sin((xx + yy) * .11 + ph[2])
    k = np.clip((.88 - d) / .1, 0, 1)[..., None] * (.55 + .4 * rng.random()) * (np.asarray(clean, np.float32) / 255)[..., None]
    p = p + (np.array([222, 180, 116]) - (p * k).sum((0, 1)) / (k.sum() + 1)) * .5
    ix = (np.arange(w) + rng.integers(EARTH[0])) % EARTH[0]; iy = (np.arange(h) + rng.integers(EARTH[1])) % EARTH[1]
    at = np.ix_(iy, ix); earth[at] = earth[at] * (1 - k) + p * k
# Snow: the painting, as large as the grass, with a little more depth in its drifts.
snow = Image.open(SNOW).convert('RGB').resize((1500 + M, round((1500 + M) * 1512 / 2688)), Image.LANCZOS)
snow = wrap(level(np.asarray(snow, np.float32), 200, .4), M)
mid = snow.mean((0, 1)); snow = mid - np.array([9, 5, 1]) + (snow - mid) * 1.35

def smooth_noise(w, h, cells, seed):
    """Soft noise from 0 to 1 that repeats without a seam."""
    small = np.random.default_rng(seed).random((max(2, h // cells), max(2, w // cells)))
    big = Image.fromarray((np.tile(small, (3, 3)) * 255).astype(np.uint8)).resize((w * 3, h * 3), Image.BICUBIC)
    return np.asarray(big, np.float32)[h:2 * h, w:2 * w] / 255

# Frosted grass for the Pine Terrace: the grass gone cold, with patches of snow lying on it.
grey = grass.mean(2, keepdims=True)
cold = (grey + (grass - grey) * .55) * np.array([.84, .96, 1.06]) + np.array([52, 56, 60])
H2, W2 = cold.shape[:2]
lie = .68 * smooth_noise(W2, H2, 150, 3) + .24 * smooth_noise(W2, H2, 60, 4) + .08 * smooth_noise(W2, H2, 14, 5)
over = np.asarray(Image.fromarray(snow.clip(0, 255).astype(np.uint8)).resize((W2, H2), Image.LANCZOS), np.float32)
LIE = .47   # higher: less snow
k = np.clip((lie - LIE + .07) / .2, 0, 1); k = (np.round(k * 6) / 6 * .5 + k * .5)[..., None]   # brushed on in a few layers
under = np.clip(1 - np.abs(np.roll(lie, -7, 0) - LIE - .02) / .03, 0, 1)[..., None] * (1 - k)   # a little shade under the edge
frost = cold * (1 - under * .05) * (1 - k) + over * k

# Paving: uneven flagstones with inked joints.
P, CELL = 640, 80
rng = np.random.default_rng(11)
n = P // CELL
seeds = np.array([((i + .5 + (j % 2) * .5 + (rng.random() - .5) * .55) * CELL % P, (j + .5 + (rng.random() - .5) * .5) * CELL) for j in range(n) for i in range(n)])
yy, xx = np.mgrid[0:P, 0:P].astype(np.float32)
bend = lambda c, s: (smooth_noise(P, P, 40, s) - .5) * 16
qx, qy = xx + bend(0, 21), yy + bend(0, 22)
dist = np.stack([np.hypot((qx - a + P / 2) % P - P / 2, ((qy - b + P / 2) % P - P / 2) * 1.25) for a, b in seeds])
order = np.argsort(dist, 0)[:2]
d1, d2 = np.take_along_axis(dist, order, 0); who = order[0]; joint = d2 - d1
paint = (smooth_noise(P, P, 90, 31) * .5 + smooth_noise(P, P, 30, 32) * .3 + smooth_noise(P, P, 9, 33) * .2)[..., None]
shade = rng.random(len(seeds))[who][..., None]; warm = rng.random(len(seeds))[who][..., None]
base = np.array([150, 146, 134]) + (shade - .5) * 34 + (warm - .5) * np.array([16, 2, -16])
paving = base + (np.round(paint * 7) / 7 - .5) * 46
lit = np.clip((joint - 5) / 4, 0, 1) * np.clip(1 - (joint - 9) / 10, 0, 1)
top = np.roll(joint, -6, 0) > joint   # the upper left edge of a stone catches the light
paving += (lit * np.where(top, 20, -20))[..., None]
gap = np.clip((6 - joint) / 2, 0, 1)[..., None]
paving = paving * (1 - gap) + np.array([92, 100, 78]) * gap
ink = np.clip(1 - np.abs(joint - 5.5) / 1.8, 0, 1)[..., None]
paving = paving * (1 - ink * .8) + np.array([48, 46, 42]) * ink * .8
for name, a in (('lawn', grass), ('earth', earth), ('snowfield', snow), ('frost', frost), ('paving', paving)):
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    im.save(OUT / f'tex-{name}.webp', quality=84, method=6)
    print(name, im.size, (OUT / f'tex-{name}.webp').stat().st_size)

# Tufts of lit moss that lie over the edges of the roads.
sheet, x, boxes = Image.new('RGBA', (1500, 190)), 0, []
for X, Y, w, h in [(1140, 165, 230, 130), (1690, 235, 210, 110), (975, 445, 260, 125), (2185, 475, 115, 120), (2140, 750, 160, 175), (985, 765, 215, 165), (1685, 1090, 250, 95), (1300, 1030, 190, 100)]:
    a = cut(yard, X, Y, w, h).astype(np.float32)
    yy, xx = np.mgrid[0:h, 0:w]
    d = (np.abs((xx - w / 2) / (w / 2)) ** 2.4 + np.abs((yy - h / 2) / (h / 2)) ** 2.4) ** (1 / 2.4)
    d += .1 * np.sin(xx * .21 + yy * .13) + .07 * np.sin(yy * .37 - xx * .11)
    green = np.clip((a[..., 1] - a[..., 0] * .985) / 22, 0, 1) * np.clip((a[..., 1] - a[..., 2] - 20) / 30, 0, 1)
    flower = np.clip((a[..., 0] - a[..., 2] - 105) / 20, 0, 1) * (a[..., 1] > 185)
    alpha = np.maximum(green, flower) * np.clip((1 - d) / .3, 0, 1)
    # Whole clumps, no loose specks.
    alpha = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)), np.float32) / 255
    alpha = np.clip((alpha - .42 + .05 * np.sin(xx * .9) * np.sin(yy * .8 + xx * .2)) / .1, 0, 1)
    # Soft edges, and no brown rim: thin parts take the green beside them.
    alpha = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)), np.float32) / 255
    green = np.maximum(green, flower); alpha0 = np.minimum(alpha, 1)
    core = np.clip(green * 1.6 - .4, 0, 1)[..., None] * np.clip(alpha * 2.2 - .9, 0, 1)[..., None]
    a = a * core + np.array([112, 148, 48], np.float32) * (1 - core)
    im = Image.fromarray(np.dstack([a, alpha * 255]).astype(np.uint8), 'RGBA')
    sheet.paste(im, (x, 0)); boxes.append([x, w, h]); x += w + 4
sheet = sheet.crop((0, 0, x, 180)); sheet.save(OUT / 'ground-moss.webp', quality=88, method=6)
print('MOSS', boxes)
