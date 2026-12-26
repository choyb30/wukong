#!/usr/bin/env python3
"""The small bamboo buttons, painted by Hayden: art/btn-bamboo0.webp and art/btn-bamboo1.webp.

Both keep the shape the pages expect (border-image slices 36 42 36 48): the ends stay as
painted, the plain part between them stretches. 0 has the bamboo's joint at its right end,
1 at its left end, so buttons next to each other are not copies.
python3 tools/cut-bamboo-buttons.py DRAWING   (drawing: project files, wukong/buttons/hayden-bamboo-buttons.jpg)
"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, LEFT, RIGHT = 300, 108, 48, 42                # three times a button on the screen
LINE = 5                                            # how much the outline is thickened, odd number
DEEPER = 1.9                                        # his own lights and darks, made this much stronger
SHADE, STRIP = (171, 126, 70), .2                   # darker strip along the lower edge, share of the height
INK, BAMBOO = (43, 29, 20), (212, 174, 110)
page = Image.open(sys.argv[1]).convert('RGB')


def lift(box, rise):
    """One button off the page, level, 100 pixels high, with everything outside its outline gone."""
    im = page.crop(box)
    w, h = im.size
    im = im.transform((w, h), Image.AFFINE, (1, 0, 0, rise, 1, -rise * w / 2), Image.BICUBIC, fillcolor=(255, 255, 255))
    dark = im.convert('L').point(lambda v: 255 if v < 95 else 0).filter(ImageFilter.MaxFilter(LINE))
    flood = Image.new('L', (w + 2, h + 2), 0)
    flood.paste(dark, (1, 1))
    ImageDraw.floodfill(flood, (0, 0), 128)
    inside = flood.crop((1, 1, w + 1, h + 1)).point(lambda v: 0 if v == 128 else 255)
    rgb = np.asarray(im).astype(np.float32)
    white = np.clip((rgb[..., 2:] - 125) / 55, 0, 1)                    # white paper showing through the brush
    rgb = rgb + (np.array(BAMBOO) - rgb) * white
    rgb = np.array(BAMBOO) + (rgb - np.array(BAMBOO)) * DEEPER
    lie = np.asarray(inside).astype(bool)
    low = np.where(lie.any(0), h - lie[::-1].argmax(0), h)              # lower edge in every column
    wave = 5 * np.sin(np.arange(w) / 37.) + 3 * np.sin(np.arange(w) / 13.)
    deep = np.clip((np.arange(h)[:, None] - (low - h * STRIP + wave)[None]) / 5, 0, 1)[..., None]
    rgb = rgb + (np.array(SHADE) - rgb) * deep * .6
    k = np.asarray(dark.filter(ImageFilter.GaussianBlur(1))).astype(np.float32)[..., None] / 255
    rgb = rgb + (np.array(INK) - rgb) * k
    out = Image.fromarray(np.dstack([rgb, np.asarray(inside)]).clip(0, 255).astype(np.uint8)).crop(inside.getbbox())
    out = out.convert('RGBa').resize((round(out.width * (H - 8) / out.height), H - 8), Image.LANCZOS)
    print('lifted', out.size)
    return out


def part(im, a, b, w):
    return im.crop((a, 0, b, im.height)).resize((w, im.height), Image.LANCZOS)


def button(name, pieces):
    """pieces: (from, to, width) of the lifted button, next to each other."""
    out, x = Image.new('RGBa', (W, H)), 2
    for im, a, b, w in pieces:
        out.paste(part(im, a, b, w), (x, 4))
        x += w
    assert x == W - 2, x
    out.convert('RGBA').save(HERE + '/../art/' + name + '.webp', quality=90, method=6)


one, two = lift((455, 790, 950, 1082), .012), lift((972, 1072, 1424, 1362), .055)
if len(sys.argv) > 2:
    one.convert('RGBA').save(sys.argv[2] + '1.png')
    two.convert('RGBA').save(sys.argv[2] + '2.png')
w1, w2 = one.width, two.width
button('btn-bamboo0', [(two, 0, 46, 46), (two, 46, w2 - 52, W - LEFT - RIGHT), (two, w2 - 52, w2, 40)])
button('btn-bamboo1', [(one, 0, 18, 17), (one, 18, 62, 7), (one, 62, 90, 22), (one, 90, w1 - 40, W - LEFT - RIGHT), (one, w1 - 40, w1, 40)])
