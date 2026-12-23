"""Cuts the art of quest 9 (The road north) from Hayden's Gemini sheets, 3 by 2 on flat magenta.
Usage: python3 -I tools/cut-north-road.py folder-with-the-sheets
Writes art/mob-watchman.webp (4 by 4 cells: fight poses, running, patrol front and back, bell and knocked out)
and art/north-*.webp (Elder Gibbon in his cage, two snowy bushes, stones, sled).
"""
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image

SRC = sys.argv[1]
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
CELL_W, CELL_H, AX, AY = 300, 256, 146, 236      # same cell as the other running mobs
BODY = .80                                        # sheet pixels to cell pixels, at 914 pixels wide


def cut(sheet, col, row):
    """One picture with the pink taken out, still at the size of its sheet."""
    w, h = sheet.size
    a = np.asarray(sheet.crop((col * w // 3, row * h // 2, (col + 1) * w // 3, (row + 1) * h // 2))).astype(np.float32)
    back = np.median(a[:8].reshape(-1, 3), 0)
    pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    full = min(back[0], back[2]) - back[1]
    alpha = np.clip(1 - (pink - full * .12) / (full * .6), 0, 1)
    alpha[alpha < .15] = 0
    lab, n = ndimage.label(alpha > 0)
    size = ndimage.sum(alpha > .5, lab, np.arange(1, n + 1))
    alpha[~np.isin(lab, 1 + np.flatnonzero(size > max(60, size.max() * .004)))] = 0
    rgb = np.clip((a - back * (1 - alpha[..., None])) / np.maximum(alpha, .05)[..., None], 0, 255)
    spill = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, None) * (ndimage.minimum_filter(alpha, 7) < .98)
    rgb[..., 0] -= spill
    rgb[..., 2] -= spill
    im = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')
    return im.crop(Image.fromarray((alpha > .3).astype(np.uint8) * 255).getbbox())


def waist(im):
    """Middle of the red sash, so every pose turns on the same point."""
    a = np.asarray(im).astype(int)
    red = (a[..., 3] > 200) & (a[..., 0] > 110) & (a[..., 0] > a[..., 1] * 2.1) & (a[..., 0] > a[..., 2] * 1.9)
    return np.median(np.nonzero(red)[1])


patrol = Image.open(os.path.join(SRC, 'guard-patrol.jpg')).convert('RGB')
fight = Image.open(os.path.join(SRC, 'guard-fight.png')).convert('RGB')
props = Image.open(os.path.join(SRC, 'elder-and-props.jpg')).convert('RGB')

F = [cut(fight, i % 3, i // 3) for i in range(6)]
P = [cut(patrol, i % 3, i // 3) for i in range(6)]
kf, kp = BODY * 914 / fight.width, BODY * 914 / patrol.width
rows = [[(F[0], kf), (F[1], kf), (F[2], kf), (F[3], kf)],
        [(F[4], kf), (F[5], kf), (F[4], kf), (F[5], kf)],
        [(P[0], kp), (P[1], kp), (P[2], kp), (P[3], kp)],
        [(P[4], kp), (P[5], kp)]]
out = Image.new('RGBA', (CELL_W * 4, CELL_H * 4))
for y, line in enumerate(rows):
    for x, (im, k) in enumerate(line):
        mid = im.width / 2 if im is P[5] else waist(im)
        s = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        left, top = round(AX - mid * k), AY - s.height
        print('pose', y, x, s.size, 'left', left, 'top', top, 'right', left + s.width)
        cell = Image.new('RGBA', (CELL_W, CELL_H))
        cell.alpha_composite(s, (max(0, left), max(0, top)))
        out.paste(cell, (x * CELL_W, y * CELL_H))
out.save(os.path.join(ART, 'mob-watchman.webp'), quality=88, method=6)

for name, col, row, tall in (('elder', 0, 0, 260), ('bush1', 2, 0, 190), ('bush2', 0, 1, 190), ('stones', 1, 1, 130), ('sled', 2, 1, 190)):
    im = cut(props, col, row)
    im = im.resize((round(im.width * tall / im.height), tall), Image.LANCZOS)
    im.save(os.path.join(ART, f'north-{name}.webp'), quality=88, method=6)
    print(name, im.size)
