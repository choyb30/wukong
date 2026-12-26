#!/usr/bin/env python3
"""The Home Screen's paintings, one per area: art/home-scene-<area>.webp.

Painted in Google Flow. Each source is four pieces of one painting (top left, top right, bottom left,
bottom right), kept in the project files: python3 -I tools/make-home-areas.py FOLDER [AREA ...]
"""
import os, sys
import numpy as np
from PIL import Image

AREAS = ['foothills', 'peach', 'bamboo', 'frost', 'lingtai', 'palace', 'underworld']
SIZE = (1170, 1470)        # three times as wide as a phone's screen, so it stays sharp
STEP = (575, 675)          # about how far the second piece starts from the first
TRIM = 12                  # rounded corners and the rim of the viewer
STRAY = {'foothills': [(660, 654, 32, 18)]}   # x, y, width, height in the finished picture
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def shift(a, b, guess):
    """Where piece b really starts on piece a (x, y), a few pixels around the guess."""
    best = None
    A, B = a.astype(np.int16)[..., 1], b.astype(np.int16)[..., 1]
    for dy in range(-3, 4):
        for dx in range(-3, 4):
            x, y = guess[0] + dx, guess[1] + dy
            if x < 0 or y < 0:
                continue
            h, w = A.shape[0] - y - 20, A.shape[1] - x - 6
            top = 20 if not y else 0
            d = np.abs(A[y + top:y + h, x + 2:x + w] - B[top:h, 2:w]).mean()
            if best is None or d < best[0]:
                best = (d, x, y)
    return best


for area in sys.argv[2:] or AREAS:
    p = [np.asarray(Image.open(f'{sys.argv[1]}/{area}-{k}.jpg').convert('RGB')) for k in ('tl', 'tr', 'bl', 'br')]
    h, w = p[0].shape[:2]
    right, down = shift(p[0], p[1], (STEP[0], 0)), shift(p[0], p[2], (0, STEP[1]))
    x, y = right[1], down[2]
    whole = np.zeros((y + h, x + w, 3), np.uint8)
    cx, cy = (x + w) // 2, (y + h) // 2
    whole[:cy, :cx] = p[0][:cy, :cx]
    whole[:cy, cx:] = p[1][:cy, cx - x:]
    whole[cy:, :cx] = p[2][cy - y:, :cx]
    whole[cy:, cx:] = p[3][cy - y:, cx - x:]
    pic = Image.fromarray(whole[8 + TRIM:-(9 + TRIM), TRIM:-TRIM])
    k = max(SIZE[0] / pic.width, SIZE[1] / pic.height)
    cut = (SIZE[0] / k, SIZE[1] / k)
    left, top = (pic.width - cut[0]) / 2, (pic.height - cut[1]) / 2
    pic = pic.resize(SIZE, Image.LANCZOS, box=(left, top, left + cut[0], top + cut[1]))
    for x, y, w, h in STRAY.get(area, []):          # stray ink marks: the sky just above goes over them
        pic.paste(pic.crop((x, y - h, x + w, y)), (x, y))
    out = f'{ROOT}/art/home-scene-{area}.webp'
    pic.save(out, quality=84, method=6)
    print(area, 'fit', [round(float(v), 1) for v in right + down], os.path.getsize(out) // 1024, 'KB')
