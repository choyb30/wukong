"""Cuts the home-screen Awakening sheet into the two files the Today card draws.
art-src/home-awakening-sheet.webp: 4 rows (loose, snug, tight, relief) of 4 poses.
art/home-awakening.webp     4x4 poses, 360 px cells, feet on the bottom edge.
art/home-awakening-fx.webp  4x4 glows, 180 px cells: gold for row 0, gold for row 3,
                            red for row 2, then the red-hot metal for row 2.
Run from the game folder: python3 tools/cut-home-awakening.py"""
from PIL import Image, ImageChops, ImageDraw, ImageFilter
import numpy as np

CELL, STEP, LEFT = 360, 680, 140
FEET = [370, 752, 1134, 1517]
# Centre of the headband curl in each pose, so gold elsewhere is never lit up.
CURL = [[(220, 42)] * 4,
        [(220, 46), (222, 46), (215, 46), (231, 46)],
        [(235, 68), (246, 85), (250, 90), (198, 60)],
        [(222, 48), (222, 48), (222, 48), (221, 48)]]

sheet = Image.open('tools/art-src/home-awakening-sheet.webp').convert('RGBA')
poses = Image.new('RGBA', (CELL * 4, CELL * 4))
bands = {}
for r in range(4):
    for c in range(4):
        x, top = STEP * c + LEFT, FEET[r] - CELL + 6
        a = np.array(sheet.crop((x, top, x + CELL, top + CELL)))
        if r and top < FEET[r - 1]:
            a[:FEET[r - 1] + 4 - top] = 0  # feet of the row above
        f = a.astype(float)
        R, G, B, A = (f[..., k] for k in range(4))
        gold = (A > 150) & (R > 165) & (G > 125) & (B < 125) & (G * 100 > R * 74) & (R - B > 70)
        gold[150:] = False
        # Skirt: teal on the sheet, tan cloth in the game.
        t = np.clip((B - R + 26) / 16, 0, 1)
        t[:190] = 0
        light = R * .25 + G * .5 + B * .25
        for k, m in enumerate((1.62, 1.40, 1.05)):
            f[..., k] = f[..., k] * (1 - t) + np.clip(light * m, 0, 255) * t
        poses.paste(Image.fromarray(f.astype('uint8')), (c * CELL, r * CELL))
        band = Image.fromarray((gold * 255).astype('uint8'))
        for flt in (ImageFilter.MaxFilter(3), ImageFilter.MinFilter(3), ImageFilter.MaxFilter(3)):
            band = band.filter(flt)
        cx, cy = CURL[r][c]
        near = Image.new('L', band.size)
        ImageDraw.Draw(near).ellipse((cx - 85, cy - 20, cx + 48, cy + 30), fill=255)
        bands[r, c] = ImageChops.multiply(band, near)


def glow(mask, colour, wide):
    big, small = (np.array(mask.filter(ImageFilter.GaussianBlur(s))) / 255. for s in (17, 4))
    out = np.zeros((CELL, CELL, 4), 'uint8')
    out[..., :3] = colour
    out[..., 3] = np.clip(big * wide + small * .75, 0, .92) * 255
    return Image.fromarray(out)


def metal(mask):
    out = np.zeros((CELL, CELL, 4), 'uint8')
    out[..., :3] = (255, 115, 40)
    out[..., 3] = np.array(mask) * .7
    return Image.fromarray(out)


fx = Image.new('RGBA', (CELL * 4, CELL * 4))
for c in range(4):
    for row, img in enumerate((glow(bands[0, c], (255, 205, 90), 2.7), glow(bands[3, c], (255, 205, 90), 2.7),
                               glow(bands[2, c], (255, 60, 25), 3.6), metal(bands[2, c]))):
        fx.paste(img, (c * CELL, row * CELL))
poses.save('art/home-awakening.webp', quality=88, method=6)
fx.resize((CELL * 2, CELL * 2), Image.LANCZOS).save('art/home-awakening-fx.webp', quality=80, method=6)
