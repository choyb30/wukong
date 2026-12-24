"""Cuts the Underworld's props and buildings out of the Google Flow sheets and makes its ground picture.
Usage: python3 -I tools/cut-underworld.py folder-with-the-sheets   (Hayden's copy: wukong/underworld/art-src in the project files)
Each sheet was captured in two halves, -a (top) and -b (bottom). Writes art/underworld-props.webp,
underworld-springs.webp (first area) and underworld-ground.webp, and prints BOX for underworld.js: x, y, width, height."""
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image

SRC = sys.argv[1]
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
# In reading order on each sheet, and the height each is stored at in picture dots.
NAMES = {'props': ['gate', 'spire', 'tree', 'thin', 'banner', 'lantern', 'boulder', 'lily', 'wall'],
         'buildings': ['hall', 'inn', 'tower', 'house', 'hut', 'shrine', 'wheel', 'mirror', 'stall', 'grave'],
         'springs': ['terrace', 'spring', 'home', 'oldtable', 'jars', 'oldwell', 'rope', 'burner', 'oldwood', 'oldcart'],
         # Drawn again so that everything stands square to its path; the turned shrine and lantern are for slanting paths.
         'straight': ['shrineT', 'cart', 'wood', 'spare', 'spare2', 'well']}
SINGLE = {'table': ('straight-table', (20, 0, 1180, 905)), 'lantern': ('lanterns', (244, 60, 500, 815)), 'lanternT': ('lanterns', (505, 60, 758, 815))}      # one capture each, and the part to use
UNUSED = ['oldtable', 'oldwell', 'oldwood', 'oldcart', 'spare', 'spare2']
SPOT = {'gate': (.5, .22), 'spire': (.85, .5), 'tree': (.2, .5), 'thin': (.55, .52), 'banner': (.85, .69), 'lantern': (.14, .7), 'boulder': (.38, .72), 'lily': (.66, .71), 'wall': (.5, .9),
        'hall': (.5, .16), 'inn': (.36, .46), 'tower': (.84, .46), 'house': (.21, .71), 'hut': (.57, .71), 'shrine': (.86, .71), 'wheel': (.18, .9), 'mirror': (.45, .9), 'stall': (.84, .9), 'grave': (.63, .92),
        'terrace': (.5, .19), 'spring': (.32, .47), 'home': (.8, .45), 'oldtable': (.24, .7), 'jars': (.57, .7), 'oldwell': (.82, .68), 'rope': (.16, .89), 'burner': (.39, .9), 'oldwood': (.59, .85), 'oldcart': (.8, .9),
        'shrineT': (.24, .19), 'cart': (.7, .2), 'wood': (.28, .5), 'spare': (.75, .48), 'spare2': (.29, .82), 'well': (.76, .82)}


def sheet(name):
    a, b = [np.asarray(Image.open(os.path.join(SRC, f'{name}-{k}.jpg')).convert('RGB')).astype(np.float32)[:, :1184] for k in 'ab']
    a = a[:908]
    best = min(range(870, 905), key=lambda o: np.abs(a[o:, 100:1100] - b[:908 - o, 100:1100]).mean())
    return np.concatenate([a[:best], b[:872]])


def key(a, back=None):
    back = np.median(a[14:30, 40:1100].reshape(-1, 3), 0) if back is None else back
    green = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
    full = back[1] - max(back[0], back[2])
    alpha = np.clip(1 - (green - full * .3) / (full * .62), 0, 1)
    alpha[alpha < .12] = 0
    pale = np.minimum(a[..., 0], a[..., 2])
    alpha = np.maximum(alpha, np.clip((pale - 120) / 45, 0, 1))      # ghost flames and lit paper
    rgb = np.clip((a - back * (1 - alpha[..., None])) / np.maximum(alpha, .08)[..., None], 0, 255)
    edge = (ndimage.minimum_filter(alpha, 9) < .98) & ~(np.minimum(a[..., 0], a[..., 2]) > 120)
    rgb[..., 1] = np.where(edge, np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2])), rgb[..., 1])
    return rgb, alpha


