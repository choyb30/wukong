"""Packs every building Hayden made in Gemini into art/homes.webp (summer) and art/homes-snow.webp.
Run from the game folder: python3 tools/cut-homes.py folder-with-the-three-sheets
Prints the boxes for `homeRects` in app.js."""
import os, subprocess, sys, tempfile
from PIL import Image

src, tmp = sys.argv[1], tempfile.mkdtemp()
NEW = ['farm', 'cabin', 'lodge', 'inn', 'temple', 'shelter']
OLD = ['hall', 'pavilion', 'pagoda', 'shrine', 'tent', 'lean']
TALL = {'pagoda': 380, 'inn': 330}


def pack(sheets, out):
    x = y = line = 0
    page, boxes = Image.new('RGBA', (1500, 1500)), {}
    for sheet, names, prefix in sheets:
        for i, name in enumerate(names):
            f = f'{tmp}/{prefix}{name}.webp'
            subprocess.run([sys.executable, 'tools/cut-buildings.py', f'{src}/{sheet}.jpg', str(i % 3), str(i // 3), str(TALL.get(name, 270)), f], check=True, stdout=subprocess.DEVNULL)
            a = Image.open(f).convert('RGBA')
            if x + a.width > 1500:
                x, y, line = 0, y + line + 4, 0
            page.paste(a, (x, y))
            boxes[prefix + name] = [x, y, a.width, a.height]
            x, line = x + a.width + 4, max(line, a.height)
    page.crop((0, 0, 1500, y + line)).save(out, quality=86, method=6)
    print(out, os.path.getsize(out) // 1024, 'KB', y + line)
    print(str(boxes).replace("'", '').replace(' ', ''))


pack([('buildings-summer', NEW, 'home_')], 'art/homes.webp')
pack([('buildings-snow', NEW, 'snow_'), ('old-buildings-snow', OLD, 'snow_')], 'art/homes-snow.webp')
