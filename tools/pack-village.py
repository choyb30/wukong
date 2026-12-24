"""Packs the monkey village art (cut-outs from Hayden's Flow pictures) into art/village.webp
and prints the RECT table for monkey-village.js.
Run: python3 -I tools/pack-village.py FOLDER   (the folder holds art_hall.png, art_well.png and so on)"""
import json, os, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHARP = 2.3   # pixels per map unit
# Tallest size each piece is drawn at, in map units
TALL = dict(hall=214, bigtree=172, tall=152, arch=136, store=128, porch=128, round=124, forge=116, jetty=104, campfire=104,
            westround=100, garden=96, bunk=92, banner=92, ropes=92, stall=92, well=88, westbunk=88, post=80, rack=74, board=74,
            cart=74, feast=70, washing=70, firewood=62, teatable=62, barrel=42)
WIDTH = 1500
def main(folder):
    pics = []
    for name, tall in TALL.items():
        im = Image.open(os.path.join(folder, 'art_%s.png' % name)).convert('RGBA')
        h = min(im.height, round(tall * SHARP))
        pics.append((name, im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)))
    pics.sort(key=lambda p: -p[1].height)
    x = y = row = 0; rects = {}; at = []
    for name, im in pics:
        if x + im.width > WIDTH: x, y, row = 0, y + row + 4, 0
        rects[name] = [x, y, im.width, im.height]; at.append((im, x, y)); x += im.width + 4; row = max(row, im.height)
    sheet = Image.new('RGBA', (WIDTH, y + row))
    for im, a, b in at: sheet.paste(im, (a, b))
    out = os.path.join(ROOT, 'art', 'village.webp'); sheet.save(out, quality=88, method=6)
    print(sheet.size, os.path.getsize(out)); print(json.dumps(rects, separators=(',', ':')).replace('"', ''))
main(sys.argv[1])
