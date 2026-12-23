#!/usr/bin/env python3
"""Cuts the staff-free move sheets (Flow, 4 across, 3 down, flat green) into
art/form-<name>.webp and prints the frame table for wukong-forms.js.
Usage: python3 tools/cut-moves.py <folder> <form> [--check out.jpg]
The folder holds <form>-walk, -diagonal, -run, -rundiagonal and -fight as .jpg or .png.
Each frame is [x, y, w, h, feet x, feet y]. Pictures keep their painted size; the
body height printed at the end goes into `packed` in wukong-forms.js."""
import sys, os, json
import numpy as np
from PIL import Image, ImageOps, ImageDraw
from scipy import ndimage as nd

def four(name): return [name + str(c) for c in range(4)]
SHEETS = {
    'walk': [four('walk'), four('walkdown'), four('walkup')],
    'diagonal': [four('walkdownright'), four('walkupright'), four('idle')],
    'run': [four('run'), four('rundown'), four('runup')],
    'rundiagonal': [four('rundownright'), four('runupright'), four('hit')],
    'fight': [['ready0', 'jab1', 'hook', 'jab0'], four('attack'), four('fall')],
}
OWN_GROUND = set(four('fall'))        # lying and falling poses sit on their own lowest point
SCALE = {}                            # (form, sheet): size correction if a sheet came out bigger or smaller

# Two up-right walks came out with legs that hardly move. Every other step keeps the walking
# body and borrows legs from a running frame: form: (legs from, height of the cut, left edge, right edge).
LEGS = {'warrior': ('runupright1', 56, -50, 22), 'disciple': ('runupright1', 50, -64, 34)}

