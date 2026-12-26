#!/usr/bin/env python3
"""The bamboo of the vows and its rope, painted by Hayden: art/slat0 to 3, slat-rope0 to 3, slat-bow0 and 1, slat-roll.

He painted four slats and tied the first one. The same rope is taken off that slat and used on every other.
python3 tools/cut-slats.py DRAWING [OUTFOLDER]     (drawing: project files, wukong/buttons/hayden-slats-rope.jpg)
"""
import os, sys
import numpy as np
from PIL import Image

OUT = sys.argv[2] if len(sys.argv) > 2 else 'art'
# the upper edge of each slat in the drawing (x, y), then the end of the last one
EDGES = [
    [(447, 327), (569, 329), (914, 339), (1117, 357), (1320, 374), (1452, 384)],
    [(447, 595), (528, 592), (711, 588), (914, 582), (1016, 586), (1219, 600), (1452, 608)],
    [(437, 845), (487, 835), (528, 814), (609, 808), (711, 811), (812, 826), (965, 825), (1117, 834), (1320, 854), (1432, 866)],
    [(416, 1074), (467, 1068), (528, 1056), (711, 1056), (914, 1067), (1016, 1080), (1168, 1104), (1320, 1107), (1462, 1117)],
    [(416, 1351), (1493, 1381)]]
LEVEL = .8                  # how much of a slat's bend is taken out: 1 = dead straight
SLAT = (1140, 176)          # three times the size on a phone
TONE = (1, .945, 1.025, .97)                           # each slat a little darker or lighter
QUIET, UNDER = .62, [(150, 330), (838, 965)]            # the curved lines fade behind the words, from x to x
ROPES = [(548, 628), (1298, 1384)]                       # left and right rope, from x to x
ROPE_TOP, ROPE_END, BOW_END = (326, 372), (612, 632), (362, 402)
ROPE = (72, 196)            # picture of one rope: body, then the cross that hangs over the next slat

im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)
im[884:900, 996:1018] = im[884:900, 1022:1044]             # a stray dot
H, W = im.shape[:2]

# ---- the rope, by its colour
rope = np.clip((92 - im[..., 2]) / 26, 0, 1)
box = np.zeros((H, W), bool)
for x0, x1 in ROPES:
    box[322:638, x0:x1] = True
rope *= box
rope[(im[..., 0] > 178)] = 0


def spread(rgb, solid, steps):
    """Carry the colours of the solid part outwards, so its soft edge has no trace of what lay behind."""
    rgb, solid = rgb * solid[..., None], solid.astype(np.float32)
    for _ in range(steps):
        a, n = rgb.copy(), solid.copy()
        for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)):
            a += np.roll(rgb, d, ax); n += np.roll(solid, d, ax)
        new = (solid == 0) & (n > 0)
        rgb[new] = a[new] / n[new][:, None]; solid[new] = 1
    return rgb


def cutout(rgb, a):
    return Image.fromarray(np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8))


def put(pic, name):
    pic.save(f'{OUT}/{name}.webp', quality=90, method=6)


rgb = spread(im, rope > .95, 5)
ties = []
for k, (x0, x1) in enumerate(ROPES):
    whole = cutout(rgb[ROPE_TOP[k]:ROPE_END[k], x0:x1], rope[ROPE_TOP[k]:ROPE_END[k], x0:x1])
    whole = whole.crop(whole.getchannel('A').point(lambda v: 255 * (v > 90)).getbbox())
    body = whole.crop((0, BOW_END[k] - ROPE_TOP[k], whole.width, whole.height))
    for pic, name in ((whole, f'slat-bow{k}'), (body, f'slat-rope{k}')):
        s = (ROPE[0] - 4) / whole.width if k == 0 else (ROPE[0] - 10) / whole.width
        fit = pic.resize((round(whole.width * s), ROPE[1]), Image.LANCZOS)
        page = Image.new('RGBA', ROPE)
        page.paste(fit, ((ROPE[0] - fit.width) // 2, 0))
        put(page, name)
        if 'rope' in name:
            ties.append(page)
            put(page.transpose(Image.FLIP_LEFT_RIGHT), f'slat-rope{k + 2}')

# ---- the slats: the rope comes off the first one, bamboo from beside it goes in
gone = spread(np.ones((H, W, 3), np.float32), rope > .05, 5)[..., 0] > 0
clean = im.copy()
for y in range(322, 640):
    for (x0, x1), by in zip(ROPES, (-52 if 356 < y < 584 else 76, -72)):
        xs = np.arange(x0 - 5, x1 + 5); xs = xs[gone[y, xs]]
        clean[y, xs] = im[y, xs + by]
alpha = np.clip((255 - clean[..., 2]) / 88, 0, 1)
alpha[alpha < .07] = 0
colour = np.where(alpha[..., None] > .02, (clean - 255 * (1 - alpha[..., None])) / np.maximum(alpha, .02)[..., None], (212, 174, 112))
slats = []
X = np.arange(406, 1512)
for k in range(4):
    top = np.interp(X, *zip(*EDGES[k])) + (0, 7, 5, 5)[k]; end = np.interp(X, *zip(*EDGES[k + 1])) + (7, 5, 5, 2)[k]
    tall = int((end - top).max()) + 30
    base = top.mean() - 14
    page = np.zeros((tall + 40, len(X), 4), np.float32)
    for i, x in enumerate(X):
        off = base + (top[i] - top.mean()) * LEVEL
        ys = np.arange(page.shape[0]); src = np.round(ys + off).astype(int).clip(0, H - 1)
        ok = (src >= top[i]) & (src < end[i])
        page[ok, i, :3] = colour[src[ok], x]; page[ok, i, 3] = alpha[src[ok], x]
    a = page[..., 3]
    ys, xs = np.where((a > .4).sum(1) > 260)[0], np.where((a > .4).sum(0) > 30)[0]
    page = page[max(ys[0] - 4, 0):ys[-1] + 4, max(xs[0] - 12, 0):xs[-1] + 12]
    mid = np.array((212, 174, 112), np.float32)
    line = np.clip((165 - page[..., 1]) / 14, 0, 1) * (page[..., 3] > .95) * (page[..., 0] > 175)
    xs = np.arange(page.shape[1]) * SLAT[0] / page.shape[1]
    here = np.max([np.clip(np.minimum(xs - x0, x1 - xs) / 25 + 1, 0, 1) for x0, x1 in UNDER], 0)
    page[..., :3] += (mid - page[..., :3]) * (line * here * QUIET)[..., None]
    page[..., :3] *= TONE[k]
    pic = cutout(page[..., :3], page[..., 3]).resize(SLAT, Image.LANCZOS)
    slats.append(pic); put(pic, f'slat{k}')

# ---- the rolled-up end: thin slats on top of each other, four turns of the roll one below the other
FRAME, THIN = 132, (20, 36, 42, 34)
roll = Image.new('RGBA', (SLAT[0], FRAME * 4))
for f in range(4):
    y = f * FRAME
    for i, h in enumerate(THIN):
        s = slats[(i + f) % 4].resize((SLAT[0], h + 4), Image.LANCZOS)
        roll.alpha_composite(s, (0, y)); y += h - 1
    for k, x in ((0, .092), (1, .87)):
        t = ties[k].resize((66, 118), Image.LANCZOS)
        roll.alpha_composite(t, (round(SLAT[0] * x) - 33, f * FRAME + 1))
put(roll, 'slat-roll')
print({n: os.path.getsize(f'{OUT}/{n}') // 1024 for n in sorted(os.listdir(OUT)) if n.startswith('slat')})
