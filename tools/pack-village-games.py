"""Packs the mini game art into art/village-games.webp (things) and art/village-tiles.webp (memory tiles, 4 x 2).
Prints the GAME_RECT table for village-games.js. Run: python3 -I tools/pack-village-games.py FOLDER"""
import json, os, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TALL = dict(peach=110, gold=110, husk=110, coco=110, carp=130, koi=150, cat=130, sandal=150, float=70, flag=150, statue=230, trophy=230)
TILES = ['peach', 'bamboo', 'crane', 'cloud', 'bell', 'lotus', 'trick', 'back']
TILE = 232
def main(folder):
    pics = []
    for name, h in TALL.items():
        im = Image.open(os.path.join(folder, name + '.png')).convert('RGBA')
        pics.append((name, im.resize((round(im.width * h / im.height), h), Image.LANCZOS)))
    pics.sort(key=lambda p: -p[1].height)
    x = y = row = 0; rects = {}; at = []
    for name, im in pics:
        if x + im.width > 900: x, y, row = 0, y + row + 4, 0
        rects[name] = [x, y, im.width, im.height]; at.append((im, x, y)); x += im.width + 4; row = max(row, im.height)
    sheet = Image.new('RGBA', (900, y + row))
    for im, a, b in at: sheet.paste(im, (a, b))
    save(sheet, 'village-games.webp')
    tiles = Image.new('RGBA', (TILE * 4, TILE * 2))
    for i, name in enumerate(TILES):
        im = Image.open(os.path.join(folder, 't_%s.png' % name)).convert('RGBA').resize((TILE - 4, TILE - 4), Image.LANCZOS)
        tiles.paste(im, (i % 4 * TILE + 2, i // 4 * TILE + 2))
    save(tiles, 'village-tiles.webp')
    print(json.dumps(rects, separators=(',', ':')).replace('"', ''))
def save(im, name):
    out = os.path.join(ROOT, 'art', name); im.save(out, quality=88, method=6); print(name, im.size, os.path.getsize(out))
main(sys.argv[1])
