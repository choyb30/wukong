"""Cuts the small monkeys of the troop (troop.js) from one 4 by 4 sheet on flat magenta (made in Hayden's Flow).
Rows: brown child, pale child, scout, orchard keeper. Columns: standing, step, other step, special pose.
Usage: python3 tools/cut-troop.py sheet.jpg      writes art/troop.webp
"""
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image

W, H = 192, 192          # one cell in art/troop.webp; troop.js has the same numbers
STAND = 176              # height of the standing pose
FEET = 186               # where the feet are in a cell
SPECK = 4e-5             # loose bits smaller than this share of the sheet are noise
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'troop.webp')

im = Image.open(sys.argv[1]).convert('RGB')
a = np.asarray(im).astype(np.float32)
h, w = a.shape[:2]
back = np.median(a[:max(2, h // 80), w // 10:-w // 10].reshape(-1, 3), 0)
pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
full = min(back[0], back[2]) - back[1]
alpha = np.clip(1 - (pink - full * .22) / (full * .58), 0, 1)       # pale pinks (blossom, skin, peaches) stay
alpha[alpha < .15] = 0
for col in range(4):                                                # part neighbours that touch, along the emptiest line between rows
    x0, x1 = col * w // 4, (col + 1) * w // 4
    for row in (1, 2, 3):
        y0 = int(h * (row / 4 - .035)); y1 = int(h * (row / 4 + .035))
        alpha[y0 + int(alpha[y0:y1, x0:x1].sum(1).argmin()), x0:x1] = 0
lab, n = ndimage.label(alpha > 0)
index = np.arange(1, n + 1)
size = ndimage.sum(alpha > .5, lab, index)
middle = ndimage.center_of_mass(alpha > 0, lab, index)
rgb = np.clip((a - back * (1 - alpha[..., None])) / np.maximum(alpha, .05)[..., None], 0, 255)
edge = ndimage.minimum_filter(alpha, 5) < .98                       # pink light only gets into the rim
spill = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, None) * edge
rgb[..., 0] -= spill; rgb[..., 2] -= spill

sheet = Image.new('RGBA', (W * 4, H * 4))
for row in range(4):
    k = None
    for col in range(4):
        keep = [i for i, s, (y, x) in zip(index, size, middle) if s > SPECK * w * h and int(y * 4 / h) == row and int(x * 4 / w) == col]
        m = np.isin(lab, keep)
        ys, xs = np.where(m & (alpha > .5))
        t, b, l, r = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        k = k or STAND / (b - t)
        head = xs[ys < t + (b - t) * .45]                              # the head stays put from frame to frame, the tail doesn't
        centre = head.mean()
        cell = np.dstack([rgb, alpha * 255 * m]).clip(0, 255).astype(np.uint8)[t:b, l:r]
        art = Image.fromarray(cell, 'RGBA').convert('RGBa')
        art = art.resize((round((r - l) * k), round((b - t) * k)), Image.LANCZOS).convert('RGBA')
        x, y = round(W * .58 - (centre - l) * k), FEET - art.height
        if x < 0 or x + art.width > W or y < 0: print('does not fit', row, col, x, x + art.width, y)
        page = Image.new('RGBA', (W, H)); page.paste(art, (x, y))
        sheet.paste(page, (col * W, row * H))
sheet.save(OUT, quality=84, method=6)
print(sheet.size, os.path.getsize(OUT), 'bytes')
