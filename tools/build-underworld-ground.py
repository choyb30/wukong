"""Makes the Underworld's floor from the Google Flow paintings: ash ground and road dust that repeat without a seam,
a sheet with the round court of the Ghost Gate and twelve small things that lie on the ground, and one with the grim things.
Usage: python3 -I tools/build-underworld-ground.py folder-with-ground-*.jpg   (Hayden's copy: wukong/underworld/art-src)
Writes art/underworld-ground.webp, underworld-road.webp, underworld-floor.webp and underworld-grim.webp, and prints FLOOR and GRIM for underworld.js."""
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image

SRC = sys.argv[1]
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
PAINTING = (50, 57, 1127, 859)                                      # the picture inside the screen capture
NAMES = ['grass1', 'grass2', 'grass3', 'grass4', 'stones1', 'stones2', 'stones3', 'stones4', 'cracks', 'clods', 'roots', 'petals']
COURT = (858, 670)                                                  # width and height of the court in picture dots
WIDE = 190                                                          # the widest small thing

read = lambda n: np.asarray(Image.open(os.path.join(SRC, f'ground-{n}.jpg')).convert('RGB').crop(PAINTING)).astype(np.float32)
save = lambda a, n, q: Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(os.path.join(ART, n), quality=q, method=6)


def wrap(a, m):
    """Folds the last m rows and columns over the first ones, so opposite edges meet."""
    t = np.linspace(0, 1, m, dtype=np.float32); k = (t * t * (3 - 2 * t))[:, None, None]
    for axis in (0, 1):
        a = np.moveaxis(a, axis, 0); n = len(a) - m
        a = np.moveaxis(np.concatenate([a[:m] * k + a[n:] * (1 - k), a[m:n]]), 0, axis)
    return a


def level(a, size, keep):
    """Evens out big light and dark areas, which would show as a pattern when the picture repeats."""
    low = ndimage.gaussian_filter(a, (size, size, 0), mode='reflect')
    return a - (low - low.mean((0, 1))) * (1 - keep)


# Ash: the ink cracks are softened to brown and the yellow grass is dulled, so neither draws the eye twice.
a = read('ash'); lum = a.mean(-1, keepdims=True)
yellow = np.clip((a[..., :1] - a[..., 2:] - 26) / 24, 0, 1)
a = a * (1 - yellow) + (np.array([128, 115, 95], np.float32) + (lum - 128) * .35) * yellow
a = level(level(a, 60, .2), 25, .7); base = a.mean((0, 1)); lum = a.mean(-1, keepdims=True)
dark = np.clip((base.mean() - 26 - lum) / 60, 0, 1)
a = a + (np.array([84, 74, 66], np.float32) - a) * dark * .62
a = (a - base) * .95 + np.array([139, 129, 116], np.float32)
save(wrap(a, 96), 'underworld-ground.webp', 84)

# Road dust: a touch more body in the brush strokes, the colour of old bone.
a = level(read('road'), 120, .6); base = a.mean((0, 1))
save(wrap((a - base) * 1.2 + np.array([181, 165, 141], np.float32), 96), 'underworld-road.webp', 84)


def key(a):
    back = np.median(a[4:20, 100:-100].reshape(-1, 3), 0)
    green = a[..., 1] - np.maximum(a[..., 0], a[..., 2]); full = back[1] - max(back[0], back[2])
    alpha = np.clip(1 - (green - full * .16) / (full * .7), 0, 1); alpha[alpha < .1] = 0
    rgb = np.clip((a - back * (1 - alpha[..., None])) / np.maximum(alpha, .1)[..., None], 0, 255)
    rgb[..., 1] = np.minimum(rgb[..., 1], (rgb[..., 0] + rgb[..., 2]) / 2 + 2)              # nothing here is green
    return np.dstack([rgb, alpha * 255])


