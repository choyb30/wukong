#!/usr/bin/env python3
"""Pine Terrace ground, a clean snow cliff edge and a tidy plant and animal sheet.
All made from paintings already in the game. Run from the project folder: python3 -I tools/cut-terrace.py
  terrace: art/tex-meadow.webp + art/tex-drift.webp -> art/tex-terrace.webp (frosted grass, repeats without a seam)
  ledge:   art/ledge-snow.webp -> the dark outline along its top becomes soft snow (done once, 2026-12-23; run it only on a fresh cut)
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

def smooth(a, lo, hi):
    t = np.clip((a - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)

def terrace():
    grass = np.asarray(Image.open('art/tex-meadow.webp').convert('RGB'), float) / 255
    snow = np.asarray(Image.open('art/tex-drift.webp').convert('RGB'), float) / 255
    grass, snow = np.tile(grass, (2, 2, 1)), np.tile(snow, (2, 2, 1))   # a bigger picture, so the drifts repeat less often
    h, w = grass.shape[:2]
    light = grass @ [.3, .59, .11]
    # Cool, pale highland grass: most of the green goes, the brush marks stay.
    pale = light[..., None] * .34 + grass * .66
    pale = pale * [.93, .95, 1.10] + [.05, .055, .09]
    # Snow lies in broad drifts. Whole waves per picture, so the edges still meet.
    rng = np.random.default_rng(11)
    y, x = np.mgrid[0:h, 0:w]
    field = np.zeros((h, w))
    for _ in range(60):
        kx, ky = rng.integers(-9, 10), rng.integers(-6, 7)
        if kx or ky:
            field += np.cos(2 * np.pi * (kx * x / w + ky * y / h) + rng.random() * 7) / (1 + .16 * np.hypot(kx, 2 * ky))
    field = (field - field.mean()) / field.std()
    # Tufts poke through, so the edge of each drift follows the painted grass.
    fine = (light - light.mean()) / light.std()
    lay = smooth(field + fine * .30, -.25, 1.0) * .80
    out = pale * (1 - lay[..., None]) + snow * [.97, .98, .985] * lay[..., None]
    Image.fromarray((np.clip(out, 0, 1) * 255).astype('uint8')).save('art/tex-terrace.webp', quality=84)

def ledge():
    im = np.asarray(Image.open('art/ledge-snow.webp').convert('RGBA'), float).copy()
    h, w = im.shape[:2]
    for x in range(w):
        solid = np.nonzero(im[:, x, 3] > 60)[0]
        if not len(solid):
            continue
        t = solid[0]
        # Snow colour just under the outline, then a soft fade into the ground behind.
        base = np.median(im[t + 9:t + 16, x, :3], axis=0)
        for i in range(-3, 14):
            y = t + i
            if y < 0 or y >= h:
                continue
            k = np.clip((i - 6) / 8, 0, 1)
            im[y, x, :3] = base * (1 - k) + im[y, x, :3] * k
            im[y, x, 3] = min(im[y, x, 3], 255 * np.clip((i + 1) / 13, 0, 1) ** 1.2)
    Image.fromarray(im.astype('uint8')).save('art/ledge-snow.webp', quality=92, method=6)

for job in sys.argv[1:] or ['terrace']:
    {'terrace': terrace, 'ledge': ledge}[job]()
