#!/usr/bin/env python3
"""Cuts Hayden's painted 4x4 form sheets into art/form-<name>.webp and prints
the frame table for wukong-forms.js.
Rows in each sheet: idle, run, attack, hit. The sheets have real transparency.
Awakening has three sheets of his own, joined with a plus (see LAYOUT).
Usage: python3 tools/cut-forms.py awakening=walk.png+fight.png+diagonal.png infant=b.png disciple=c.png warrior=d.png monkeyking=e.png [--check out.jpg]
Each frame is [x, y, w, h, feet x, feet y] in the sheet. Two baked extras per
form: 'stone' (grey statue) and 'ghost' (golden spirit), from his standing pose."""
import sys, json
import numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageOps

ROWS = [[key + str(c) for c in range(4)] for key in ('idle', 'run', 'attack', 'hit')]
# Sheets with their own layout: the frame names, sheet by sheet and row by row.
LAYOUT = {'awakening': [
    [[key + str(c) for c in range(4)] for key in ('idle', 'down', 'up', 'run')],
    [['ready0', 'ready1', 'attack0', 'jab0'], ['attack1', 'attack2', 'jab1', 'attack3'],
     ['hit0', 'hit1', 'hit2', 'hit3'], ['fall0', 'fall1', 'fall2', 'fall3']],
    # Third sheet: its first row repeats the back view, so it is skipped (None).
    # The climb is cut and ready, but nothing in the game is climbed yet.
    [[None]*4] + [[key + str(c) for c in range(4)] for key in ('upright', 'downright', 'upleft', 'downleft')]
    + [['dash0', 'dash1', 'climb0', 'climb1']]]}
# How much bigger to draw a sheet that was painted smaller than the first one.
SHEET_SCALE = {'awakening': [1, 1, 343/240]}
# Painted height (sheet pixels, feet to top of the hair, plumes left out) and
# the height in the packed art: about 4x the size on screen, sharp on phones.
BODY = {'awakening': (330, 208), 'infant': (446, 232), 'disciple': (351, 256), 'warrior': (326, 272), 'monkeyking': (313, 288)}
# Leaping frames keep the ground line of the frame before them: (row, column).
# Awakening's fight sheet takes the lowest foot in each row instead.
AIR = {'awakening': [], 'infant': [], 'disciple': [(2, 1)], 'warrior': [], 'monkeyking': []}
# Sideways nudges to the automatic body centre, in sheet pixels.
NUDGE = {}
# See-through leftover paint to rub out: boxes in sheet pixels. Solid paint is kept.
ERASE = {"warrior": [(978, 535, 1024, 568)]}   # faint second hand behind his back in run1

# Monkey King's first idle frame has no cape, so it is not used standing still.
STAND = {'monkeyking': 'idle2'}
# Clouds that were cut off straight at the left of the picture get a soft edge.
FADE = {'monkeyking': [(1, 0), (1, 2)]}

def gaps(v):
    out, s = [], None
    for i, x in enumerate(list(v) + [False]):
        if x and s is None: s = i
        if not x and s is not None:
            if i - s > 60: out.append((s, i))
            s = None
    return out

def cells(alpha, count=4):
    H, W = alpha.shape
    rows = gaps((alpha > 40).any(1)); assert len(rows) == count, rows
    for r, (a, b) in enumerate(rows):
        top = 0 if r == 0 else (rows[r-1][1] + a) // 2
        bot = H if r == count-1 else (b + rows[r+1][0]) // 2
        cols = gaps((alpha[a:b] > 40).any(0)); assert len(cols) == 4, cols
        for c, (l, m) in enumerate(cols):
            left = 0 if c == 0 else (cols[c-1][1] + l) // 2
            right = W if c == 3 else (m + cols[c+1][0]) // 2
            yield r, c, (left, top, right, bot)

def anchor(cell):
    """Body centre and foot line. Opening the mask removes staff, tail and glow."""
    a = cell.getchannel('A').point(lambda v: 255 if v > 200 else 0)
    small = a.resize((a.width // 2, a.height // 2))
    body = np.array(small.filter(ImageFilter.MinFilter(17)).filter(ImageFilter.MaxFilter(17))) > 0
    xs = np.nonzero(body)[1]
    solid = np.array(small.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))) > 0
    ys = np.nonzero(solid[:, max(0, xs.min()-15):xs.max()+15].any(1))[0]
    return float(np.median(xs)) * 2, float(ys.max()) * 2 + 2

def portrait(name, sheet):
    """Looping idle picture for the Today page, HUD medal and form gallery."""
    boxes = [box for r, c, box in cells(np.array(sheet.getchannel('A'))) if r == 0]
    if name == 'awakening': boxes = [boxes[0], boxes[3]]  # leave out the jump
    if name == 'monkeyking': boxes = boxes[1:]
    cuts = []
    for box in boxes:
        cell = sheet.crop(box); x, y = anchor(cell)
        l, t, m, b = cell.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox()
        cuts.append((cell.crop((l, t, m, b)), x-l, y-t))
    left = max(x for _, x, _ in cuts); right = max(a.width-x for a, x, _ in cuts)
    top = max(y for *_, y in cuts); low = max(a.height-y for a, _, y in cuts)
    side = max(left+right, top+low) + 8; pages = []
    for art, x, y in cuts:
        page = Image.new('RGBA', (round(side), round(side)))
        page.paste(art, (round((side-left-right)/2+left-x), round(side-4-low-y)))
        pages.append(page.convert('RGBa').resize((420, 420), Image.LANCZOS).convert('RGBA'))
    pages[0].save(f'art/portrait-{name}.webp', save_all=True, append_images=pages[1:], duration=420 if len(pages) > 2 else 700, loop=0, quality=82, method=4)

