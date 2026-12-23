"""Cuts one building from a 3 by 2 sheet on flat magenta (made in Hayden's Gemini).
Usage: python3 tools/cut-buildings.py sheet.jpg column row height out.webp      column and row count from 0
Sheets: /mnt/project-files/wukong/new-buildings/. The lodge behind the back gate: buildings-snow.jpg 2 0 300 art/lodge-snow.webp
"""
import sys
import numpy as np
from scipy import ndimage
from PIL import Image

src, col, row, tall, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
im = Image.open(src).convert('RGB')
w, h = im.size
a = np.asarray(im.crop((col * w // 3, row * h // 2, (col + 1) * w // 3, (row + 1) * h // 2))).astype(np.float32)
back = np.median(a[:12].reshape(-1, 3), 0)
pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
full = min(back[0], back[2]) - back[1]
alpha = np.clip(1 - (pink - full * .12) / (full * .6), 0, 1)
alpha[alpha < .15] = 0
lab, n = ndimage.label(alpha > 0)
size = ndimage.sum(alpha > .5, lab, np.arange(1, n + 1))
alpha[~np.isin(lab, 1 + np.flatnonzero(size > 150))] = 0            # loose specks
rgb = np.clip((a - back * (1 - alpha[..., None])) / np.maximum(alpha, .05)[..., None], 0, 255)
spill = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, None) * (ndimage.minimum_filter(alpha, 7) < .98)
rgb[..., 0] -= spill; rgb[..., 2] -= spill                          # pink light at the rim
cut = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')
cut = cut.crop(Image.fromarray((alpha > .3).astype(np.uint8) * 255).getbbox())
cut = cut.resize((round(cut.width * tall / cut.height), tall), Image.LANCZOS)
cut.save(out, quality=88, method=6)
print(out, cut.size)
