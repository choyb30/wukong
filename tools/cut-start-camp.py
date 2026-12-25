"""Cuts the start camp art (southCamp in app.js): the herbalist, the trader, her cart and the camp's things.
Two pictures on flat magenta, made in Hayden's Flow: props.jpg (3 by 2) and people.jpg (4 by 2).
Usage: python3 -I tools/cut-start-camp.py FOLDER
Writes art/start-camp.webp, prints the CUT table for southCamp, and puts the new pictures in place of the old
cartoon ones on the menu icons (cells 0, 3, 4 and 5 of art/foothill-camp.webp)."""
import json, os, sys
import numpy as np
from scipy import ndimage
from PIL import Image

ART = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'art')
SHARP = 3                                   # pixels per map unit
TALL = dict(cart=122, pot=84, board=84, bench=36, rack=74, garden=62)   # drawn heights; southCamp has the same
FOLK = 96                                   # drawn height of a standing person
W, H = 260, 310                             # one cell of a person
FEET = 304

def cut(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    back = np.median(a[:20].reshape(-1, 3), 0)
    pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    full = min(back[0], back[2]) - back[1]
    alpha = np.clip(1 - (pink - full * .16) / (full * .5), 0, 1)
    solid = np.maximum(alpha, .02)[..., None]
    rgb = np.clip((a - back * (1 - alpha[..., None])) / solid, 0, 255)
    spill = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, None) * (alpha < .98)   # pink rim
    rgb[..., 0] -= spill; rgb[..., 2] -= spill
    alpha[alpha < .12] = 0
    return np.dstack([rgb, alpha * 255]).clip(0, 255).astype(np.uint8)

def grid(px, cols, rows):
    """The things in the picture, whole: each loose piece goes to the cell its middle is in."""
    h, w = px.shape[:2]
    lab, n = ndimage.label(px[..., 3] > 0, np.ones((3, 3)))
    size = ndimage.sum_labels(np.ones_like(lab), lab, range(1, n + 1))
    mid = ndimage.center_of_mass(px[..., 3] > 0, lab, range(1, n + 1))
    cell = np.full(n + 1, -1)
    for i in range(n):
        if size[i] > w * h * 3e-5:
            cell[i + 1] = int(mid[i][0] * rows / h) * cols + int(mid[i][1] * cols / w)
    owner = cell[lab]; out = []
    for k in range(cols * rows):
        m = owner == k; one = px.copy(); one[~m] = 0
        ys, xs = np.where(m); out.append(Image.fromarray(one[ys.min():ys.max() + 1, xs.min():xs.max() + 1]))
    return out

def main(folder):
    things = dict(zip(['cart', 'pot', 'board', 'bench', 'rack', 'garden'], grid(cut(os.path.join(folder, 'props.jpg')), 3, 2)))
    # The painted steam is tinted by the pink behind it; the game draws its own.
    p = np.asarray(things['pot']).copy(); p[..., 3][p[..., 3] < 150] = 0
    lab, n = ndimage.label(p[..., 3] > 0); big = 1 + np.argmax(ndimage.sum_labels(p[..., 3] > 0, lab, range(1, n + 1)))
    p[lab != big] = 0; things['pot'] = Image.fromarray(p)
    people = grid(cut(os.path.join(folder, 'people.jpg')), 4, 2)
    sheet = Image.new('RGBA', (W * 4, H * 2 + 780)); rects = {}
    for row in (0, 1):
        k = (FEET - 6) / people[row * 4].height
        for col in range(4):
            im = people[row * 4 + col]; im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
            a = np.asarray(im)[..., 3]; body = np.where(a[int(im.height * .25):int(im.height * .8)] > 128)[1]
            x = round(W / 2 - np.median(body)); x = max(0, min(W - im.width, x))
            sheet.alpha_composite(im, (col * W + x, row * H + FEET - im.height))
    x = 0; y = H * 2 + 4; low = 0
    for name, im in things.items():
        h = TALL[name] * SHARP; im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS); things[name] = im
        if x + im.width > sheet.width: x, y, low = 0, y + low + 4, 0
        rects[name] = [x, y, im.width, im.height]; sheet.alpha_composite(im, (x, y)); x += im.width + 4; low = max(low, im.height)
    sheet = sheet.crop((0, 0, sheet.width, y + low))
    sheet.save(os.path.join(ART, 'start-camp.webp'), quality=90, method=6)
    print(sheet.size, json.dumps(rects).replace('"', '').replace(' ', ''))
    old = os.path.join(ART, 'foothill-camp.webp'); menu = Image.open(old).convert('RGBA')
    bust = sheet.crop((10, 0, 190, 170))
    for i, im in {0: things['cart'], 3: things['pot'], 4: bust, 5: things['board']}.items():
        top, tall = ((0, 169), (171, 174))[i // 3]; left = i % 3 * 180
        menu.paste((0, 0, 0, 0), (left, top, left + 180, top + tall))
        k = min(170 / im.width, (tall - 14) / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        menu.alpha_composite(im, (left + (180 - im.width) // 2, top + tall - 10 - im.height))
    menu.save(old, quality=90, method=6)

main(sys.argv[1])
