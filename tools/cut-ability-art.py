#!/usr/bin/env python3
"""Cuts the painted hawk and the ability effects (Google Flow, 2026-12-26) into
art/hawk-form.webp and art/ability-fx.webp. Run: python3 -I tools/cut-ability-art.py FOLDER
FOLDER holds the *-from-flow.png sheets (project files, wukong/abilities/art-src).
Both sheets are 4 by 3. art/hawk-ways2.webp has the hawk seen from the front, from behind and on both slants. The hawk is lined up on its red scarf, so the body stays still while the wings beat.
The sizes and cells here must match ability-art.js."""
import sys, os
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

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

# The other directions: front, back, front slant, back slant, one row each (wings up, spread, down, strike), then the steep dive.
WAY_W, WAY_H, WAY_SCALE = 340, 300, .63
WAYS = {  # sheet: list of (row, column, box to look in, where the scarf goes)
 'hawk-front-back-from-flow.png': [
  (0, 0, (60, 0, 470, 385), (170, 180)), (0, 1, (530, 40, 1075, 385), (170, 180)), (0, 2, (1075, 130, 1605, 335), (160, 180)),
  (1, 0, (50, 352, 475, 745), (170, 150)), (1, 1, (520, 420, 1085, 745), (171, 150)), (1, 2, (1100, 450, 1590, 745), (170, 150))],
 'hawk-strikes-from-flow.png': [(0, 3, (0, 15, 588, 490), (170, 170)), (4, 0, (588, 10, 990, 450), (170, 150)), (1, 3, (992, 10, 1545, 480), (170, 150))],
 # Row 5: head up before the dive (front, back, front slant, back slant). Row 4: the steep dives, down, up and up on the slant.
 'hawk-head-up-front-from-flow.png': [(5, 0, (10, 12, 545, 400), (170, 135)), (5, 2, (550, 12, 1040, 402), (186, 135))],
 'hawk-head-up-back-from-flow.png': [(5, 1, (6, 12, 545, 372), (170, 125)), (5, 3, (550, 12, 1072, 385), (178, 125)), (4, 1, (190, 415, 350, 797), (170, 105)), (4, 2, (635, 440, 975, 760), (212, 110))],
 'hawk-front-slant-from-flow.png': [(2, 0, (70, 8, 395, 365), (196, 192)), (2, 1, (535, 100, 1074, 315), (181, 192)), (2, 2, (75, 480, 505, 797), (180, 172)), (2, 3, (565, 415, 955, 775), (190, 180))],
 'hawk-back-slant-from-flow.png': [(3, 0, (85, 6, 480, 365), (184, 130)), (3, 1, (545, 75, 1074, 355), (170, 130)), (3, 2, (70, 470, 512, 765), (184, 130)), (3, 3, (575, 410, 1068, 760), (178, 150))]}
SCARF = (150, 52, 46)
WAY_SMALLER = {'hawk-strikes-from-flow.png': .87}                             # this sheet is painted a little bigger

def biggest(a):
    """Only the bird itself: the largest connected piece, with its soft edge."""
    solid = a[..., 3] > 90; seen = np.zeros(solid.shape, bool); best = []
    for y0, x0 in zip(*np.nonzero(solid)):
        if seen[y0, x0]: continue
        q = deque([(y0, x0)]); seen[y0, x0] = True; got = []
        while q:
            y, x = q.popleft(); got.append((y, x))
            for v, u in ((y+1, x), (y-1, x), (y, x+1), (y, x-1)):
                if 0 <= v < solid.shape[0] and 0 <= u < solid.shape[1] and solid[v, u] and not seen[v, u]: seen[v, u] = True; q.append((v, u))
        if len(got) > len(best): best = got
    keep = np.zeros(solid.shape, np.uint8); keep[tuple(np.array(best).T)] = 255
    a[np.asarray(Image.fromarray(keep).filter(ImageFilter.MaxFilter(5))) == 0] = 0
    return a

ways = Image.new('RGBA', (WAY_W * 4, WAY_H * 6))
for name, birds in WAYS.items():
    sheet = key(os.path.join(SRC, name))
    for r, c, (x0, y0, x1, y1), at in birds:
        a = biggest(sheet[y0:y1, x0:x1].copy())
        R, G, B = [a[..., i].astype(int) for i in range(3)]
        red = (a[..., 3] > 200) & (R > 85) & (R - G > 42) & (G < 76)
        xs, ys = middle(red); foot = (np.median(xs), np.median(ys))
        core = np.asarray(Image.fromarray((red * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(15))) > 0
        core &= np.hypot(*(np.mgrid[:a.shape[0], :a.shape[1]] - np.array(foot[::-1])[:, None, None])) < 95
        cloth = red & core
        if 'slant' in name: a[cloth, :3] = np.clip(a[cloth, :3] * (np.array(SCARF) / np.median(a[cloth, :3], axis=0)), 0, 255)     # one red for every sheet
        else:                                                                     # pink left in the soft outlines turns brown
            p = ~core; g = a[..., 1].astype(float); a[..., 0] = np.where(p, np.minimum(a[..., 0], g * 1.42 + 8), a[..., 0]); a[..., 2] = np.where(p, np.minimum(a[..., 2], g * .86 + 2), a[..., 2])
        k = WAY_SCALE * WAY_SMALLER.get(name, 1)
        im = Image.fromarray(a).convert('RGBa'); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA')
        one = Image.new('RGBA', (WAY_W, WAY_H)); one.paste(im, (round(at[0] - foot[0] * k), round(at[1] - foot[1] * k)))
        o = np.asarray(one)[..., 3] > 60; ox = np.nonzero(o.any(0))[0]; oy = np.nonzero(o.any(1))[0]
        print('way', r, c, 'scarf', foot, len(xs), 'cell', ox[0], ox[-1], oy[0], oy[-1])
        ways.paste(one, (c * WAY_W, r * WAY_H))
ways.save(os.path.join(OUT, 'hawk-ways2.webp'), quality=88, method=6)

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
