#!/usr/bin/env python3
"""Cuts the wild animals of Map 1 out of the six Flow sheets (12 poses each, 4 by 3, on green)
in tools/art-src/animal-*.webp and writes art/animal-*.webp. Needs numpy, scipy and Pillow.
Prints the table (cell size, foot line) that wildlife.js needs in SHEET."""
import os, numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, 'art-src'); OUT = os.path.join(HERE, '..', 'art')
SCALE = {'deer': .82, 'monkey': .74, 'panda': .8, 'pheasant': .56, 'hare': .5, 'bird': .42}   # smaller sheet = less memory
# Where the seat or the feet are when they are not the lowest point (monkeys sit with the tail hanging down).
FEET = {'monkey': {0: 206, 1: 206, 2: 206, 3: 206, 4: 497, 5: 537, 6: 537, 7: 545}}
# The pictures are copies of a Mac screen (Display P3): back to normal web colours.
M = np.array([[1.2249401, -.2249404, 0], [-.0420569, 1.0420571, 0], [-.0196376, -.0786361, 1.0982735]], np.float32)

def srgb(a):
    x = np.arange(256) / 255
    lin = np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4).astype(np.float32)
    v = np.clip(lin[a] @ M.T, 0, 1)
    return 255 * np.where(v <= .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055)

def cut(name):
    a = srgb(np.asarray(Image.open(f'{SRC}/animal-{name}.webp').convert('RGB'))).astype(np.float32)
    bg = np.median(a[30:60, 20:300].reshape(-1, 3), 0)
    ex = a[..., 1] - np.maximum(a[..., 0], a[..., 2])                       # how green
    al = np.clip(1 - (ex - 22) / (bg[1] - max(bg[0], bg[2]) - 75), 0, 1)
    k = np.maximum(al, .2)[..., None]
    rgb = np.clip((a - (1 - k) * bg) / k, 0, 255)
    # Along the edge, green light is taken out and the colour comes from just inside.
    core = nd.binary_erosion(al > .95, iterations=2)
    d, (iy, ix) = nd.distance_transform_edt(~core, return_indices=True)
    edge = (~core)[..., None]
    rgb = np.where(edge, rgb[iy, ix] * .75 + np.minimum(rgb, 255) * .25, rgb)
    lim = np.maximum(rgb[..., 0], rgb[..., 2])
    rgb[..., 1] = np.where(edge[..., 0], np.minimum(rgb[..., 1], lim), rgb[..., 1])
    al = np.clip((al - .35) / .5, 0, 1)
    al[:3] = al[-3:] = 0; al[:, :3] = al[:, -3:] = 0
    lab, n = nd.label(al > .2)
    size = nd.sum(al, lab, range(1, n + 1)); H, W = al.shape
    main = sorted([i + 1 for i in range(n) if size[i] > 2500], key=lambda i: -size[i - 1])[:12]
    assert len(main) == 12, (name, len(main))
    box = nd.find_objects(lab); cells = {}
    for i in main:
        cy, cx = nd.center_of_mass(al, lab, i)
        q = int(cy / (H / 3)) * 4 + int(cx / (W / 4)); assert q not in cells, (name, q); cells[q] = i
    # Loose bits (a whisker, a feather tip) belong to the nearest pose.
    _, (ny, nx) = nd.distance_transform_edt(~np.isin(lab, main), return_indices=True)
    near = lab[ny, nx]
    rows = [max(box[cells[r * 4 + c] - 1][0].stop for c in range(4)) for r in range(3)]
    S = SCALE[name]; pose = []
    for q in range(12):
        ys, xs = box[cells[q] - 1]; foot = FEET.get(name, {}).get(q, rows[q // 4])
        mid = nd.center_of_mass(al * (lab == cells[q]))[1]                  # the weight of the body stays over one spot
        pose.append((q, ys.start - 3, ys.stop + 3, xs.start - 3, xs.stop + 3, foot, mid))
    left = max(p[6] - p[3] for p in pose); right = max(p[4] - p[6] for p in pose)
    up = max(p[5] - p[1] for p in pose); down = max(p[2] - p[5] for p in pose)
    half = int(np.ceil(max(left, right) * S)) + 1; U = int(np.ceil(up * S)) + 1; V = int(np.ceil(max(down, 0) * S)) + 2
    cw, ch = half * 2, U + V; sheet = Image.new('RGBA', (cw * 4, ch * 3))
    for q, y0, y1, x0, x1, foot, mid in pose:
        y0, x0 = max(y0, 0), max(x0, 0)
        m = al[y0:y1, x0:x1] * (near[y0:y1, x0:x1] == cells[q])
        im = np.dstack([rgb[y0:y1, x0:x1] * m[..., None], m * 255])                              # premultiplied while it shrinks
        w, h = max(1, round(im.shape[1] * S)), max(1, round(im.shape[0] * S))
        lay = np.dstack([np.asarray(Image.fromarray(im[..., c].astype(np.float32)).resize((w, h), Image.LANCZOS)) for c in range(4)])
        A = np.clip(lay[..., 3:], 0, 255); col = np.where(A > 1, lay[..., :3] * 255 / np.maximum(A, 1), 0)
        piece = Image.fromarray(np.dstack([np.clip(col, 0, 255), A]).astype(np.uint8), 'RGBA')
        sheet.paste(piece, (cw * (q % 4) + round(half - (mid - x0) * S), ch * (q // 4) + round(U - (foot - y0) * S)))
    sheet.save(f'{OUT}/animal-{name}.webp', quality=84, method=6, alpha_quality=92)
    print(f"{name}:{{w:{cw},h:{ch},foot:{U}}},  // {sheet.size} {os.path.getsize(f'{OUT}/animal-{name}.webp') // 1024} KB, standing height {round((pose[0][5] - pose[0][1] - 3) * S)}")

for n in SCALE: cut(n)
