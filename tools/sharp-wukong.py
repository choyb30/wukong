"""The big, sharp pictures of the opening screens (onboarding.js). Wukong's own drawings are only 420 and 360 px,
and a phone shows them at about 1000, so they looked blurry there. Each is made about three times as big, then its
soft lines are pulled tight, so it stays the same drawing. Needs: pip install opencv-python-headless
art/opening-wukong-NAME.webp  1400x1260: the first form from art/portrait-awakening.webp, the grown ones from the
                              paintings they were drawn after, tools/art-src/form-NAME.webp (TALL = how high each stands)
art/opening-poses.webp        four poses in one row, 900 px each, from art/home-awakening.webp (POSES: row, column)
art/opening-tick.webp         the brush tick on a picked habit, one ink stroke
art/opening-scene.webp        the Home Screen's painting at its full size, from art/loading/foothills-2.webp
Run from the game folder: python3 tools/sharp-wukong.py"""
import cv2
import numpy as np
from PIL import Image

TALL = {'infant': .97, 'disciple': .95, 'warrior': .99, 'monkeyking': .9}
POSES = [(1, 1), (3, 1), (3, 3), (0, 1)]   # worried, headband loosens, relief, happy: the order of STEPS in onboarding.js

INK = (43, 29, 20)


def tighten(img, depth=2.2, blur=2.2, most=1.8):
    """Moves colours towards the nearest line, which makes soft edges narrow without a pale rim."""
    grey = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    edge = np.hypot(cv2.Sobel(grey, cv2.CV_32F, 1, 0), cv2.Sobel(grey, cv2.CV_32F, 0, 1))
    edge = cv2.GaussianBlur(np.clip(edge * 1.2, 0, 1), (0, 0), blur)
    h, w = grey.shape
    x, y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    dx, dy = (np.clip(cv2.Sobel(edge, cv2.CV_32F, *d) * depth * 3, -most, most) for d in ((1, 0), (0, 1)))
    return cv2.remap(img, x - dx, y - dy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def clean(img, much=.8):
    img = cv2.bilateralFilter(img, 9, 22, 4)
    img = cv2.addWeighted(tighten(img), much, img, 1 - much, 0)
    return cv2.addWeighted(img, 1.5, cv2.GaussianBlur(img, (0, 0), 1.6), -.5, 0)


def big(pic, size):
    a = np.array(pic.convert('RGBA'))
    rgb, alpha = a[..., :3].copy(), a[..., 3]
    # Outside him everything is ink, and the outermost pixels lean to it: his outline stays whole, with no pale rim.
    deep = cv2.distanceTransform((alpha > 128).astype(np.uint8), cv2.DIST_L2, 5)
    own = np.clip((deep - .4) / 1.8, 0, 1)[..., None] * (alpha[..., None] / 255)
    rgb = (rgb * own + np.array(INK) * (1 - own)).astype(np.uint8)
    rgb = clean(cv2.resize(rgb, (size, size), interpolation=cv2.INTER_LANCZOS4))
    edge = cv2.GaussianBlur(cv2.resize(alpha, (size, size), interpolation=cv2.INTER_CUBIC), (0, 0), 1.3).astype(np.float32) / 255
    edge = np.clip((edge - .5) * 2.4 + .42, 0, 1)
    return Image.fromarray(np.dstack([rgb, (edge * 255).astype(np.uint8)]))


def painting(name):
    """A grown form with his staff and its soft glow, feet on the bottom edge, in a 1400x1260 picture."""
    pic = Image.open(f'tools/art-src/form-{name}.webp')
    x0, y0, x1, y1 = pic.getchannel('A').point(lambda v: 255 * (v > 60)).getbbox()
    a = np.array(pic).astype(np.float32)
    k = min(1260 * TALL[name] / (y1 - y0), 1400 / (x1 - x0))
    move = np.float32([[k, 0, 700 - k * (x0 + x1) / 2], [0, k, 1254 - k * y1]])
    alpha = np.clip(cv2.warpAffine(a[..., 3], move, (1400, 1260), flags=cv2.INTER_CUBIC), 0, 255)
    thick = cv2.warpAffine(a[..., :3] * a[..., 3:] / 255, move, (1400, 1260), flags=cv2.INTER_LANCZOS4)
    solid = alpha[..., None] / 255
    rgb = np.where(solid > .02, thick / np.maximum(solid, .02), INK)
    rgb = rgb * np.clip(solid * 3, 0, 1) + np.array(INK) * (1 - np.clip(solid * 3, 0, 1))
    return Image.fromarray(np.dstack([clean(np.clip(rgb, 0, 255).astype(np.uint8)), alpha.astype(np.uint8)]))


def tick():
    """One stroke of a loaded brush: press down, swing up, and the hairs run dry at the end."""
    s, w, h = 4, 200, 180
    rnd = np.random.default_rng(11)

    def curve(*p):
        t, p = np.linspace(0, 1, 600)[:, None], np.array(p, float)
        return (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3]
    path = np.vstack([curve((24, 84), (40, 88), (56, 112), (70, 143)), curve((70, 143), (86, 112), (128, 52), (188, 18))])
    at = np.linspace(0, 2, 1200)
    wide = np.interp(at, [0, .12, .45, .85, 1, 1.12, 1.4, 1.75, 2], [2, 10, 7.5, 12, 13.5, 11, 8.5, 7, 3.5])
    ink, along, across = (np.zeros((h * s, w * s), np.float32) for _ in range(3))
    turn = np.gradient(path, axis=0)
    turn /= np.hypot(*turn.T)[:, None]
    yy, xx = np.mgrid[0:h * s, 0:w * s].astype(np.float32) / s
    near = np.full(ink.shape, 1e9, np.float32)
    ink -= 99
    for (x, y), r, (tx, ty), u in zip(path[::4], wide[::4], turn[::4], at[::4]):
        d = (xx - x) ** 2 + (yy - y) ** 2
        ink = np.maximum(ink, r - np.sqrt(d))
        hit = d < near
        near[hit], along[hit] = d[hit], u
        across[hit] = ((xx - x) * ty - (yy - y) * tx)[hit]
    rough = cv2.GaussianBlur(rnd.random(ink.shape).astype(np.float32), (0, 0), 7)
    ink += (rough - .5) * 14
    hairs = cv2.resize(rnd.random((1, 90)).astype(np.float32), (2000, 1), interpolation=cv2.INTER_CUBIC)[0]
    hair = hairs[np.clip((across + 20) * 50, 0, 1999).astype(int)] + (rough - .5) * 2
    dry = np.clip((along - 1.25) / .75, 0, 1) * .75
    solid = np.clip(ink * 1.6 + .5, 0, 1) * (1 - np.clip((hair - 1 + dry) * 6, 0, 1))
    solid = cv2.resize(solid, (w * 2, h * 2), interpolation=cv2.INTER_AREA)
    return Image.fromarray(np.dstack([np.full((h * 2, w * 2, 3), INK, np.uint8), (solid * 255).astype(np.uint8)]))


if __name__ == '__main__':
    first = Image.new('RGBA', (1400, 1260))
    first.paste(big(Image.open('art/portrait-awakening.webp'), 1260), (70, 0))
    first.save('art/opening-wukong-awakening.webp', quality=84, method=6)
    for name in TALL:
        painting(name).save(f'art/opening-wukong-{name}.webp', quality=84, method=6)
    tick().save('art/opening-tick.webp', quality=88, method=6)
    sheet = Image.open('art/home-awakening.webp').convert('RGBA')
    row = Image.new('RGBA', (900 * len(POSES), 900))
    for i, (r, c) in enumerate(POSES):
        row.paste(big(sheet.crop((c * 360, r * 360, c * 360 + 360, r * 360 + 360)), 900), (i * 900, 0))
    row.save('art/opening-poses.webp', quality=84, method=6)
    scene = np.array(Image.open('art/loading/foothills-2.webp').convert('RGB').crop((0, 425, 1512, 2325)))
    soft = cv2.GaussianBlur(scene, (0, 0), 1.2)
    Image.fromarray(cv2.addWeighted(scene, 1.4, soft, -.4, 0)).save('art/opening-scene.webp', quality=80, method=6)