cuts = {}; group = {}
for name, list_ in NAMES.items():
    a = sheet(name); rgb, alpha = key(a); H, W = alpha.shape
    alpha[:8] = alpha[-10:] = 0; alpha[:, :10] = alpha[:, -8:] = 0
    lab, n = ndimage.label(ndimage.binary_dilation(alpha > .3, iterations=5))
    size = ndimage.sum(alpha > .3, lab, range(n + 1)); boxes = ndimage.find_objects(lab)
    pieces = {k: [] for k in list_}
    for i, s in enumerate(boxes, 1):                                # every bit belongs to the nearest named thing
        if size[i] < 14: continue
        y, x = (s[0].start + s[0].stop) / 2 / H, (s[1].start + s[1].stop) / 2 / W
        pieces[min(list_, key=lambda k: (SPOT[k][0] - x) ** 2 + ((SPOT[k][1] - y) * 1.5) ** 2)].append(i)
    for k, ids in pieces.items():
        m = np.isin(lab, ids) * alpha; ys, xs = np.where(m > .25); s = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        if k == 'lily':                                             # the green shone through the thin petals
            c, v = rgb[s], rgb[s].max(-1, keepdims=True) / 255
            petal = np.arange(c.shape[0])[:, None, None] < c.shape[0] * .78
            petal = petal & (c[..., :1] > 105)
            c[:] = np.where(petal, v ** .8 * np.array([226, 62, 44], np.float32), c * np.array([.75, .8, .6], np.float32))
        if k in ('spring', 'burner', 'home'):                       # painted steam and glow go: the game makes its own
            v = np.where(m[s] < (.97 if k == 'spring' else .8), 0, m[s]); part, c = ndimage.label(v > .3)
            m[s] = np.where(part == np.argmax(ndimage.sum(v > .3, part, range(c + 1))), v, 0) if k != 'home' else v
        group[k] = name; cuts[k] = Image.fromarray(np.dstack([rgb[s], m[s] * 255]).astype(np.uint8))
for k, (file, part) in SINGLE.items():
    a = np.asarray(Image.open(os.path.join(SRC, file + '.jpg')).convert('RGB').crop(part)).astype(np.float32)
    back = a[4:12, 20:-20].reshape(-1, 3).mean(0); a = np.concatenate([np.tile(back.astype(np.float32), (40, a.shape[1], 1)), a])
    rgb, alpha = key(a, back); lab, n = ndimage.label(alpha > .3); m = alpha * (lab == np.argmax(ndimage.sum(alpha > .3, lab, range(n + 1))))
    if k != 'table':                                                # a ghost light burns in the window
        hole = ndimage.binary_fill_holes(m > .6) & (m < .97); hole[:270] = False; w = np.minimum(m, 1)[..., None]
        rgb = np.where(hole[..., None], rgb * w + np.array([176, 236, 190], np.float32) * (1 - w), rgb); m = np.where(hole, 1, m)
    ys, xs = np.where(m > .25); s = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; im = Image.fromarray(np.dstack([rgb[s], m[s] * 255]).astype(np.uint8))
    im.thumbnail((620, 300), Image.LANCZOS); group[k] = 'springs'; cuts[k] = im
for k in UNUSED: cuts.pop(k)
for k in NAMES['straight']:
    if k in cuts: cuts[k].thumbnail((520, 340), Image.LANCZOS)


def pack(names, file, W=1700):
    x = y = row = 0; box = {}; spots = []
    for k, im in sorted(((k, cuts[k]) for k in names), key=lambda t: -t[1].height):
        if x + im.width > W: x, y, row = 0, y + row + 4, 0
        box[k] = [x, y, im.width, im.height]; spots.append((im, x, y)); x += im.width + 4; row = max(row, im.height)
    out = Image.new('RGBA', (W, y + row))
    for im, x, y in spots: out.paste(im, (x, y))
    out.save(os.path.join(ART, file), quality=86, method=6)
    print(file, 'BOX=' + str(box).replace("'", '').replace(' ', ''), out.size)


pack([k for k in cuts if group[k] not in ('springs', 'straight')], 'underworld-props.webp')
pack([k for k in cuts if group[k] in ('springs', 'straight')], 'underworld-springs.webp', 1400)

# The ground: the lawn's own brush strokes and specks, turned to ash and dust.
g = np.asarray(Image.open(os.path.join(ART, 'tex-lawn.webp')).convert('RGB')).astype(np.float32)
t = (g @ np.array([.3, .59, .11], np.float32))[..., None]; t = (t - t.mean()) / t.std()
ash = np.array([146, 134, 118], np.float32) + t * np.array([13, 12.5, 11.5], np.float32) + (g - g.mean((0, 1))) * .10
Image.fromarray(ash.clip(0, 255).astype(np.uint8)).save(os.path.join(ART, 'underworld-ground.webp'), quality=80, method=6)
