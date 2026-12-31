"""Cuts the five stages of a vow's peach tree and the peach from one 3 by 2 sheet on flat magenta (made with Gemini, 2026-12-31).
Usage: python3 tools/cut-peach-trees.py sheet.png      writes art/vow-trees.webp, six squares side by side: seed, sprout, young, rooted, blossom, peach
"""
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image

SIZE = 300          # one square
MARGIN = 6
SHARE = [1, 1, 1, 1, 1, .92]   # how much of its square each one fills
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'vow-trees.webp')

a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)
h, w = a.shape[:2]
back = np.median(a[:h // 40].reshape(-1, 3), 0)
pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
top = min(back[0], back[2]) - back[1]
alpha = np.clip(1 - (pink - 60) / (top - 90), 0, 1)       # the blossom itself is a soft pink: it stays
alpha[alpha < .12] = 0
lab, n = ndimage.label(alpha > 0)
size = ndimage.sum(alpha > .5, lab, range(n + 1))
alpha[size[lab] < 400] = 0
rgb = np.clip((a - back * (1 - alpha[..., None])) / np.maximum(alpha, .05)[..., None], 0, 255)
rim = ndimage.minimum_filter(alpha, 7) < .5               # only the edge is cleaned of magenta
spill = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, None) * rim
rgb[..., 0] -= spill; rgb[..., 2] -= spill
cut = Image.fromarray(np.dstack([rgb, alpha * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
page = Image.new('RGBA', (SIZE * 6, SIZE))
for i in range(6):
    c, r = i % 3, i // 3
    q = cut.crop((c * w // 3, 0 if not r else 345, (c + 1) * w // 3, 345 if not r else h))
    q = q.crop(q.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox())
    k = (SIZE - 2 * MARGIN) * SHARE[i] / max(q.size)
    q = q.convert('RGBa').resize((round(q.width * k), round(q.height * k)), Image.LANCZOS).convert('RGBA')
    page.paste(q, (i * SIZE + (SIZE - q.width) // 2, SIZE - MARGIN - q.height if i < 5 else (SIZE - q.height) // 2))
page.save(OUT, quality=88, method=6)
print(os.path.getsize(OUT))
