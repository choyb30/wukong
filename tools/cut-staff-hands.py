#!/usr/bin/env python3
"""Cuts his painted hand closed around the staff into art/staff-hands.webp: two rows of five cells of CELL x CELL,
one per form, in the order of FORMS. staff-moves.js lays them over the staff while he runs.
Row 0, seen from behind: the back of his hand. Row 1, seen from the front: the palm side with the fingers over the staff.
Source: tools/art-src/staff-hands.webp, painted in Google Flow. Usage: python3 -I tools/cut-staff-hands.py   (from the game folder)"""
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image, ImageDraw, ImageFilter

FORMS = ['awakening', 'infant', 'disciple', 'warrior', 'monkeyking']
CELL = 96
WIDE = 108                              # how many pixels of the painting fill a cell
LINE = (44, 28, 18)                     # the thin dark line around the cut edge
# Per form: [where the staff goes through the hand, outline of the hand], in pixels of the painting.
# The outline starts just under the cuff.
BACK = {
  'awakening':  [(114, 250), [(80, 211), (76, 240), (76, 253), (85, 271), (96, 280), (115, 284), (131, 287), (140, 280), (147, 268), (156, 256), (157, 242), (156, 229), (148, 216), (141, 208)]],
  'infant':     [(324, 250), [(298, 200), (288, 222), (284, 245), (288, 261), (306, 277), (322, 283), (341, 291), (352, 285), (357, 269), (367, 257), (371, 242), (365, 226), (352, 212), (344, 198)]],
  'disciple':   [(530, 250), [(496, 198), (490, 222), (488, 250), (491, 266), (504, 279), (524, 286), (545, 290), (554, 284), (560, 269), (571, 257), (574, 242), (571, 229), (556, 211), (547, 197)]],
  'warrior':    [(734, 250), [(698, 195), (691, 222), (687, 242), (690, 260), (703, 276), (726, 284), (745, 291), (757, 285), (763, 270), (772, 258), (774, 240), (771, 222), (757, 208), (749, 196)]],
  'monkeyking': [(937, 250), [(903, 195), (896, 216), (890, 242), (893, 258), (909, 276), (926, 284), (952, 291), (961, 284), (967, 270), (977, 258), (980, 240), (976, 222), (966, 203), (965, 196)]],
}
PALM = {
  'awakening':  [(124, 654), [(88, 618), (84, 641), (86, 661), (94, 682), (101, 685), (109, 682), (109, 697), (115, 706), (130, 703), (132, 693), (145, 688), (148, 679), (161, 672), (164, 653), (158, 640), (149, 635), (141, 638), (134, 627), (145, 615), (138, 604)]],
  'infant':     [(332, 654), [(293, 614), (285, 638), (286, 661), (293, 680), (302, 685), (312, 682), (312, 700), (319, 709), (335, 703), (346, 696), (348, 685), (364, 675), (369, 661), (364, 641), (354, 636), (348, 640), (343, 630), (353, 615), (341, 609)]],
  'disciple':   [(540, 654), [(497, 614), (488, 641), (489, 657), (495, 664), (496, 683), (507, 688), (522, 683), (519, 700), (525, 709), (540, 703), (542, 696), (556, 695), (566, 680), (578, 661), (576, 644), (564, 633), (554, 636), (550, 625), (558, 614)]],
  'warrior':    [(745, 654), [(709, 614), (698, 641), (699, 657), (701, 679), (712, 688), (727, 685), (724, 700), (732, 709), (747, 703), (748, 696), (763, 693), (771, 679), (784, 659), (781, 644), (769, 634), (761, 636), (753, 628), (764, 614)]],
  'monkeyking': [(945, 654), [(903, 618), (890, 654), (891, 669), (898, 683), (909, 690), (927, 685), (924, 700), (934, 710), (948, 703), (964, 695), (971, 680), (984, 661), (981, 644), (968, 634), (960, 636), (953, 628), (965, 615)]],
}
# Seen from behind the staff leaves between thumb and finger. That part is painted over with skin, so no dark gap shows: the game's own staff lies under the hand.
GAP = {
  'awakening':  [(133, 235), (142, 235), (158, 260), (148, 278), (139, 278), (134, 262)],
  'infant':     [(349, 244), (357, 243), (369, 262), (359, 282), (352, 282), (349, 264)],
  'disciple':   [(549, 238), (558, 238), (573, 262), (563, 282), (554, 282), (550, 264)],
  'warrior':    [(752, 239), (761, 239), (775, 264), (765, 284), (757, 284), (752, 264)],
  'monkeyking': [(956, 239), (965, 239), (980, 262), (970, 282), (961, 282), (956, 264)],
}
# The guard or bandage on the back of the hand, and how bright it should be next to the arms in the game.
GUARD = {
  'infant':     [.86, [(276, 186), (362, 186), (370, 222), (353, 252), (318, 244), (280, 239)]],
  'disciple':   [.85, [(484, 186), (549, 186), (549, 222), (541, 240), (520, 247), (486, 237)]],
  'warrior':    [.66, [(684, 176), (752, 176), (748, 220), (738, 235), (712, 245), (686, 231)]],
  'monkeyking': [.78, [(886, 176), (958, 176), (955, 225), (941, 239), (915, 246), (888, 233)]],
}
SKIN = {'awakening': (236, 174, 146), 'infant': (190, 142, 102), 'disciple': (198, 150, 112), 'warrior': (204, 144, 112), 'monkeyking': (200, 146, 108)}   # his skin in the running pictures

