"""Cuts the Body, Mind, Spirit and Grace Scroll icons from one 2 by 2 sheet on flat magenta (made in Hayden's Flow).
Usage: python3 tools/cut-vow-icons.py sheet.jpg      writes art/vow-body.webp, vow-mind, vow-spirit, vow-scroll
"""
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image, ImageFilter

SIZE = 168          # pixels; shown at 18 to 84 on the page
SPECK = 3e-5        # a loose bit smaller than this share of the sheet is noise
MARGIN = 4          # empty edge round each icon
NAMES = [['body', 'mind'], ['spirit', 'scroll']]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')

im = Image.open(sys.argv[1]).convert('RGB')
a = np.asarray(im).astype(np.float32)
h, w = a.shape[:2]
back = np.median(a[:h // 40, w // 10:-w // 10].reshape(-1, 3), 0)
pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]                     # how magenta a pixel is
alpha = np.clip(1 - (pink - 12) / (min(back[0], back[2]) - back[1] - 40), 0, 1)
alpha[alpha < .15] = 0
lab, n = ndimage.label(alpha > 0)                                         # specks of background noise go, the staff's sparks stay
size = ndimage.sum(alpha > .5, lab, range(n + 1))
alpha[size[lab] < SPECK * w * w] = 0
rgb = np.clip((a - back * (1 - alpha[..., None])) / np.maximum(alpha, .05)[..., None], 0, 255)
spill = np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1]              # pink left on the rim
rgb[..., 0] -= np.clip(spill, 0, None); rgb[..., 2] -= np.clip(spill, 0, None)
cut = Image.fromarray(np.dstack([rgb, alpha * 255]).clip(0, 255).astype(np.uint8), 'RGBA')

for row in range(2):
    for col in range(2):
        q = cut.crop((col * w // 2, row * h // 2, (col + 1) * w // 2, (row + 1) * h // 2))
        solid = q.getchannel('A').filter(ImageFilter.MedianFilter(5)).point(lambda v: 255 if v > 90 else 0)
        q = q.crop(solid.getbbox())
        k = (SIZE - 2 * MARGIN) / max(q.size)
        q = q.convert('RGBa').resize((round(q.width * k), round(q.height * k)), Image.LANCZOS).convert('RGBA')
        page = Image.new('RGBA', (SIZE, SIZE))
        page.paste(q, ((SIZE - q.width) // 2, (SIZE - q.height) // 2))
        path = os.path.join(OUT, f'vow-{NAMES[row][col]}.webp')
        page.save(path, quality=86, method=6)
        print(NAMES[row][col], q.size, os.path.getsize(path), 'bytes')
