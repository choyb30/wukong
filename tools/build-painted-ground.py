# Makes the painted ground of Map 1 (painted-ground.js) from Hayden's Lingtai paintings: grass and bare earth,
# each a picture that repeats without a seam. Run: python3 -I tools/build-painted-ground.py SOURCE_FOLDER art
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])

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
for name, a in (('lawn', grass), ('earth', earth)):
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
