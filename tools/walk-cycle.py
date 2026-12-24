"""A smooth eight-picture walk for quest 9's guards, front and back, from the two painted patrol poses (Gemini).
The painted leg is bent at hip, knee and ankle like a jointed puppet and put back under the skirt, so head, arms and staff stay still.
Used by cut-north-road.py: frames(patrol) -> (front pictures, back pictures, standing front, standing back), all on one 832 by 832 cell.
WALK TUNING: STEPS pictures in a cycle, SWING degrees at the hip, KNEE bend as the foot passes, BOB in sheet pixels.
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

STEPS, SWING, KNEE, BOB = 8, 22, 46, 7
CELL = 832
FRONT = dict(
    x0=832, hips=((1210, 538), (1288, 530)), swing=1, depth=7,
    keep=[[(832, 0), (832, 591), (1121, 591), (1121, 0)], [(1118, 0), (1118, 540), (1130, 550), (1150, 572), (1193, 588), (1207, 562), (1207, 0)],
          [(1205, 0), (1205, 572), (1224, 574), (1226, 604), (1262, 624), (1290, 606), (1305, 598), (1308, 571), (1346, 572), (1362, 545), (1362, 0)],
          [(1350, 0), (1350, 530), (1385, 660), (1600, 660), (1600, 0)],
          [(1100, 540), (1120, 553), (1268, 692), (1271, 708), (1257, 722), (1242, 719), (1100, 568)]],
    leg=[(1308, 572), (1344, 573), (1354, 566), (1374, 600), (1374, 640), (1364, 703), (1410, 696), (1446, 700), (1446, 768), (1312, 768), (1300, 690), (1284, 610), (1306, 598)],
    joints=((1326, 535), (1334, 628), (1335, 712)), top=(574, 590), flat=12, toes=(1366, 690), waist=0, foot2=None)
BACK = dict(
    x0=1664, hips=((2058, 545), (2088, 540)), swing=.62, depth=-9,
    keep=[[(1664, 0), (1664, 660), (1945, 660), (1945, 571), (1962, 566), (2001, 598), (2054, 584), (2058, 576), (2079, 576), (2084, 588), (2143, 581), (2153, 560), (2160, 0)],
          [(2140, 0), (2140, 530), (2200, 546), (2230, 600), (2496, 600), (2496, 0)],
          [(2100, 657), (2205, 543), (2245, 560), (2130, 681), (2113, 679)]],
    leg=[(2024, 594), (2054, 585), (2058, 577), (2080, 577), (2085, 588), (2114, 586), (2100, 630), (2066, 680), (2042, 702), (2028, 738), (2062, 766), (2062, 788), (1990, 788), (1948, 728), (1953, 702), (1992, 662), (2014, 622)],
    joints=((2078, 545), (2046, 648), (1996, 712)), top=(590, 602), flat=-38, toes=(9999, 0), waist=566,
    foot2=dict(shape=[(2098, 712), (2112, 702), (2134, 698), (2134, 682), (2142, 664), (2166, 652), (2204, 656), (2204, 702), (2152, 728), (2122, 742), (2098, 732)], ankle=(2122, 704)))


def shape(size, polys):
    im = Image.new('L', size)
    d = ImageDraw.Draw(im)
    for p in polys:
        d.polygon(p, fill=255)
    return np.asarray(im) > 0


def unit(deg):
    a = np.radians(deg)
    return np.array([np.sin(a), np.cos(a)])          # 0 hangs straight down, plus swings forward (right)


def turn(p, about, deg):
    a = np.radians(deg)                              # plus turns a hanging leg forward
    d = p - about
    return np.stack([d[:, 0] * np.cos(a) + d[:, 1] * np.sin(a), -d[:, 0] * np.sin(a) + d[:, 1] * np.cos(a)], 1)


class Leg:
    def __init__(self, art, k):
        self.k = k
        a = art.copy()
        a[..., 3] *= shape((a.shape[1], a.shape[0]), [k['leg']])
        lo, hi = k['top']
        mid = (np.array(k['joints'][0]) - np.array(k['joints'][1])) / (k['joints'][1][1] - k['joints'][0][1])
        for y in range(k['joints'][0][1] - 12, lo):  # more thigh, hidden under the skirt
            back = lo + (lo - y) % (hi - lo)
            a[y] = np.roll(a[back], int(round(mid[0] * (back - y))), 0)
        self.main = self.points(a)
        self.foot2 = None
        if k['foot2']:
            f = art.copy()
            f[..., 3] *= shape((f.shape[1], f.shape[0]), [k['foot2']['shape']])
            self.foot2 = self.points(f)

    @staticmethod
    def points(a):
        """Every painted pixel, three by three finer, so a turned leg has no holes."""
        ys, xs = np.nonzero(a[..., 3] > .02)
        y0, y1, x0, x1 = ys.min() - 2, ys.max() + 3, xs.min() - 2, xs.max() + 3
        part = a[y0:y1, x0:x1].copy()
        part[..., :3] *= part[..., 3:]
        fine = np.stack([ndimage.zoom(part[..., c], 3, order=1, grid_mode=True, mode='nearest') for c in range(4)], -1)
        yy, xx = np.nonzero(fine[..., 3] > .01)
        return np.stack([x0 + (xx + .5) / 3 - .5, y0 + (yy + .5) / 3 - .5], 1), fine[yy, xx]

    def pose(self, hip, thigh, shin, foot, sole):
        """World angles in degrees. Returns points and colours; sole: the painted pushing-off foot, else the flat one (back view)."""
        H, K, A = (np.array(q, float) for q in self.k['joints'])
        rest = lambda p, q: np.degrees(np.arctan2(q[0] - p[0], q[1] - p[1]))
        hip = np.array(hip, float)
        knee = hip + unit(thigh) * np.linalg.norm(K - H)
        ankle = knee + unit(shin) * np.linalg.norm(A - K)
        p, c = self.main
        up, low = unit(rest(H, K)), unit(rest(K, A))
        blend = lambda t, r: np.clip(t / (2 * r) + .5, 0, 1)
        wk = blend((p - K) @ ((up + low) / np.linalg.norm(up + low)), 20)[:, None]
        wa = blend((p - A) @ low, 9)[:, None]
        tx, ty = self.k['toes']
        wa[(p[:, 0] > tx) & (p[:, 1] > ty)] = 1          # toes always go with the foot
        q = (hip + turn(p, H, thigh - rest(H, K))) * (1 - wk) + (knee + turn(p, K, shin - rest(K, A))) * wk
        if self.foot2 is None or sole:
            q = q * (1 - wa) + (ankle + turn(p, A, foot - self.k['flat'])) * wa
            return q, c, ankle
        p2, c2 = self.foot2
        stay = wa[:, 0] < .5
        return np.vstack([ankle + turn(p2, np.array(self.k['foot2']['ankle'], float), foot), q[stay]]), np.vstack([c2, c[stay]]), ankle


def paint(points, colours, shade, k):
    """Drops the pixels on an empty cell."""
    x = np.round(points[:, 0] - k['x0']).astype(int)
    y = np.round(points[:, 1]).astype(int)
    ok = (x >= 0) & (x < CELL) & (y >= k['waist']) & (y < CELL)
    out = np.zeros((CELL * CELL, 4))
    n = np.zeros(CELL * CELL)
    i = y[ok] * CELL + x[ok]
    n = np.bincount(i, minlength=CELL * CELL)
    for ch in range(4):
        out[:, ch] = np.bincount(i, colours[ok, ch], CELL * CELL)
    a = np.clip(out[:, 3] / 8.0, 0, 1)
    rgb = out[:, :3] / np.maximum(out[:, 3:], 1e-3) * shade
    return Image.fromarray(np.dstack([rgb.reshape(CELL, CELL, 3).clip(0, 255), a.reshape(CELL, CELL) * 255]).astype(np.uint8), 'RGBA')


def leg_angles(f, k):
    """f runs 0 to 1: the heel lands at 0, the foot pushes off near .5 and swings through after."""
    f %= 1
    s = k['swing']
    thigh = 1 + SWING * s * np.cos(2 * np.pi * f)
    bend = 6 + (KNEE * (s + 1) / 2) * np.exp(-((f - .72) / .13) ** 2) + 7 * np.exp(-((f - .14) / .09) ** 2)
    roll = np.interp(f, [0, .1, .36, .54, .72, .88, 1], [14, 0, 0, -34, -30, 6, 14])
    return thigh, thigh - bend, roll


def view(art, k):
    a = art[:, :, :].copy()
    upper = a[..., 3] * shape((a.shape[1], a.shape[0]), k['keep'])
    body = Image.fromarray(np.dstack([a[..., :3], upper * 255]).clip(0, 255).astype(np.uint8), 'RGBA').crop((k['x0'], 0, k['x0'] + CELL, CELL))
    leg = Leg(a, k)

    def picture(phase, still=False):
        out = Image.new('RGBA', (CELL, CELL))
        lift = 0 if still else round(BOB * (.5 - .5 * np.cos(4 * np.pi * phase)))     # tallest as the legs pass
        for i, shade in ((1, .8), (0, 1)):                                               # far leg first
            f = phase + (.5 if i else 0)
            t, s, r = (4, -2, 0) if still and i else (-3, -7, 0) if still else leg_angles(f, k)
            hip = np.array(k['hips'][i], float) - (0, lift)
            if not still:
                hip[1] += k['depth'] * np.cos(2 * np.pi * f)
            pts, col, _ = leg.pose(hip, t, s, r, .4 < f % 1 < .86 and not still)
            out.alpha_composite(paint(pts, col, shade, k))
        out.alpha_composite(body.transform(body.size, Image.AFFINE, (1, 0, 0, 0, 1, lift)))
        return out
    return [picture(n / STEPS) for n in range(STEPS)], picture(0, True)


def frames(sheet, key):
    """key(rgb array) -> rgb and alpha (0 to 1) with the pink taken out."""
    rgb, alpha = key(np.asarray(sheet.crop((0, 0, sheet.width, CELL))).astype(np.float32))
    art = np.dstack([rgb, alpha])
    front, stand = view(art, FRONT)
    back, stand2 = view(art, BACK)
    return front, back, stand, stand2