def key(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    bg = np.median(a[:6].reshape(-1, 3), axis=0)
    excess = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
    alpha = np.clip(1 - (excess - 14) / (bg[1] - max(bg[0], bg[2]) - 50), 0, 1)
    alpha[alpha < .05] = 0
    k = np.maximum(alpha, .08)[..., None]
    rgb = np.clip((a - (1 - k) * bg) / k, 0, 255)
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) * 1.02 + 2)
    # Only the outline may be see-through: greenish shadows inside him stay solid.
    inside = nd.binary_erosion(alpha > .45, iterations=2)
    alpha[inside] = 1; rgb[inside] = a[inside]
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) * 1.02 + 2)
    label, n = nd.label(nd.binary_dilation(alpha > .12, iterations=2))
    size = nd.sum(alpha, label, range(1, n + 1))
    mid = nd.center_of_mass(alpha, label, range(1, n + 1))
    H, W = alpha.shape
    # Every painted figure belongs to the grid square its middle sits in.
    home, box = {}, nd.find_objects(label)
    for i, ((y, x), s) in enumerate(zip(mid, size), 1):
        if s > 25: home.setdefault((int(y // (H / 3)), int(x // (W / 4))), []).append(i)
        if box[i - 1][1].stop - box[i - 1][1].start > W / 4 * 1.25 or box[i - 1][0].stop - box[i - 1][0].start > H / 3 * 1.2:
            print('  two figures may be touching in', os.path.basename(path), round(x), round(y))
    return rgb, alpha, label, home

def body(al):
    """Middle of the trunk: thin parts (tail, plumes) are rubbed out first."""
    solid = nd.binary_opening(al > .9, np.ones((15, 15)))
    return float(np.median(np.nonzero(solid if solid.any() else al > .5)[1]))
def bottom(al): return int(np.nonzero((al > .5).sum(1) > 2)[0].max()) + 1

def cut(folder, form):
    frames = {}
    for sheet, rows in SHEETS.items():
        path = next(p for p in (f'{folder}/{form}-{sheet}.{e}' for e in ('jpg', 'png')) if os.path.exists(p))
        rgb, alpha, label, home = key(path)
        for r, row in enumerate(rows):
            masks = [alpha * np.isin(label, home.get((r, c), [])) for c in range(4)]
            for c, m in enumerate(masks):
                if not m.any(): raise SystemExit(f'no figure in {path} row {r+1} column {c+1}')
            ground = max(bottom(m) for m in masks)
            for name, m in zip(row, masks):
                y = bottom(m) if name in OWN_GROUND else ground
                x = body(m); ys, xs = np.nonzero(m > .02)
                t, b, l, q = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
                art = Image.fromarray(np.dstack([rgb, m * 255]).astype(np.uint8)[t:b, l:q], 'RGBA')
                k = SCALE.get((form, sheet), 1)
                if k != 1: art = art.convert('RGBa').resize((round(art.width*k), round(art.height*k)), Image.LANCZOS).convert('RGBA')
                frames[name] = (art, float(x - l) * k, float(y - t) * k)
    return frames

def new_legs(form, frames):
    if form not in LEGS: return
    donor, cut_at, left, right = LEGS[form]
    def place(name):
        art, x, y = frames[name]; c = Image.new('RGBA', (400, 340)); c.paste(art, (round(200 - x), round(320 - y))); return c
    c = place('walkupright1'); at = (200 + left, 320 - cut_at)
    c.paste((0, 0, 0, 0), (*at, 260, 340)); c.paste(place(donor).crop((*at, 200 + right, 340)), at)
    l, t, r, b = c.getbbox(); frames['walkupright1'] = frames['walkupright3'] = (c.crop((l, t, r, b)), 200. - l, 320. - t)

def portrait(form, frames):
    """Looping idle picture for the Today page, loadout and gallery, plus the small still one."""
    cuts = [frames[n] for n in four('idle')]
    left = max(x for _, x, _ in cuts); right = max(a.width - x for a, x, _ in cuts); top = max(y for *_, y in cuts)
    side = round(max(left + right, top) + 8); pages = []
    for art, x, y in cuts:
        page = Image.new('RGBA', (side, side)); page.paste(art, (round((side - left - right) / 2 + left - x), round(side - 3 - y)))
        pages.append(page.convert('RGBa').resize((420, 420), Image.LANCZOS).convert('RGBA'))
    pages[0].save(f'art/portrait-{form}.webp', save_all=True, append_images=pages[1:], duration=420, loop=0, quality=82, method=4)
    pages[0].convert('RGBa').resize((216, 216), Image.LANCZOS).convert('RGBA').save(f'art/face-{form}.webp', quality=86, method=6)

def pack(form, frames):
    art, x, y = frames['idle0']
    grey = ImageOps.grayscale(art.convert('RGB'))
    for name, low, mid, high in (('stone', '#2b2723', '#8b867b', '#ebe6d8'), ('ghost', '#b07a1c', '#ffd872', '#fffbe0')):
        tint = ImageOps.colorize(grey, low, high, mid).convert('RGBA'); tint.putalpha(art.getchannel('A'))
        frames[name] = (tint, x, y)
    width, px, py, shelf, spots = 1600, 0, 0, 0, {}
    for name, (art, *_) in sorted(frames.items(), key=lambda f: -f[1][0].height):
        if px + art.width > width: px, py, shelf = 0, py + shelf + 2, 0
        spots[name] = (px, py); px += art.width + 2; shelf = max(shelf, art.height)
    atlas = Image.new('RGBA', (width, py + shelf)); table = {}
    for name, (art, fx, fy) in frames.items():
        atlas.paste(art, spots[name]); table[name] = [*spots[name], *art.size, round(fx, 1), round(fy, 1)]
    table['ready1'] = table['jab0']
    atlas.save(f'art/form-{form}.webp', quality=88, method=6)
    print('atlas', atlas.size, os.path.getsize(f'art/form-{form}.webp') // 1024, 'KB')
    return table

if __name__ == '__main__':
    folder, form = sys.argv[1:3]
    frames = cut(folder, form)
    new_legs(form, frames)
    portrait(form, frames)
    print(f'  {form}:{json.dumps(pack(form, dict(frames)), separators=(",", ":"))},')
    for prefix in ('walk', 'walkdown', 'walkup', 'walkdownright', 'walkupright', 'idle', 'run', 'rundown', 'runup', 'rundownright', 'runupright'):
        print('  height', prefix, [round(frames[n][2]) for n in four(prefix)])
    if '--check' in sys.argv:
        S = 300; names = list(frames)
        out = Image.new('RGB', (S * 8, S * -(-len(names) // 8)), '#8aa07c'); d = ImageDraw.Draw(out)
        for i, n in enumerate(names):
            art, fx, fy = frames[n]; x, y = i % 8 * S + S // 2, i // 8 * S + S - 20
            d.line((x, y - S + 20, x, y), '#c33'); d.line((x - S // 2, y, x + S // 2, y), '#c33')
            out.paste(art, (round(x - fx), round(y - fy)), art); d.text((x - S // 2 + 4, y - S + 24), n, '#000')
        out.save(sys.argv[sys.argv.index('--check') + 1], quality=85)
