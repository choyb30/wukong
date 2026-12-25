#!/usr/bin/env python3
"""Cuts the painted staff poses (Flow, 4 across, 3 down, on green) into art/staff-<form>.webp
and prints the frame table for `staffTable` in staff-moves.js. It also needs staff.png, the
loose staff, which becomes art/staff.webp (that one is stretched in code while it grows).
Usage: python3 -I tools/cut-staff.py <folder> [form ...] [--check out.jpg]
The folder holds <form>-draw.png and <form>-moves.png, joined up by stitch4.py.
Each frame is [x, y, w, h, feet x, feet y], and for the empty-handed ones where the fists are, from the feet.
`up` gets `fist`. The in-between sheets are <form>-between.png, joined up by stitch5.py."""
import sys, os, re, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

FORMS = ['awakening', 'infant', 'disciple', 'warrior', 'monkeyking']
#        frame     sheet    row, column
WANT = {'stand':  ('draw', 0, 0), 'reach': ('draw', 2, 0), 'ear': ('draw', 2, 1), 'needle': ('draw', 2, 2),
        'small':  ('draw', 0, 3), 'up': ('draw', 1, 1),
        'back':   ('moves', 0, 0), 'thrust': ('moves', 0, 1), 'sweep': ('moves', 0, 2), 'guard': ('moves', 0, 3),
        'charge': ('moves', 1, 0), 'leap': ('moves', 1, 1), 'slam': ('moves', 1, 2),
        'half':   ('between', 0, 1), 'coil': ('between', 0, 0),
        'sw1': ('between', 1, 0), 'sw2': ('between', 1, 1), 'sw3': ('between', 1, 2), 'sw4': ('between', 1, 3),
        'sm1': ('between', 2, 0), 'sm2': ('between', 2, 1), 'sm3': ('between', 2, 2), 'sm4': ('between', 2, 3),
        'rest':   ('moves', 2, 0), 'shout': ('moves', 2, 1), 'over': ('moves', 2, 2), 'hurt': ('moves', 2, 3)}
# In these he holds nothing: the game draws the staff through his two fists. Where they are, in the sheet.
FISTS = {'sw1': (242, 758), 'sw2': (966, 748), 'sw3': (1560, 788), 'sw4': (2080, 921),
         'sm1': (284, 1178), 'sm2': (864, 1135), 'sm3': (1524, 1183), 'sm4': (1984, 1494)}
SKIP = {'stand', 'back', 'sweep', 'slam', 'shout'}      # measured, but no longer used in the game
# The Monkey King was painted in two goes; the better version of each pose was picked by eye.
KING = {'stand': ('draw-old', 0, 0), 'reach': ('draw-new', 2, 1), 'ear': ('draw-old', 2, 1),
        'needle': ('draw-new', 2, 2), 'small': ('draw-new', 0, 3), 'up': ('draw-old', 1, 1)}
# How much smaller each painting has to be so his head matches the older frames of that form.
SIZE = {'awakening': .445, 'infant': .55, 'disciple': .55, 'warrior': .525, 'monkeyking': .535}
# The painter gave the Warrior a second tail in these poses: the outline around it, inside the pose's own square.
SECOND_TAIL = {('warrior', 'stand'): [(70, 370), (146, 385), (152, 432), (70, 440)],
               ('warrior', 'small'): [(80, 385), (146, 390), (152, 432), (80, 440)],
               ('warrior', 'charge'): [(74, 372), (130, 385), (136, 430), (74, 435)],
               ('warrior', 'slam'): [(66, 380), (204, 402), (204, 426), (120, 445), (66, 445)]}