picture = lambda a: Image.fromarray(a.clip(0, 255).astype(np.uint8))
cuts = {}
# The court was painted as a rounded box with round rings in it. Here it becomes a true oval, rings and all.
a = key(read('court')); solid = ndimage.binary_opening(a[..., 3] > 128, iterations=3); ys, xs = np.where(solid)
cx, cy = (np.where(solid[len(solid) // 2])[0][[0, -1]].mean()), (ys.min() + ys.max()) / 2
turn = np.linspace(0, 2 * np.pi, 720, endpoint=False); ray = np.arange(620)
edge = np.array([ray[ndimage.map_coordinates(solid.astype(np.float32), [cy + np.sin(t) * ray, cx + np.cos(t) * ray], order=0) > 0].max() for t in turn], np.float32)
edge = ndimage.gaussian_filter1d(edge, 4, mode='wrap') - 4
RING, AT = 233., .56                                                # the carved ring: its radius in the painting, and where it goes
w, h = COURT; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); u, v = (xx - w / 2 + .5) / (w / 2 - 3), (yy - h / 2 + .5) / (h / 2 - 3)
s = np.hypot(u, v); t = np.mod(np.arctan2(v, u), 2 * np.pi); far = np.interp(t, np.append(turn, 2 * np.pi), np.append(edge, edge[0]))
r = np.where(s < AT, s / AT * RING, RING + (s - AT) / (1 - AT) * (far - RING))
out = np.dstack([ndimage.map_coordinates(a[..., c], [cy + np.sin(t) * r, cx + np.cos(t) * r], order=1) for c in range(3)] + [np.clip((1.004 - s) * h / 2, 0, 1) * 255])
out[..., :3] = np.clip(out[..., :3] * 1.22, 0, 250); cuts['court'] = picture(out)   # pale, it lies in the dark



def things(name, names, wide=None, before=lambda a: a):
    """Cuts a sheet of four columns and three rows into its twelve things."""
    a = key(before(read(name))); a[780:, 990:, 3] = 0; H, W = a.shape[:2]      # a label of the web page lies over the corner
    lab, n = ndimage.label(ndimage.binary_dilation(a[..., 3] > 70, iterations=3)); pieces = {}
    for i, box in enumerate(ndimage.find_objects(lab), 1):
        if ((lab[box] == i) & (a[box][..., 3] > 70)).sum() < 12: continue
        y, x = (box[0].start + box[0].stop) / 2, (box[1].start + box[1].stop) / 2
        pieces.setdefault(names[min(2, int(y / H * 3)) * 4 + min(3, int(x / W * 4))], []).append(i)
    for k, ids in pieces.items():
        m = np.isin(lab, ids); ys, xs = np.where(m); q = a.copy(); q[..., 3] *= m
        im = picture(q[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
        if wide: im.thumbnail((wide, wide), Image.LANCZOS)
        cuts[k] = im


def blank(a):
    """The painted grave tablet had made-up characters on it: they are worn away."""
    y, x = slice(575, 740), slice(938, 988); p = a[y, x]; wood = ndimage.median_filter(p, (61, 41, 1), mode='nearest')
    dark = ndimage.gaussian_filter((ndimage.minimum_filter(p.mean(-1), 5) < wood.mean(-1) - 14).astype(np.float32), 1.2)[..., None]
    grain = ndimage.gaussian_filter(np.random.default_rng(4).normal(0, 1, p.shape[:2]), (9, .8))[..., None]
    a[y, x] = p * (1 - np.clip(dark * 1.6, 0, 1)) + (wood + grain / grain.std() * 4) * np.clip(dark * 1.6, 0, 1); return a


things('bits', NAMES, WIDE)
# Grim things: souls' hands, bones, chains and paper charms.
GRIM = ['hand', 'hands', 'claw', 'arm', 'skull', 'ribs', 'bones', 'chain', 'post', 'charms', 'stake', 'tablet']
things('grim', GRIM, before=blank)


def level(im):
    """The rope of charms was painted at a slant. Its posts are made to stand on one line, facing us."""
    a = np.asarray(im).astype(np.float32); a[..., :3] *= a[..., 3:] / 255; H, W = a.shape[:2]; left, right = W // 4, W - W // 4
    ends = [np.where((a[:, s, 3] > 120).any(1))[0][[0, -1]] for s in (slice(0, left), slice(right, W))]
    k = np.clip((np.arange(W) - W * .1) / (W * .8), 0, 1); top, foot = (ends[0][j] * (1 - k) + ends[1][j] * k for j in (0, 1))
    y = np.arange(H)[:, None] / (H - 1) * (foot - top) + top
    a = np.stack([ndimage.map_coordinates(a[..., c], [y, np.broadcast_to(np.arange(W), (H, W))], order=1) for c in range(4)], -1)
    a[..., :3] /= np.maximum(a[..., 3:], 1) / 255; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


cuts['charms'] = level(cuts['charms'])

x = y = row = 0; box = {}; spots = []; width = COURT[0] + 4 + WIDE * 2 + 4
box['court'] = [0, 0, *COURT]; x0, y = COURT[0] + 4, 0; row = 0; x = x0
for k in NAMES:
    im = cuts[k]
    if x + im.width > width: x, y, row = x0, y + row + 4, 0
    box[k] = [x, y, *im.size]; x += im.width + 4; row = max(row, im.height)
sheet = Image.new('RGBA', (width, max(COURT[1], y + row)))
for k, b in box.items(): sheet.paste(cuts[k], (b[0], b[1]))
sheet.save(os.path.join(ART, 'underworld-floor.webp'), quality=86, method=6)
print('FLOOR=' + str(box).replace("'", '').replace(' ', ''), sheet.size)

x = y = row = 0; box = {}; W = 960
for k in sorted(GRIM, key=lambda k: -cuts[k].height):
    im = cuts[k]
    if x + im.width > W: x, y, row = 0, y + row + 4, 0
    box[k] = [x, y, *im.size]; x += im.width + 4; row = max(row, im.height)
sheet = Image.new('RGBA', (W, y + row))
for k, b in box.items(): sheet.paste(cuts[k], (b[0], b[1]))
sheet.save(os.path.join(ART, 'underworld-grim.webp'), quality=86, method=6)
print('GRIM=' + str(box).replace("'", '').replace(' ', ''), sheet.size)
