#!/usr/bin/env python3
"""The main red button, painted by Hayden: art/red-brush.webp.

The stroke is lifted off its white page, set level and given the button's shape.
python3 tools/cut-red-brush.py DRAWING [OUT]     (drawing: project files, wukong/buttons/hayden-red-brush.jpg)
"""
import sys
import numpy as np
from PIL import Image

RISE = .068                 # how much the stroke climbs to the right in the drawing
LEAN = .14                  # half of how far its two ends lean over
SIZE = (1080, 290)          # three times the button on a phone
RED = (179, 38, 30)         # seal red, the darkest the paint gets

im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)
paint = 255 - im[..., 1:].min(2)                       # white page 0, full paint about 220
alpha = np.clip(paint / 190, 0, 1)
alpha[alpha < .06] = 0
h, w = alpha.shape
deep = np.clip((paint - 150) / 75, 0, 1)
level = (1, -LEAN, LEAN * h * .28, -RISE, 1, RISE * w * .3)      # where each finished pixel comes from
both = np.dstack([np.asarray(Image.fromarray(l).transform((w, h), Image.AFFINE, level, Image.BICUBIC)) for l in (alpha, deep)])
solid = both[..., 0] > .5
ys, xs = np.where(solid.sum(1) > 120)[0], np.where(solid.sum(0) > 25)[0]
both = both[max(ys[0] - 6, 0):ys[-1] + 10, max(xs[0] - 14, 0):xs[-1] + 14]
both = np.dstack([np.asarray(Image.fromarray(both[..., k]).resize(SIZE, Image.LANCZOS)) for k in (0, 1)]).clip(0, 1)
a, deep = both[..., :1], both[..., 1:]
light = np.array(RED, np.float32) * .64 + np.array((214, 84, 66), np.float32) * .36
rgb = light + (np.array(RED, np.float32) * .96 - light) * deep
out = np.dstack([np.broadcast_to(rgb, a.shape[:2] + (3,)), a[..., 0] * 255]).clip(0, 255).astype(np.uint8)
Image.fromarray(out).save(sys.argv[2] if len(sys.argv) > 2 else 'art/red-brush.webp', quality=88, method=6)
