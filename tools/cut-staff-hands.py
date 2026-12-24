#!/usr/bin/env python3
"""Cuts his painted hand closed around the staff out of the fighting sheets (Flow) into art/staff-hands.webp:
five cells of 60 x 60, one per form, in the order of FORMS. staff-moves.js lays it over the staff while he runs
seen from the front or behind, because the running pictures only have empty fists there.
Usage: python3 -I tools/cut-staff-hands.py <folder with <form>-moves.png>"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

FORMS = ['awakening', 'infant', 'disciple', 'warrior', 'monkeyking']
CELL = 60
AT = {'awakening': (1977, 291)}         # top left of the cell in the sheet (his front hand in the guard pose)
AT_REST = (1976, 291)
# The outline of the hand inside the cell.
HAND = {'awakening': [(8, 27), (13, 17), (20, 12), (29, 10.5), (37, 13), (44, 19), (48.5, 28), (47.5, 35), (43, 42), (38, 46.5), (31, 47), (23, 44), (16, 41), (9, 37), (7.5, 32)]}
HAND_REST = [(11, 28), (14, 21), (19, 15.5), (24, 13), (31, 16), (38, 19.5), (45, 24), (47.5, 29), (47.5, 36), (46, 41), (42, 45), (35, 45.5), (27, 43.5), (18, 41), (11.5, 38), (10.5, 33)]
LIGHT = 1.13                            # the sheets are a little darker than the running pictures
LINE = (44, 28, 18)                     # the thin dark line around it, like the rest of the drawing

def mask(points, grow=0):
    big = Image.new('L', (CELL * 8, CELL * 8))
    ImageDraw.Draw(big).polygon([(x * 8, y * 8) for x, y in points], fill=255)
    big = big.filter(ImageFilter.GaussianBlur(12)).point(lambda v: 255 if v > 127 else 0)      # round corners
    if grow: big = big.filter(ImageFilter.MaxFilter(grow * 16 + 1))
    return np.asarray(big.resize((CELL, CELL), Image.LANCZOS), float) / 255

def main(folder):
    out = Image.new('RGBA', (CELL * len(FORMS), CELL))
    for i, form in enumerate(FORMS):
        x, y = AT.get(form, AT_REST)
        rgb = np.asarray(Image.open(os.path.join(folder, form + '-moves.png')).convert('RGB').crop((x, y, x + CELL, y + CELL)), float)
        green = np.clip((rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2]) - 4) / 30, 0, 1)[..., None]
        points = HAND.get(form, HAND_REST)
        inner = mask(points)[..., None]
        ink = inner * (1 - green)
        rgb = np.clip(rgb * LIGHT, 0, 255) * ink + np.array(LINE) * (1 - ink)
        out.paste(Image.fromarray(np.dstack([rgb, mask(points, 1) * 255]).round().astype('uint8'), 'RGBA'), (i * CELL, 0))
    out.save('art/staff-hands.webp', quality=92, method=6)

main(sys.argv[1])
