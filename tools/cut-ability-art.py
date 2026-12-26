#!/usr/bin/env python3
"""Cuts the painted hawk and the ability effects (Google Flow, 2026-12-26) into
art/hawk-form.webp and art/ability-fx.webp. Run: python3 -I tools/cut-ability-art.py FOLDER
FOLDER holds hawk-from-flow.png and effects-from-flow.png (project files, wukong/abilities/art-src).
Both sheets are 4 by 3. The hawk is lined up on its red scarf, so the body stays still while the wings beat.
The sizes and cells here must match ability-art.js."""
import sys, os
import numpy as np
from PIL import Image

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
HAWK_CELL, HAWK_SCALE, HAWK_AT = 340, .6, (206, 226)      # cell, size, where the scarf goes
FX_CELL, FX_SCALE = 340, .66
FX_AT = [(170, 170), (170, 304), (170, 230)]               # per row: middle of the cloud, foot of the pillar, middle of the crack

def key(path, earth=False):
    """Magenta out: how magenta a dot is tells how see-through it is."""
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    bg = np.median(im[20:60, 20:-20].reshape(-1, 3), axis=0)
    m = np.minimum(im[..., 0], im[..., 2]) - im[..., 1]
    a = 1 - np.clip((m - 6) / (min(bg[0], bg[2]) - bg[1] - 26), 0, 1)
    rgb = (im - (1 - a[..., None]) * bg) / np.maximum(a[..., None], .05)
    rgb = np.clip(rgb, 0, 255)
    spill = np.maximum(0, np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1])     # what is left of the pink
    rgb[..., 0] -= spill * .7; rgb[..., 2] -= spill
    if earth:                                                                     # nothing on this sheet is red or pink: soft edges take the colour of earth
        G = rgb[..., 1]; pink = rgb[..., 0] > G * 1.09
        rgb[..., 2] = np.minimum(rgb[..., 2], np.where(pink, G * .8, G)); rgb[..., 0] = np.minimum(rgb[..., 0], G * 1.21 + 6)
        a = np.clip((a - .14) / .8, 0, 1)
    return np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)

def cells(a):
    h, w = a.shape[:2]
    a[:14] = 0; a[-14:] = 0; a[:, :10] = 0; a[:, -10:] = 0                        # rounded corners of the picture
    for r in range(3):
        for c in range(4):
            yield r, c, a[r * h // 3:(r + 1) * h // 3, c * w // 4:(c + 1) * w // 4].copy()

def place(sheet, cell, img, scale, foot, at, r, c):
    im = Image.fromarray(img).convert('RGBa')
    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS).convert('RGBA')
    one = Image.new('RGBA', (cell, cell))
    one.paste(im, (round(at[0] - foot[0] * scale), round(at[1] - foot[1] * scale)))
    sheet.paste(one, (c * cell, r * cell))

def middle(mask):
    ys, xs = np.nonzero(mask); return xs, ys

hawk = Image.new('RGBA', (HAWK_CELL * 4, HAWK_CELL * 3))
src = key(os.path.join(SRC, 'hawk-from-flow.png'))
for r, c, a in cells(src):
    if (r, c) == (2, 3):                                                          # the little shake lines round the hurt hawk go
        import collections
        solid = a[..., 3] > 60; seen = np.zeros(solid.shape, int); n = 0; best = (0, 0)
        for y0, x0 in zip(*np.nonzero(solid)):
            if seen[y0, x0]: continue
            n += 1; q = collections.deque([(y0, x0)]); seen[y0, x0] = n; size = 0
            while q:
                y, x = q.popleft(); size += 1
                for v, u in ((y+1, x), (y-1, x), (y, x+1), (y, x-1)):
                    if 0 <= v < solid.shape[0] and 0 <= u < solid.shape[1] and solid[v, u] and not seen[v, u]: seen[v, u] = n; q.append((v, u))
            best = max(best, (size, n))
        near = np.asarray(Image.fromarray(((seen == best[1]) * 255).astype(np.uint8)).resize((solid.shape[1], solid.shape[0]))) > 0
        from PIL import ImageFilter
        near = np.asarray(Image.fromarray((near * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0
        a[~near] = 0
    R, G, B = [a[..., i].astype(int) for i in range(3)]
    xs, ys = middle((a[..., 3] > 200) & (R > 120) & (R - G > 75) & (G < 75))
    foot = (np.median(xs), np.median(ys)); print('hawk', r, c, foot, len(xs))
    place(hawk, HAWK_CELL, a, HAWK_SCALE, foot, HAWK_AT, r, c)
hawk.save(os.path.join(OUT, 'hawk-form.webp'), quality=88, method=6)

fx = Image.new('RGBA', (FX_CELL * 4, FX_CELL * 3))
src = key(os.path.join(SRC, 'effects-from-flow.png'), True)
for r, c, a in cells(src):
    h, w = a.shape[:2]
    xs, ys = middle(a[..., 3] > 120)
    if r == 0: foot = ((xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2)
    elif r == 1:
        G, R = a[..., 1].astype(int), a[..., 0].astype(int)
        top = np.nonzero((a[..., 3] > 200) & (G > R + 18))
        line = 972 - h                                                            # the painted ground line, level in all four
        cx = np.median(np.nonzero((a[line-60:line-20, :, 3] > 200) & (G[line-60:line-20] > R[line-60:line-20] + 18))[1])
        yy, xx = np.mgrid[:h, :w]
        d = np.hypot((xx - cx) / 178, (yy - line - 6) / 48)                       # keep an oval of earth, without the ground line
        soft = np.clip((1 - d) / .22, 0, 1)
        keep = np.where(yy < line - 5, 1., soft)
        flat = (abs(yy - line) < 7) & (abs(xx - cx) > 128); keep[flat] = 0
        low = (yy >= line - 16) & (yy < line - 5) & (abs(xx - cx) > 150); keep[low] = 0
        a[..., 3] = (a[..., 3] * keep).astype(np.uint8)
        foot = (cx, line + 8)
    else:
        low = ys > h * .45
        foot = ((xs.min() + xs.max()) / 2, 1360 - 2 * h)
    print('fx', r, c, foot)
    place(fx, FX_CELL, a, FX_SCALE, foot, FX_AT[r], r, c)
fx.save(os.path.join(OUT, 'ability-fx.webp'), quality=88, method=6)
