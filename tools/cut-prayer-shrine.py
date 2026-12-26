#!/usr/bin/env python3
"""Cuts the prayer shrine (Google Flow, 2026-12-26) into art/prayer-shrine.webp: four cells in a row, unlit, lit, unlit in
snow, lit in snow. Run: python3 -I tools/cut-prayer-shrine.py prayer-shrine-from-flow.jpg (project files, wukong/prayer-shrine).
With bell-shrine-from-flow.jpg and the word bells after it: art/bell-shrine.webp, two cells, quiet and rung.
The cells must match prayer-shrines.js; the steps touch the bottom of the cell."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
CELL, SCALE = (344, 272), .74
BELLS = sys.argv[2:] == ['bells']
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)
bg = np.median(im[4:20, 20:-20].reshape(-1, 3), axis=0)
m = np.minimum(im[..., 0], im[..., 2]) - im[..., 1]
a = 1 - np.clip((m - 14) / (min(bg[0], bg[2]) - bg[1] - 40), 0, 1)
rgb = np.clip((im - (1 - a[..., None]) * bg) / np.maximum(a[..., None], .05), 0, 255)
spill = np.maximum(0, np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1])
rgb[..., 0] -= spill * .8; rgb[..., 2] -= spill
a = np.clip((a - .15) / .8, 0, 1)
rgba = np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)
rgba[:6] = 0; rgba[-6:] = 0; rgba[:, :6] = 0; rgba[:, -6:] = 0
BOXES = [(30, 404, 520, 795), (560, 404, 1060, 795)] if BELLS else [(30, 20, 520, 402), (560, 20, 1060, 402), (30, 404, 520, 795), (560, 404, 1060, 795)]
out = Image.new('RGBA', (CELL[0] * len(BOXES), CELL[1]))
for n, (x0, y0, x1, y1) in enumerate(BOXES):
    p = rgba[y0:y1, x0:x1]
    ys = np.nonzero((p[..., 3] > 120).sum(1) > 40)[0]
    base = np.nonzero((p[ys[-1] - 30:ys[-1] - 20, :, 3] > 120).any(0))[0]          # the plinth is the middle of the building
    foot = ((base[0] + base[-1]) / 2, ys[-1] + 1); print(n, foot)
    q = Image.fromarray(p).convert('RGBa'); q = q.resize((round(q.width * SCALE), round(q.height * SCALE)), Image.LANCZOS).convert('RGBA')
    one = Image.new('RGBA', CELL); one.paste(q, (round(CELL[0] / 2 - foot[0] * SCALE), round(CELL[1] - 2 - foot[1] * SCALE)))
    out.paste(one, (n * CELL[0], 0))
out.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'bell-shrine.webp' if BELLS else 'prayer-shrine.webp'), quality=90, method=6)
