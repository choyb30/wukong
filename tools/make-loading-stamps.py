#!/usr/bin/env python3
"""Real place names on the six loading screens (2026-12-26). The old seals were made-up strokes that
only looked like Chinese. This takes each one out of the painting and puts a red stamp there, made
from Hayden's own painted red square, with the place's name in brush writing, read from top to bottom.

Traditional characters, like the rest of the game. Brush font: Yuji Boku (free, OFL), from
npm pack @fontsource/yuji-boku, saved as one .ttf for each character, named after its code (5357.ttf).
Needs: pip install opencv-python-headless
python3 tools/make-loading-stamps.py OLD_ART FONTS DRAWING
  OLD_ART: folder with the old paintings (git show 02e9273:art/loading/foothills.webp and so on)
  DRAWING: project files, wukong/buttons/hayden-red-square.jpg
"""
import os
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = os.path.dirname(os.path.abspath(__file__)) + '/../art/loading/'
RED, CREAM = np.array((179, 38, 30.)), np.array((243, 226, 190.))
# name: characters, what they say, box of the old seal, stamp's middle x, top and height in the painting
PLACES = {
    'foothills': ('南麓', 'southern foot of the mountain', (108, 176, 194, 262), 151, 172, 176),
    'bamboo': ('竹峽', 'bamboo gorge', (212, 329, 310, 429), 254, 328, 176),
    'frost': ('霜嶺', 'frost ridge', (112, 232, 192, 312), 150, 230, 168),
    'lingtai': ('靈臺', 'Lingtai, "spirit terrace"', (139, 176, 219, 260), 183, 170, 188),
    'peach': ('桃谷', 'peach valley', (176, 598, 254, 676), 208, 592, 168),
    'ravine': ('霧澗', 'misty ravine', (380, 454, 524, 594), 452, 424, 212),
}
WIDE = .56          # width of a stamp as a share of its height
FILL = .74          # width of a character as a share of the stamp's width
BOX = (1360, 390, 1850, 710)          # the red square on Hayden's page, set level as in cut-red-square.py
RISE, LEAN = .135, .33


def square():
    im = np.asarray(Image.open(sys.argv[3]).convert('RGB').crop(BOX)).astype(np.float32)
    alpha = np.clip((255 - im[..., 2]) / 48, 0, 1)
    alpha[alpha < .12] = 0
    red = np.clip((im[..., 0] - im[..., 1] - 22) / 105, 0, 1)
    h, w = alpha.shape
    way = (1, LEAN, -LEAN * h / 2, -RISE, 1, RISE * w / 2)
    both = [np.asarray(Image.fromarray(l).transform((w, h), Image.AFFINE, way, Image.BICUBIC)) for l in (alpha, red)]
    ys, xs = np.where((both[1] > .5).sum(1) > 60)[0], np.where((both[1] > .5).sum(0) > 40)[0]
    y0, y1, x0, x1 = ys[0] - 10, ys[-1] + 10, xs[0] - 14, xs[-1] + 14
    return [l[max(y0, 0):y1, max(x0, 0):x1] for l in both]


def letter(ch, size):
    """One character, cut to its edges and scaled to size x size at most, a little bolder than the font."""
    f = ImageFont.truetype(f'{sys.argv[2]}/{ord(ch):x}.ttf', 600)
    m = Image.new('L', (800, 800))
    ImageDraw.Draw(m).text((400, 400), ch, font=f, anchor='mm', fill=255, stroke_width=5, stroke_fill=255)
    m = m.crop(m.getbbox())
    k = size / max(m.size)
    return m.resize((round(m.width * k), round(m.height * k)), Image.LANCZOS)


def stamp(word, h, turn):
    w = round(h * WIDE)
    # the square stands on end, so that its brush hairs run off at the top and the bottom
    a, r = [np.asarray(Image.fromarray(np.rot90(l)[::-1 if turn & 1 else 1, ::-1 if turn & 2 else 1].copy()).resize((w, h), Image.LANCZOS)).clip(0, 1) for l in both]
    m, size = Image.new('L', (w, h)), round(w * FILL)
    for i, ch in enumerate(word):
        q = letter(ch, size)
        y = round(h * (.29 + .42 * i))
        m.paste(q, ((w - q.width) // 2, y - q.height // 2))
    # full red close round the characters, so that the dry end of the brush never eats into them
    hairs = np.random.default_rng(turn).random(w)[None] * .5 + np.random.default_rng(turn + 9).random((h // 9 + 1, w)).repeat(9, 0)[:h] * .3
    near = np.asarray(m.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(4))) / 255.
    near = np.clip((near - .12 - hairs * .5) * 6, 0, 1)
    m = np.asarray(m) / 255.
    r, a = np.maximum(r, near), np.maximum(a, near)
    r = (r * (1 - m))[..., None]
    return CREAM + (RED - CREAM) * r, a[..., None]


def clean(im, box, name):
    """Takes the old seal out and carries the painted sky across, with its paper grain."""
    x0, y0, x1, y1 = box
    p = 60
    part = im[y0 - p:y1 + p, x0 - p:x1 + p].copy()
    mask = np.zeros(part.shape[:2], np.uint8)
    mask[p:-p, p:-p] = 255
    if name == 'peach':                                # its title line ran on under the seal: end it at the title
        y, x = 678 - (y0 - p), 178 - (x0 - p)
        mask[y - 2:y + 14, x - 8:274 - (x0 - p)] = 255
    out = cv2.inpaint(part, mask, 9, cv2.INPAINT_TELEA).astype(np.float32)
    soft = cv2.GaussianBlur(out, (0, 0), 7)
    grain = np.random.default_rng(3).normal(0, 1.6, part.shape[:2])[..., None]
    k = cv2.GaussianBlur(mask, (0, 0), 3)[..., None] / 255.
    im[y0 - p:y1 + p, x0 - p:x1 + p] = np.clip(out * (1 - k) + (soft + grain) * k, 0, 255).astype(np.uint8)


def bare_flags(im):
    """Two flags of the frost painting carried made-up writing too: plain torn cloth now."""
    for mark in ([(495, 1005), (522, 1005), (528, 1040), (522, 1048), (503, 1040)], [(618, 1068), (646, 1072), (657, 1112), (651, 1119), (634, 1110), (619, 1090)]):
        area = np.zeros(im.shape[:2], np.uint8)
        cv2.fillPoly(area, [np.array(mark)], 255)
        im[:] = cv2.inpaint(im, area, 4, cv2.INPAINT_TELEA)


both = square()
for i, (name, (word, _, box, cx, top, h)) in enumerate(PLACES.items()):
    im = np.asarray(Image.open(f'{sys.argv[1]}/{name}.webp').convert('RGB')).copy()
    clean(im, box, name)
    if name == 'frost':
        bare_flags(im)
    if '--clean' not in sys.argv:
        c, a = stamp(word, h, i % 4)
        x = cx - c.shape[1] // 2
        here = im[top:top + h, x:x + c.shape[1]]
        here[:] = np.clip(here * (1 - a) + c * a, 0, 255).astype(np.uint8)
    Image.fromarray(im).save(f'{OUT}{name}-2.webp', quality=90, method=6)
