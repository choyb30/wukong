"""Wukong's fight poses for the Spirit Duels, five forms: art/spirit-road/wukong-NAME.webp.
On the map he is about 60 px tall, in a duel about 500 on a phone. So each pose of his own sheet (wukong-forms.js, `table`) is made
twice as big and its lines are pulled tight (`tighten` in sharp-wukong.py). Four to a row, all with the feet on the same spot.
Prints rows, cell, foot and body for FIGHTER in home-ui-v2.js. Needs: pip install opencv-python-headless
Run from the game folder: python3 tools/make-duel-wukong.py"""
import importlib.util, json, re
import cv2
import numpy as np
from PIL import Image

spec = importlib.util.spec_from_file_location('sharp', 'tools/sharp-wukong.py')
src = open('tools/sharp-wukong.py').read()
ns = {}
exec(src[:src.index('\ndef ', src.index('def tighten') + 5)], ns)
tighten = ns['tighten']
POSES = ['ready0', 'ready1', 'jab0', 'attack0', 'jab1', 'hook', 'attack3', 'attack1', 'attack2', 'dash0', 'hit0', 'hit1', 'fall0', 'fall1', 'fall2', 'fall3']
STAND_IN = {'hook': 'attack2', 'dash0': 'run0'}
SHEETS = {'awakening': 'small-wukong', 'infant': 'second-wukong', 'disciple': 'third-wukong', 'warrior': 'fourth-wukong', 'monkeyking': 'form-monkeyking'}
BODY = {'awakening': 208, 'infant': 253, 'disciple': 252, 'warrior': 252, 'monkeyking': 222}
TALL = 440      # standing height in the file
code = open('wukong-forms.js').read()
for name, sheet in SHEETS.items():
    table = json.loads(re.search(r'^  ' + name + r':(\{.*?\]\})', code, re.M).group(1))
    img = Image.open(f'art/{sheet}.webp').convert('RGBA')
    k = TALL / BODY[name]
    boxes = [table.get(p) or table[STAND_IN[p]] for p in POSES]
    left, right = max(b[4] for b in boxes) + 4, max(b[2] - b[4] for b in boxes) + 4
    up, down = max(b[5] for b in boxes) + 4, max(b[3] - b[5] for b in boxes) + 6
    W, H = round((left + right) * k), round((up + down) * k)
    out = Image.new('RGBA', (W * 4, H * 4))
    for i, (x, y, w, h, fx, fy) in enumerate(boxes):
        one = Image.new('RGBA', (w + 8, h + 8)); one.paste(img.crop((x, y, x + w, y + h)), (4, 4))
        a = np.asarray(one).astype(np.float32); al = a[..., 3:] / 255
        size = (round(a.shape[1] * k), round(a.shape[0] * k))
        pre = cv2.resize(a[..., :3] * al, size, interpolation=cv2.INTER_CUBIC); al = cv2.resize(al, size, interpolation=cv2.INTER_CUBIC)
        rgb = np.clip(pre / np.maximum(al, .02)[..., None], 0, 255).astype(np.uint8)
        # lines in and the edge itself are tightened together, so no pale rim appears
        rgb = tighten(rgb); al = np.clip((np.clip(al, 0, 1) - .5) * 1.7 + .5, 0, 1)
        big = Image.fromarray(np.dstack([rgb, (al * 255).astype(np.uint8)]), 'RGBA')
        cell = Image.new('RGBA', (W, H)); cell.paste(big, (round((left - fx - 4) * k), round((up - fy - 4) * k)))
        out.paste(cell, (i % 4 * W, i // 4 * H))
    out.save(f'art/spirit-road/wukong-{name}.webp', quality=84, method=6)
    print(f"{name}: cell:[{W},{H}],foot:[{left * k / W:.3f},{up * k / H:.3f}]", out.size)
