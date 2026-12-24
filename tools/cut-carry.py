#!/usr/bin/env python3
"""Cuts the running pictures with his right fist up at the shoulder (Settings > Carry the staff)
into art/carry-<form>.webp and prints the table for `runs` in staff-moves.js.
Usage: python3 -I tools/cut-carry.py <folder> <form> [--check out.jpg]
The folder holds <form>-carryrun.png (rows: side, toward us, away) and <form>-carryrundiagonal.png
(rows: down-right, up-right), 4 across, 3 down, flat green, painted with an EMPTY fist: the game draws the staff.
Each frame is [x, y, w, h, feet x, feet y]."""
import sys, os, json, importlib.util
import numpy as np
from PIL import Image, ImageDraw
spec = importlib.util.spec_from_file_location('moves', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cut-moves.py'))
moves = importlib.util.module_from_spec(spec); spec.loader.exec_module(moves)
SHEETS = {'carryrun': ['run', 'rundown', 'runup'], 'carryrundiagonal': ['rundownright', 'runupright']}

def cut(folder, form):
    frames = {}
    for sheet, rows in SHEETS.items():
        rgb, alpha, label, home = moves.key(f'{folder}/{form}-{sheet}.png')
        for r, row in enumerate(rows):
            masks = [alpha * np.isin(label, home.get((r, c), [])) for c in range(4)]
            ground = max(moves.bottom(m) for m in masks)
            for c, m in enumerate(masks):
                ys, xs = np.nonzero(m > .02); t, b, l, q = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
                art = Image.fromarray(np.dstack([rgb, m * 255]).astype(np.uint8)[t:b, l:q], 'RGBA')
                frames[row + str(c)] = (art, moves.body(m) - float(l), float(ground - t))
    return frames

if __name__ == '__main__':
    folder, form = sys.argv[1:3]
    frames = cut(folder, form)
    width, px, py, shelf, spots = 1100, 0, 0, 0, {}
    for name, (art, *_) in sorted(frames.items(), key=lambda f: -f[1][0].height):
        if px + art.width > width: px, py, shelf = 0, py + shelf + 2, 0
        spots[name] = (px, py); px += art.width + 2; shelf = max(shelf, art.height)
    atlas = Image.new('RGBA', (width, py + shelf)); table = {}
    for name, (art, fx, fy) in frames.items():
        atlas.paste(art, spots[name]); table[name] = [*spots[name], *art.size, round(fx, 1), round(fy, 1)]
    atlas.save(f'art/carry-{form}.webp', quality=86, method=6)
    print('atlas', atlas.size, os.path.getsize(f'art/carry-{form}.webp') // 1024, 'KB', file=sys.stderr)
    print(f'  {form}:{json.dumps(table, separators=(",", ":"))},')
    if '--check' in sys.argv:
        S = 300; out = Image.new('RGB', (S * 4, S * 5), '#8aa07c'); d = ImageDraw.Draw(out)
        for i, (n, (art, fx, fy)) in enumerate(frames.items()):
            x, y = i % 4 * S + S // 2, i // 4 * S + S - 20
            out.paste(art, (round(x - fx), round(y - fy)), art)
            for g in range(-140, 141, 20): d.line((x + g, y - 270, x + g, y + 15), fill='#c33' if not g else '#6d8060')
            for g in range(0, 261, 20): d.line((x - 145, y - g, x + 145, y - g), fill='#c33' if not g else '#6d8060'); d.text((x - 148, y - g - 5), str(-g), '#000')
            d.text((x - 140, y - 275), n, '#000')
        out.save(sys.argv[sys.argv.index('--check') + 1], quality=88)