def warm(rgb, most=.70):
    """Screen green leaves gold and fur looking lime: pulls them back to a warm gold."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    w = np.clip((g - b - 12) / 22, 0, 1) * (r > 25); limit = b + (r - b) * most
    rgb[..., 1] = g * (1 - w) + np.where(g > limit, limit + (g - limit) * .12, g) * w

def key(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    bg = np.median(a[:6].reshape(-1, 3), axis=0)
    excess = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
    alpha = np.clip(1 - (excess - 14) / (bg[1] - max(bg[0], bg[2]) - 50), 0, 1)
    alpha[alpha < .05] = 0
    k = np.maximum(alpha, .08)[..., None]
    rgb = np.clip((a - (1 - k) * bg) / k, 0, 255)
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) * 1.02 + 2)
    warm(rgb)
    label, n = nd.label(nd.binary_dilation(alpha > .12, iterations=2))
    size = nd.sum(alpha, label, range(1, n + 1)); mid = nd.center_of_mass(alpha, label, range(1, n + 1))
    H, W = alpha.shape; home = {}
    for i, ((y, x), s) in enumerate(zip(mid, size), 1):
        if s > 200: home.setdefault((min(2, int(y // (H / 3))), min(3, int(x // (W / 4)))), []).append(i)
    # A staff end that pokes into the next square belongs to the figure it came from.
    boxes = nd.find_objects(label)
    for (r, c), parts in home.items():
        for i in [i for i in parts if c and size[i - 1] < 4000 and boxes[i - 1][1].start < c * W / 4 + 60]:
            parts.remove(i); home[(r, c - 1)].append(i); print('   staff end moved', os.path.basename(path), r, c, round(size[i - 1]))
    return rgb, alpha, label, home

def opened(solid, h, w):
    """Rubs out everything thinner than h by w."""
    s = solid.astype(np.uint8)
    return nd.maximum_filter(nd.minimum_filter(s, (h, w)), (h, w)) > 0
def body(al):
    solid = opened(al > .9, 27, 27)
    return float(np.median(np.nonzero(solid if solid.any() else al > .5)[1]))
def feet(al, x):
    """His back foot, which stays planted from pose to pose, and the ground under him."""
    near = opened(al > .5, 9, 9); near[:, int(x + 110):] = False
    y = int(np.nonzero(near[:, max(0, int(x - 120)):].sum(1) > 2)[0].max()) + 1
    return float(np.nonzero(near[y - 40:y].any(0))[0].min()), y

def no_staff(al):
    """`up` holds an upright staff at arm's length: rub it out, all but the piece inside his fist."""
    solid = al > .5; tall = solid.sum(0) * (np.arange(al.shape[1]) > body(al) + 115)
    best = int(np.argmax(np.convolve(tall, np.ones(17), 'same')))
    ys = np.arange(al.shape[0])[:, None]
    wide = solid[:, best - 24:best + 25].sum(1) > 32                  # rows where the fist sticks out on both sides
    rows = np.nonzero(wide)[0]; top, low = rows.min(), rows.max()
    strip = abs(np.arange(al.shape[1]) - best) < 17
    return al * ~(strip[None] & ((ys < top) | (ys > low))), (float(best), float((top + low) / 2))

# An older frame that shows about as much of him: the new paint takes on its light, dark and colour.
LIKE = {'awakening': [1025, 880, 211, 211], 'infant': 'ready0', 'disciple': 'ready0', 'warrior': 'ready0', 'monkeyking': 'ready0'}
def tone(form, rgb, al, most=1.16):
    box = LIKE[form]
    if isinstance(box, str):
        text = open('wukong-forms.js').read(); text = text[text.index('\n  ' + form + ':{'):]
        box = json.loads(re.search('"' + box + r'":(\[[^\]]*\])', text).group(1))[:4]
    x, y, w, h = map(int, box); old = np.asarray(Image.open(f'art/form-{form}.webp').convert('RGBA').crop((x, y, x + w, y + h))).astype(np.float32)
    a, b = old[old[..., 3] > 250][:, :3], rgb[al > .98]
    lo, hi = np.percentile(b, (8, 50, 92), 0), np.percentile(a, (8, 50, 92), 0)
    gain = float(np.clip(((hi[2] - hi[0]) / (lo[2] - lo[0])).mean(), .9, most))        # one strength for all colours, or gold turns green
    shift = np.clip((hi - lo * gain).mean(0), -30 if most < 1.2 else -60, 12)
    return gain, shift

