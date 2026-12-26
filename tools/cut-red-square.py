#!/usr/bin/env python3
"""The small red stamps, painted by Hayden: art/stamp-chars.webp (Today: vow, change, done,
pillar, put away) and art/btn-stamps.webp (in the game: map, wind, menu, pause) and art/menu-close.webp (the X of the menus).

The red square with its cream edge is lifted off the white page and set level. The characters
and pictures come from tools/art-src/stamp-marks.png, ten in a row, white on black.
python3 tools/cut-red-square.py DRAWING     (drawing: project files, wukong/buttons/hayden-red-square.jpg)
"""
import os
import sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
BOX = (1360, 390, 1850, 710)          # where the square is on the page
RISE, LEAN = .135, .33                # how much it climbs to the right, how far its sides lean over
RED, CREAM = np.array((179, 38, 30.)), np.array((243, 226, 190.))
TODAY, GAME = (186, 150), (126, 126)  # one stamp in pixels, three times its size on the screen
MARK = .7                            # height of the character in the stamp

im = np.asarray(Image.open(sys.argv[1]).convert('RGB').crop(BOX)).astype(np.float32)
alpha = np.clip((255 - im[..., 2]) / 48, 0, 1)
alpha[alpha < .12] = 0
red = np.clip((im[..., 0] - im[..., 1] - 22) / 105, 0, 1)
h, w = alpha.shape
way = (1, LEAN, -LEAN * h / 2, -RISE, 1, RISE * w / 2)
both = [np.asarray(Image.fromarray(l).transform((w, h), Image.AFFINE, way, Image.BICUBIC)) for l in (alpha, red)]
ys, xs = np.where((both[1] > .5).sum(1) > 60)[0], np.where((both[1] > .5).sum(0) > 40)[0]
y0, y1, x0, x1 = ys[0] - 18, ys[-1] + 18, xs[0] - 40, xs[-1] + 40
both = [l[max(y0, 0):y1, max(x0, 0):x1] for l in both]


def stamp(mark, size, turn):
    """One stamp. turn flips the painting so that neighbours are not copies."""
    a, r = [np.asarray(Image.fromarray(l[::-1 if turn & 2 else 1, ::-1 if turn & 1 else 1].copy()).resize((size[0] - 4, size[1] - 4), Image.LANCZOS)).clip(0, 1) for l in both]
    a, r = np.pad(a, 2), np.pad(r, 2)
    mid = round(float((r.sum(0) * np.arange(size[0])).sum() / r.sum()))
    s = round(size[1] * MARK / .62)                    # the marks fill about 62% of their picture
    m = Image.new('L', size)
    m.paste(mark.resize((s, s), Image.LANCZOS), (mid - s // 2, (size[1] - s) // 2))
    m = np.asarray(m) / 255.
    r = (r * (1 - m))[..., None]
    a = np.maximum(a, m)
    return np.dstack([CREAM + (RED - CREAM) * r, a * 255]).clip(0, 255).astype(np.uint8)


marks = Image.open(HERE + '/art-src/stamp-marks.png').convert('L')
marks = [marks.crop((i * 150, 0, i * 150 + 150, 150)) for i in range(10)]
for name, size, some in (('stamp-chars', TODAY, marks[:5]), ('btn-stamps', GAME, marks[5:9]), ('menu-close', GAME, marks[9:])):
    row = np.hstack([stamp(m, size, t) for m, t in zip(some, (0, 2, 3, 1, 0))])
    Image.fromarray(row).save(HERE + '/../art/' + name + '.webp', quality=90, method=6)
