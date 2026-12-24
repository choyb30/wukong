#!/usr/bin/env python3
"""Cuts his painted hand closed around the staff into art/staff-hands.webp: two rows of five cells of 60 x 60,
one per form, in the order of FORMS. staff-moves.js lays them over the staff while he runs.
Row 0, seen from behind: the back of his hand, from his own running pictures seen from the side (art/form-*.webp).
Row 1, seen from the front: the palm side with the fingers curled over the staff, from the fighting sheets (Flow),
the pose with the staff over his head.
Usage: python3 -I tools/cut-staff-hands.py <folder with <form>-moves.png>   (from the game folder)"""
import sys, os, re, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

FORMS = ['awakening', 'infant', 'disciple', 'warrior', 'monkeyking']
CELL = 60
# Back of the hand: [picture, middle of the fist in it, outline from that middle], in the picture's own pixels.
BACK = {
  'awakening':  ('awakening-run', (337, 385.5), [(-13.7, -2), (-12, -6.5), (-7.5, -9.5), (0, -10.5), (6, -9.5), (9, -6), (10.2, -1.5), (9.4, 3.1), (5.6, 7.5), (.6, 9), (-6.2, 6.9), (-11.9, 3.1)]),
  'infant':     ('infant', None, [(-11.9, -3), (-10.5, -7.5), (-6.5, -11.5), (0, -12.5), (5, -11.5), (8, -8), (9.5, -4), (9.5, 1.5), (5.7, 8.6), (.7, 9.6), (-5.7, 8), (-11.3, 3)]),
  'disciple':   ('disciple', None, [(-14.7, -2), (-13, -6), (-8, -9.5), (-2, -10.8), (3.5, -10), (6.5, -6.5), (8.2, -2), (8, 3), (3.6, 9.4), (-1.4, 10.2), (-8.6, 8), (-14.4, 3.6)]),
  'warrior':    ('warrior', None, [(-10.5, -1.5), (-9, -5.5), (-5, -8.3), (0, -9.3), (5.7, -8.8), (8.5, -6), (10.6, -1.4), (9.4, 3.6), (5.7, 8), (0, 8.8), (-7.2, 6.4), (-10.5, 1.5)]),
  'monkeyking': ('monkeyking', None, [(-11.6, -1), (-10.3, -5), (-6.5, -8.5), (-1, -10), (4, -9.5), (6.8, -6.5), (8, -2), (8, 4.3), (4.3, 10.4), (-1.4, 11), (-8.6, 8.7), (-11.6, 3.6)]),
}
# The dark gap of the empty fist, between his thumb and fingers: painted over, because the staff fills it. In cell pixels.
GAP = {
  'awakening':  [(36, 22), (39.5, 23), (40, 29), (38, 35), (35, 37.5), (31.5, 37), (31, 32), (33, 26)],
  'infant':     [(37, 24), (40.5, 25), (41.5, 31), (40.5, 37), (37, 38), (35.5, 32)],
  'disciple':   [(33, 23), (37, 22), (37.5, 30), (36, 37), (31.5, 40), (30, 34), (31, 27)],
  'warrior':    [(36, 22), (39, 22), (40, 28), (39, 33), (36, 38), (33.5, 36), (33.5, 28)],
  'monkeyking': [(35, 26), (38.5, 27), (39, 34), (36.5, 41), (33.5, 41), (33, 34)],
}
WIDE = 40                               # how many of those pixels fill a cell
PALM_AT = (1273, 1154)
PALM = [(11, 27), (12, 18), (20, 13), (28, 9), (38, 8), (46, 9.5), (50, 15), (50.5, 21), (53.5, 28), (51, 36), (46, 43), (40, 47), (32, 49), (22, 48), (15, 46.5), (14, 39), (13, 33)]
PALM_DOWN = {'disciple': 1.5}           # in his picture the hand is this much lower
LIGHT = 1.13                            # the sheets are a little darker than the running pictures
LINE = (44, 28, 18)                     # the thin dark line around it, like the rest of the drawing

def mask(points, grow=0):
    big = Image.new('L', (CELL * 8, CELL * 8))
    ImageDraw.Draw(big).polygon([(x * 8, y * 8) for x, y in points], fill=255)
    big = big.filter(ImageFilter.GaussianBlur(12)).point(lambda v: 255 if v > 127 else 0)      # round corners
    if grow: big = big.filter(ImageFilter.MaxFilter(grow * 16 + 1))
    return np.asarray(big.resize((CELL, CELL), Image.LANCZOS), float) / 255

def cell(sheet, at, points):
    x, y = at
    rgb = np.asarray(sheet.crop((x, y, x + CELL, y + CELL)), float)
    green = np.clip((rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2]) - 4) / 30, 0, 1)[..., None]
    ink = mask(points)[..., None] * (1 - green)
    rgb = np.clip(rgb * LIGHT, 0, 255) * ink + np.array(LINE) * (1 - ink)
    return Image.fromarray(np.dstack([rgb, mask(points, 1) * 255]).round().astype('uint8'), 'RGBA')

def fill(rgb, points):
    """Paints an area over with the skin around it: every pixel in it becomes the average of its neighbours."""
    inside = mask(points) > .5
    for _ in range(600):
        near = (np.roll(rgb, 1, 0) + np.roll(rgb, -1, 0) + np.roll(rgb, 1, 1) + np.roll(rgb, -1, 1)) / 4
        rgb[inside] = near[inside]

def back(form):
    """His fist from the first running picture; where that is comes from the tables in the game."""
    name, middle, outline = BACK[form]
    if middle is None:
        frame = json.loads(re.search(r'\n  ' + form + r':(\{.*?"runup0".*?\})', open('wukong-forms.js').read()).group(1))['run0']
        moves = open('staff-moves.js').read()
        hand = json.loads(re.search(r'\n  ' + form + r':(\{.*?\})', moves[moves.index('const hands={'):]).group(1))['run0']
        middle = (frame[0] + frame[4] + hand[0], frame[1] + frame[5] + hand[1])
    x, y = middle[0] - WIDE / 2, middle[1] - WIDE / 2
    big = Image.open('art/form-' + name + '.webp').convert('RGBA').transform((CELL, CELL), Image.AFFINE, (WIDE / CELL, 0, x, 0, WIDE / CELL, y), Image.BICUBIC)
    big = np.asarray(big, float).copy()
    points = [((px + WIDE / 2) * CELL / WIDE, (py + WIDE / 2) * CELL / WIDE) for px, py in outline]
    fill(big[..., :3], GAP[form])
    if form == 'awakening':             # drawn with a clear line all round, so his hand gets one too
        ink = (mask([(x + (30 - x) * .07, y + (30 - y) * .07) for x, y in points]) * big[..., 3] / 255)[..., None]
        big[..., :3] = big[..., :3] * ink + np.array(LINE) * (1 - ink)
        big[..., 3] = mask(points) * 255
    else: big[..., 3] *= mask(points)
    return Image.fromarray(big.round().astype('uint8'), 'RGBA')

def main(folder):
    out = Image.new('RGBA', (CELL * len(FORMS), CELL * 2))
    for i, form in enumerate(FORMS):
        out.paste(back(form), (i * CELL, 0))
        sheet = Image.open(os.path.join(folder, form + '-moves.png')).convert('RGB')
        down = PALM_DOWN.get(form, 0)
        out.paste(cell(sheet, PALM_AT, [(x, y + down) for x, y in PALM]), (i * CELL, CELL))
    out.save('art/staff-hands.webp', quality=92, method=6)

main(sys.argv[1])
