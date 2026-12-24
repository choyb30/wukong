"""Cuts the Underworld's fighters (ghost soldier, White and Black Summoner, Ox-Head) and their three talk portraits.
Usage: python3 -I tools/cut-underworld-mobs.py folder-with-the-sheets   (wukong/underworld/art-src in the project files)
Sheets are 4 by 3 poses on magenta. Rows: stand, wind-up, strike, hit / moving / raise, slam or reach, beaten, gone.
Writes art/mob-ghost.webp, mob-white.webp, mob-black.webp, mob-ox.webp (cells CELL, feet on FOOT) and underworld-faces.webp,
and prints the standing height of each figure for MOB_SHEETS."""
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image

SRC = sys.argv[1]
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
CELL, FOOT = (440, 330), (205, 306)
MARKS = {'ghost': 60, 'white': 60, 'black': 60, 'ox': 60}     # small loose strokes under this many dots (surprise lines) go


def key(a):
    back = np.median(a[4:12, 20:1160].reshape(-1, 3), 0)
    pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    full = min(back[0], back[2]) - back[1]
    alpha = np.clip(1 - (pink - full * .1) / (full * .8), 0, 1)
    alpha[alpha < .1] = 0
    rgb = np.clip((a - back * (1 - alpha[..., None])) / np.maximum(alpha, .1)[..., None], 0, 255)
    spill = np.maximum(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0)      # what is left of the magenta
    rgb[..., 0] -= spill; rgb[..., 2] -= spill
    return np.dstack([rgb, alpha * 255])


def load(name):
    return np.asarray(Image.open(os.path.join(SRC, f'mob-{name}.jpg')).convert('RGB')).astype(np.float32)


for name in ('ghost', 'white', 'black', 'ox'):
    a = load(name)[:884, :1186]
    p = key(a); p[:3] = p[-4:] = 0; p[:, :2] = 0; p[:, -4:] = 0; p[:10, :10, 3] = p[:10, -14:, 3] = p[-10:, :10, 3] = p[-10:, -14:, 3] = 0
    H, W = p.shape[:2]
    if name == 'white':                                # the hats came out mustard: back to old paper
        r, g, b = p[..., 0], p[..., 1], p[..., 2]
        yellow = np.clip(((r + g) / 2 - b - 34) / 30, 0, 1)
        p[..., 2] = b + yellow * (((r + g) / 2 - 26) - b) * .9
        p[..., 0] -= yellow * 10
    if name in ('white', 'black'): p[301:303, :, 3] = 0      # shoes and hats almost touch between the first two rows
    mark, n = ndimage.label(p[..., 3] > 60)
    size = ndimage.sum(np.ones_like(mark), mark, range(1, n + 1)); box = ndimage.find_objects(mark)
    big = [i for i in range(n) if size[i] > 5000]
    mids = {i: ((box[i][0].start + box[i][0].stop) / 2, (box[i][1].start + box[i][1].stop) / 2) for i in range(n)}
    slot = {}
    for i in big:
        k = (min(2, int(mids[i][0] * 3 / H)), min(3, int(mids[i][1] * 4 / W)))
        slot.setdefault(k, []).append(i)
    assert len(slot) == 12, (name, sorted(slot), len(big))
    owner = {}
    _, (iy, ix) = ndimage.distance_transform_edt(~np.isin(mark, [i + 1 for i in big]), return_indices=True)
    for i in range(n):                                 # loose bits (flying rope, wisps, hat) go to the nearest figure
        if i in big or size[i] < MARKS[name]: continue
        y, x = mids[i]
        j = mark[iy[int(y), int(x)], ix[int(y), int(x)]] - 1
        if name == 'white' or name == 'black':
            if .7 * W < x < .8 * W and y < H / 3: j = slot[(0, 2)][0]                # the thrown loop
        long = max(box[i][0].stop - box[i][0].start, box[i][1].stop - box[i][1].start)
        if long ** 2 / size[i] > 4 and size[i] < 300 and name != 'ghost': continue  # thin surprise and swish strokes
        owner.setdefault(j, []).append(i)
    out = Image.new('RGBA', (CELL[0] * 4, CELL[1] * 3)); tall = {}
    ground = {}
    for (r, c), ids in sorted(slot.items()):
        ids = ids + [k for i in ids for k in owner.get(i, [])]
        sel = np.isin(mark, [i + 1 for i in ids]); near = ndimage.binary_dilation(sel, iterations=3) & ((mark == 0) | sel)
        q = p.copy(); q[..., 3] *= near
        body = np.isin(mark, [i + 1 for i in slot[(r, c)]])
        ys, xs = np.nonzero(near); foot = np.nonzero(body.any(1))[0].max()
        low = body.copy(); low[:foot - 110] = False
        mid = np.nonzero(body)[1]; bx = (np.percentile(mid, 50))
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        im = Image.fromarray(np.clip(q[y0:y1, x0:x1], 0, 255).astype(np.uint8), 'RGBA')
        px, py = int(round(FOOT[0] - (bx - x0))), int(round(FOOT[1] - (foot - y0)))
        px = min(max(px, 2), CELL[0] - im.width - 2)
        if py < 0 or im.width > CELL[0] - 4: print('  too big', name, r, c, im.size, py)
        out.paste(im, (c * CELL[0] + px, r * CELL[1] + max(py, 0)))
        tall[(r, c)] = foot - y0
    out.save(os.path.join(ART, f'mob-{name}.webp'), quality=88, method=6)
    print(name, 'standing', tall[(0, 0)], 'walking', tall[(1, 0)])

a = load('faces')[54:862, 47:1130]; p = key(a); p[:3] = p[-3:] = 0; p[:, :3] = p[:, -3:] = 0
p[:12, :12, 3] = p[:12, -12:, 3] = p[-12:, :12, 3] = p[-12:, -12:, 3] = 0
W = [(0, 366), (370, 716)]; bottom = [520, 560]   # cut at the waist, above the rope's loop
ox = key(load('ox-face')[54:862, 47:1130]); W.append((0, 555)); bottom.append(500)   # Ox-Head: top half of the big standing figure on his own sheet
ox[:3] = 0; ox[:, :3] = 0; ox[:12, :12, 3] = 0
out = Image.new('RGBA', (1500, 440)); at = [200, 560, 1100]
for i, ((x0, x1), low) in enumerate(zip(W, bottom)):
    q = (ox if i == 2 else p)[:low, x0:x1].copy(); fade = np.clip((low - np.arange(low)) / 46, 0, 1); q[..., 3] *= fade[:, None]
    im = Image.fromarray(np.clip(q, 0, 255).astype(np.uint8), 'RGBA'); im = im.crop(im.getbbox())
    im = im.resize((round(im.width * 430 / im.height), 430), Image.LANCZOS); print('face', i, at[i] - im.width // 2, im.size)
    out.paste(im, (at[i] - im.width // 2, 10))
out.save(os.path.join(ART, 'underworld-faces.webp'), quality=88, method=6)