def cut(folder, form):
    frames, fist, sheets = {}, None, {}
    for name, (sheet, r, c) in {**WANT, **(KING if form == 'monkeyking' else {})}.items():
        if sheet not in sheets: sheets[sheet] = key(f'{folder}/{form}-{sheet}.png')
        rgb, alpha, label, home = sheets[sheet]
        m = alpha * np.isin(label, home[(r, c)])
        if (form, name) in SECOND_TAIL:
            H, W = m.shape; cover = Image.new('L', (W, H))
            ImageDraw.Draw(cover).polygon([(x + c * W // 4, y + r * H // 3) for x, y in SECOND_TAIL[form, name]], fill=1)
            m = m * (np.asarray(cover) == 0)
        ys, xs = np.nonzero(m > .02); box = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        rgb, m, at = rgb[box].copy(), m[box], None
        if form == 'disciple' and name in ('coil', 'half'):                  # his thin staff lost the gold of its ends
            row = int(np.argmax((m[:, -200:] > .5).sum(1))); end = np.s_[row - 12:row + 13]
            for cols in (np.s_[:95], np.s_[-95:]):
                light = rgb[end][:, cols].mean(-1, keepdims=True); gold = light * np.array([1.45, 1.05, .4], np.float32)
                rgb[end][:, cols] = np.where(light > 70, np.clip(gold, 0, 255), rgb[end][:, cols])
        if name == 'up': m, at = no_staff(m)
        middle = body(m); x, y = feet(m, middle)
        if name in FISTS: at = (FISTS[name][0] - box[1].start, FISTS[name][1] - box[0].start)
        if name in ('coil', 'half'):                # the middle and the length of his level staff: the game draws one behind it, which hides gaps
            row = int(np.argmax((m[:, -200:] > .5).sum(1))); tips = np.nonzero(m[row - 5:row + 6].max(0) > .5)[0]
            at = ((tips.min() + tips.max()) / 2, row, tips.max() - tips.min())
        frames[name] = (rgb, m, x, y, middle, at)
    lean = frames['guard'][4] - frames['guard'][2]     # his older frames stand on the middle of his trunk
    k, out = SIZE[form], {}
    gain, shift = tone(form, *frames['stand'][:2])
    for name, (rgb, m, x, y, middle, at) in frames.items():
        if name in SKIP: continue
        g, d = tone(form, rgb, m, 1.45) if WANT[name][0] == 'between' else (gain, shift)      # those sheets came out hazier
        rgb = np.clip(rgb * g + d, 0, 255); warm(rgb, .65)
        x = middle if name == 'leap' else x + lean
        ys, xs = np.nonzero(m > .02); t, b, l, q = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        art = Image.fromarray(np.dstack([rgb, m * 255]).astype(np.uint8)[t:b, l:q], 'RGBA').convert('RGBa')
        art = art.resize((round((q - l) * k), round((b - t) * k)), Image.LANCZOS).convert('RGBA')
        out[name] = [art, (x - l) * k, (y - t) * k]
        if name in FISTS: out[name] += [(at[0] - x) * k, (at[1] - y) * k]
        elif name in ('coil', 'half'): out[name] += [(at[0] - x) * k, (at[1] - y) * k, at[2] * k]
        elif at: fist = [round((at[0] - x) * k, 1), round((at[1] - y) * k, 1)]
    return out, fist

def pack(form, frames):
    width, px, py, shelf, spots = 1600, 0, 0, 0, {}
    for name, (art, *_) in sorted(frames.items(), key=lambda f: -f[1][0].height):
        if px + art.width > width: px, py, shelf = 0, py + shelf + 2, 0
        spots[name] = (px, py); px += art.width + 2; shelf = max(shelf, art.height)
    atlas = Image.new('RGBA', (width, py + shelf)); table = {}
    for name, (art, *at) in frames.items():
        atlas.paste(art, spots[name]); table[name] = [*spots[name], *art.size, *(round(v, 1) for v in at)]
    atlas.save(f'art/staff-{form}.webp', quality=88, method=6)
    print('  ', form, atlas.size, os.path.getsize(f'art/staff-{form}.webp') // 1024, 'KB')
    return table

if __name__ == '__main__':
    args = sys.argv[1:]; check = args[args.index('--check') + 1] if '--check' in args else None
    if check: args = args[:args.index('--check')]
    folder, forms = args[0], args[1:] or FORMS; tables = {}
    for form in forms:
        frames, fist = cut(folder, form); t = pack(form, frames); t['fist'] = fist; tables[form] = t
    for form, t in tables.items(): print(f'  {form}:{json.dumps(t, separators=(",", ":"))},')
    s = np.asarray(Image.open(f'{folder}/staff.png').convert('RGBA')).astype(np.float32); warm(s, .65)
    s = Image.fromarray(s.round().astype(np.uint8), 'RGBA').convert('RGBa')
    s.resize((round(s.width * .55), round(s.height * .55)), Image.LANCZOS).convert('RGBA').save('art/staff.webp', quality=92, method=6)
    if check:
        S = 290; o = Image.new('RGB', (S * 24, S * len(forms)), '#a9a08c')
        for j, form in enumerate(forms):
            sheet = Image.open(f'art/staff-{form}.webp')
            for i, n in enumerate(tables[form]):
                if n == 'fist': continue
                x, y, w, h, fx, fy, *f = tables[form][n]; a = sheet.crop((x, y, x + w, y + h))
                o.paste(a, (round(i * S + S / 2 - fx), round(j * S + S - 15 - fy)), a)
                if f: ImageDraw.Draw(o).ellipse([i * S + S / 2 + f[0] - 4, j * S + S - 15 + f[1] - 4, i * S + S / 2 + f[0] + 4, j * S + S - 11 + f[1]], fill='red')
        o.save(check, quality=88)
