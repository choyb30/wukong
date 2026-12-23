#!/usr/bin/env python3
"""Cleans art/biome-flora.webp: takes off printed labels, their boxes and scraps of the pictures next door.
Run from the project folder: python3 -I tools/clean-flora.py  (safe to run again)"""
import re, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC = 'art/biome-flora.webp'
rects = json.loads(re.search(r'biomeRects=(\{.*?\})', open('app.js').read()).group(1))
# Cells where a scrap is big or touches the picture: only this part of the cell is kept (left, top, right, bottom).
KEEP = json.loads(open('tools/clean-flora.json').read())
GAPS = 'jujube silvergrass persimmon peony wisteria willow reeds waterfern ginseng cypress rhododendron juniper'.split()
im = np.asarray(Image.open(SRC).convert('RGBA')).copy()
out = np.zeros_like(im)
for name, (x, y, w, h) in rects.items():
    cell = im[y:y + h, x:x + w].copy()
    if name in KEEP:
        l, t, r, b = KEEP[name]
        m = np.zeros(cell.shape[:2], bool); m[t:b, l:r] = True
        cell[~m] = 0
    lab, n = nd.label(cell[..., 3] > 30, np.ones((3, 3)))
    if n:
        size = nd.sum(np.ones(lab.shape), lab, range(1, n + 1))
        keep = np.isin(lab, 1 + np.nonzero(size > max(size) * .02)[0])
        cell[~nd.binary_dilation(keep, iterations=1)] = 0
    if name in GAPS:   # paper left showing between the leaves
        rgb = cell[..., :3].astype(int)
        paper = (rgb.min(2) > 222) & (rgb.max(2) - rgb.min(2) < 26) & (cell[..., 3] > 0)
        spots, n = nd.label(paper)
        if n:
            size = nd.sum(paper, spots, range(1, n + 1))
            cell[nd.binary_dilation(np.isin(spots, 1 + np.nonzero(size > 14)[0]))] = 0
    out[y:y + h, x:x + w] = cell
Image.fromarray(out).save(SRC, quality=94, method=6, exact=False)
