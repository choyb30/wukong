"""Cuts the people of quest 3 of the Underworld: the old monkey, the waiting souls, the prisoner cart, and their talk portraits.
Usage: python3 -I tools/cut-old-monkey.py folder-with-the-pictures   (wukong/underworld/art-src in the project files)
Reads old-monkey-poses, old-monkey-design, prison-cart, souls, soul-faces, soul-faces-2 and mob-registrar-face (.jpg, painted in Google Flow).
Writes art/underworld-folk.webp and art/underworld-faces-2.webp and prints the tables for underworld-folk.js and story-scenes.js.
The background is a reddish pink, so a dot is background by how much redder than green it is (RED), not by its magenta."""
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image

SRC = sys.argv[1]
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
RED = (40, 26)          # below the first a dot is all figure; this near the background's own value it is all background
SMALL, FACE = .62, 430  # size of the figures against the painting; height of a portrait in dots
STICK = (763, 526, 86, 168)    # the stick he drops, in the painting of his fright
PANEL = (52, 20, 1125, 817)   # the painting inside the captured screen


def key(name, plain=False):      # plain: nothing in it is red or violet by itself
    a = np.asarray(Image.open(os.path.join(SRC, name + '.jpg')).convert('RGB').crop(PANEL)).astype(np.float32)
    back = np.median(np.concatenate([a[2:10].reshape(-1, 3), a[-10:-2].reshape(-1, 3)]), 0)
    red, full = a[..., 0] - a[..., 1], back[0] - back[1]
    alpha = 1 - np.clip((red - RED[0]) / (full - RED[1] - RED[0]), 0, 1)
    rgb = np.clip((a - back * (1 - alpha[..., None])) / np.maximum(alpha, .15)[..., None], 0, 255)
    edge = ndimage.binary_dilation(alpha < .5, iterations=3)      # pink light on the rim: as grey as it is bright
    if plain: edge |= (rgb[..., 0] > rgb[..., 1] * 1.12) & (rgb[..., 2] > rgb[..., 1] * .9)
    grey = np.minimum(rgb, rgb[..., 1:2] * np.array([1.12, 1, 1.0]) + np.array([3, 0, 2]))
    return np.dstack([np.where(edge[..., None], grey, rgb), alpha * 255])


def pieces(a, least=1500, join=5):
    """The separate figures, in reading order: [(x, y, w, h, picture)]."""
    lab, n = ndimage.label(ndimage.binary_dilation(a[..., 3] > 90, iterations=join))
    out = []
    for i, s in enumerate(ndimage.find_objects(lab), 1):
        b = a[s].copy(); b[lab[s] != i] = 0
        if (b[..., 3] > 90).sum() < least: continue
        out.append((s[1].start, s[0].start, b))
    mid = a.shape[0] / 2
    return sorted(out, key=lambda p: (p[1] + p[2].shape[0] / 2 > mid, p[0]))


def shrink(b, k):
    im = Image.fromarray(b.astype(np.uint8), 'RGBA')
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def pack(items, width, name):
    x = y = row = 0; at = {}
    for n, im in items:
        if x + im.width > width: x, y, row = 0, y + row + 4, 0
        at[n] = [x, y, im.width, im.height]; x += im.width + 4; row = max(row, im.height)
    sheet = Image.new('RGBA', (width, y + row))
    for n, im in items: sheet.paste(im, tuple(at[n][:2]))
    sheet.save(os.path.join(ART, name + '.webp'), quality=88, method=6, exact=False)
    print(name, sheet.size); print(' ' + ',\n '.join(f'{k}:{v}' for k, v in at.items()))


def main():
    folk = []
    a = key('old-monkey-poses', True); x, y, w, h = STICK
    part = a[y:y + h, x:x + w]; lab, _ = ndimage.label(part[..., 3] > 40, np.ones((3, 3)))
    lab = ndimage.binary_dilation(lab == np.bincount(lab[lab > 0]).argmax(), iterations=2)[..., None]
    stick = np.where(lab, part, 0); part[...] = np.where(lab, 0, part)
    poses = pieces(a)
    names = ['sit', 'glad', 'stand', 'talk', 'walk', 'step', 'fright', 'tied']
    assert len(poses) == len(names), [p[:2] + p[2].shape for p in poses]
    folk += [(n, shrink(p[2], SMALL)) for n, p in zip(names, poses)] + [('stick', shrink(stick, SMALL))]
    souls = pieces(key('souls'), join=9)
    who = ['scholar', 'seller', 'soldier', 'girl', 'merchant', 'granny', 'monk', 'bride']
    assert len(souls) == 8, [p[:2] + p[2].shape for p in souls]
    folk += [(n, shrink(p[2], SMALL)) for n, p in zip(who, souls)]
    cart = max(pieces(key('prison-cart', True)), key=lambda p: p[2].size)
    folk.append(('cart', shrink(cart[2], SMALL)))
    pack(folk, 1100, 'underworld-folk')
    faces = [('old', max(pieces(key('old-monkey-design', True)), key=lambda p: p[2].size)[2])]
    one = pieces(key('soul-faces'), 6000, 9); two = pieces(key('soul-faces-2'), 6000, 9)
    assert len(two) == 6, [p[:2] + p[2].shape for p in two]
    faces += [('seller', one[1][2]), ('soldier', one[2][2])]
    faces += [(n, p[2]) for n, p in zip(['merchant', 'granny', 'monk', 'bride', 'girl', 'scholar'], two)]
    faces.append(('registrar', max(pieces(key('mob-registrar-face')), key=lambda p: p[2].size)[2]))
    pack([(n, shrink(b, min(1, FACE / b.shape[0]))) for n, b in faces], 1500, 'underworld-faces-2')


main()