def mask(points, grow=0):
    big = Image.new('L', (CELL * 6, CELL * 6))
    ImageDraw.Draw(big).polygon([(x * 6, y * 6) for x, y in points], fill=255)
    big = big.filter(ImageFilter.GaussianBlur(10)).point(lambda v: 255 if v > 127 else 0)      # round corners
    if grow: big = big.filter(ImageFilter.MaxFilter(int(grow * 6) * 2 + 1))
    return np.asarray(big.resize((CELL, CELL), Image.LANCZOS), float) / 255

def cell(sheet, form, middle, outline, back):
    x, y = middle[0] - WIDE / 2, middle[1] - WIDE / 2
    rgb = np.asarray(sheet.transform((CELL, CELL), Image.AFFINE, (WIDE / CELL, 0, x, 0, WIDE / CELL, y), Image.BICUBIC), float).copy()
    place = lambda points: [((px - x) * CELL / WIDE, (py - y) * CELL / WIDE) for px, py in points]
    points, guard = place(outline), np.zeros((CELL, CELL))
    green = np.clip((rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2]) - 4) / 40, 0, 1)
    if back:
        gap = mask(place(GAP[form]))
        known = (gap < .05) * (green < .05) * (rgb.max(2) > 95) * (mask(points) > .9)
        for c in range(3):
            soft = gaussian_filter(rgb[..., c] * known, 4) / np.maximum(gaussian_filter(known * 1., 4), 1e-3)
            rgb[..., c] = rgb[..., c] * (1 - gap) + soft * gap
        green = green * (1 - gap)
        if form in GUARD: guard = mask(place(GUARD[form][1]))
    ink = mask(points) * (1 - green)
    # Bring his skin to the colour it has in the running pictures; the guard only gets darker.
    skin = (ink > .95) & (guard < .05) & (rgb.max(2) > 130)
    tone = np.array(SKIN[form]) / np.median(rgb[skin], 0)
    light = tone * (1 - guard[..., None]) + GUARD.get(form, [1])[0] * guard[..., None]
    rgb = np.clip(rgb * light, 0, 255)
    if form == 'warrior':                                # his steel guard became dark jade with a brown rim
        lum = (rgb @ [.3, .6, .1])[..., None]
        blue = np.clip((rgb[..., 2:] - rgb[..., :1] * .8 - 4) / 10, 0, 1)
        rgb = rgb * (1 - guard[..., None]) + guard[..., None] * lum * (np.array([.8, 1.07, .87]) * blue + np.array([1.2, .95, .75]) * (1 - blue))
    rgb[..., 2] = np.where(guard > .05, rgb[..., 2], np.minimum(rgb[..., 2], rgb[..., 0] * .66))       # no pink patches
    rgb = rgb * ink[..., None] + np.array(LINE) * (1 - ink[..., None])
    return Image.fromarray(np.dstack([rgb, mask(points, .7) * 255]).round().astype('uint8'), 'RGBA')

sheet = Image.open('tools/art-src/staff-hands.webp').convert('RGB')
out = Image.new('RGBA', (CELL * len(FORMS), CELL * 2))
for i, form in enumerate(FORMS):
    out.paste(cell(sheet, form, *BACK[form], True), (i * CELL, 0))
    out.paste(cell(sheet, form, *PALM[form], False), (i * CELL, CELL))
out.save('art/staff-hands.webp', quality=92, method=6)