def build(name, path):
    frames, k = {}, BODY[name][1] / BODY[name][0]
    for n, file in enumerate(path.split('+')):
        sheet = cut_sheet(name, file, LAYOUT[name][n] if name in LAYOUT else ROWS, k, frames, n)
        if n == 0: portrait(name, sheet)
    return pack(name, frames)

def cut_sheet(name, path, names, k, frames, n):
    sheet = Image.open(path).convert('RGBA')
    for box in ERASE.get(name, []):
        part = sheet.crop(box)
        part.putalpha(part.getchannel('A').point(lambda v: v if v > 235 else 0))
        sheet.paste(part, box)
    if name in SHEET_SCALE: k *= SHEET_SCALE[name][n]
    ground = None; spots = list(cells(np.array(sheet.getchannel('A')), len(names)))
    floor = {}
    for r, c, box in spots:
        if name in LAYOUT and names[r][c] not in (None, 'fall3', 'dash0', 'dash1', 'climb0', 'climb1'):
            floor[r] = max(floor.get(r, 0), box[1] + anchor(sheet.crop(box))[1])
    for r, c, box in spots:
        cell = sheet.crop(box)
        key = names[r][c]
        if not key: continue
        if key == 'fall3':  # too faint to measure: same place as the frame before
            right = lambda key: key.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()[2]
            x = right(cell) - right(last) + last_x
        else: x, y = anchor(cell)
        last, last_x = cell, x
        if r in floor: y = floor[r] - box[1]
        x += NUDGE.get(name, {}).get((r, c), 0)
        if (r, c) in AIR[name]: y = ground
        ground = y
        l, t, m, b = cell.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox()
        art = cell.crop((l, t, m, b))
        if (r, c) in FADE.get(name, []):
            soft = np.array(art); ramp = np.clip(np.arange(art.width) / 60, 0, 1)
            soft[:, :, 3] = (soft[:, :, 3] * ramp).astype(np.uint8); art = Image.fromarray(soft)
        # Premultiplied resize, so soft edges do not pick up hidden colours.
        art = art.convert('RGBa').resize((round(art.width*k), round(art.height*k)), Image.LANCZOS).convert('RGBA')
        frames[key] = (art, (x-l)*k, (y-t)*k)
    return sheet

def pack(name, frames):
    art, x, y = frames[STAND.get(name, 'idle0')]
    grey = ImageOps.grayscale(art.convert('RGB'))
    for key, low, mid, high in (('stone', '#2b2723', '#8b867b', '#ebe6d8'), ('ghost', '#b07a1c', '#ffd872', '#fffbe0')):
        tint = ImageOps.colorize(grey, low, high, mid).convert('RGBA'); tint.putalpha(art.getchannel('A'))
        frames[key] = (tint, x, y)
    # Shelf packing, tallest first.
    width, px, py, shelf, spots = 1400, 0, 0, 0, {}
    for key, (art, *_) in sorted(frames.items(), key=lambda f: -f[1][0].height):
        if px + art.width > width: px, py, shelf = 0, py + shelf + 2, 0
        spots[key] = (px, py); px += art.width + 2; shelf = max(shelf, art.height)
    atlas = Image.new('RGBA', (width, py + shelf))
    table = {}
    for key, (art, fx, fy) in frames.items():
        atlas.paste(art, spots[key])
        table[key] = [*spots[key], *art.size, round(fx, 1), round(fy, 1)]
    atlas.save(f'art/form-{name}.webp', quality=86, method=6)
    return table, frames

if __name__ == '__main__':
    args = sys.argv[1:]
    check = args.pop(args.index('--check')+1) if '--check' in args else None
    args = [a for a in args if a != '--check']
    sheets = []
    for arg in args:
        name, path = arg.split('=', 1)
        table, frames = build(name, path); sheets.append(frames)
        print(f' {name}:{json.dumps(table, separators=(",", ":"))},')
    if check:
        S = 380
        out = Image.new('RGB', (S*9, S*6*len(sheets)), '#8aa07c'); d = ImageDraw.Draw(out)
        for i, frames in enumerate(sheets):
            for j, (key, (art, fx, fy)) in enumerate(frames.items()):
                x, y = j % 9 * S + S//2, i*6*S + j//9*S + S - 20
                d.line((x, y-S+20, x, y), '#c33'); d.line((x-S//2, y, x+S//2, y), '#c33')
                out.paste(art, (round(x-fx), round(y-fy)), art); d.text((x-S//2+4, y-S+24), key, '#000')
        out.save(check, quality=88)
