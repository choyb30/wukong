"""The straight gate of quest 9 and the snow camp, from Hayden's Gemini sheet (post, door leaf, skull on flat magenta).
Usage: python3 -I tools/cut-straight-gate.py gate-pieces.png
Replaces the two old leaning gates on the left of art/snow-gate.webp; the throne on the right stays. Boxes: GATE in snow-camp.js.
"""
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'snow-gate.webp')
sheet = Image.open(sys.argv[1]).convert('RGB').crop((3, 3, 925, 615))
a = np.asarray(sheet).astype(np.float32)
back = np.median(a[:20].reshape(-1, 3), 0)
pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
full = min(back[0], back[2]) - back[1]
alpha = np.clip(1 - (pink - full * .1) / (full * .55), 0, 1)
alpha[alpha < .15] = 0
rgb = np.clip((a - back * (1 - alpha[..., None])) / np.maximum(alpha, .05)[..., None], 0, 255)
spill = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, None) * (ndimage.minimum_filter(alpha, 7) < .98)
rgb[..., 0] -= spill
rgb[..., 2] -= spill
art = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')


def item(x0, x1, keep=None):
    im = art.crop((x0, 0, x1, art.height))
    if keep:
        mask = Image.new('L', im.size)
        ImageDraw.Draw(mask).polygon([(x - 3 - x0, y - 3) for x, y in keep], fill=255)
        im.putalpha(Image.fromarray(np.minimum(np.asarray(mask), np.asarray(im)[..., 3])))
    return im.crop(Image.fromarray(((np.asarray(im)[..., 3] > 60) * 255).astype(np.uint8)).getbbox())


post, leaf = item(20, 300), item(325, 600)
# The skull and its horns, without the log it was painted on.
skull = item(620, 922, [(630, 240), (690, 192), (735, 222), (755, 228), (800, 196), (832, 214), (846, 240), (846, 268), (843, 285), (850, 284), (862, 272), (867, 274),
                        (858, 291), (842, 304), (832, 301), (824, 288), (824, 268), (819, 250), (808, 244), (795, 246), (787, 258), (793, 272), (795, 281), (787, 288),
                        (784, 299), (776, 308), (768, 311), (761, 330), (759, 340), (750, 351), (738, 359), (729, 352), (722, 360), (716, 378), (706, 384), (698, 383), (690, 379),
                        (691, 350), (697, 310), (689, 296), (692, 262), (706, 250), (700, 240), (688, 240), (674, 282), (656, 284), (634, 262)])
skull = skull.resize((150, round(skull.height * 150 / skull.width)), Image.LANCZOS)
out = Image.open(OUT).convert('RGBA')
out.paste((0, 0, 0, 0), (0, 0, 634, out.height))
spots = {'post': (post, 0, 0), 'leaf': (leaf, 250, 0), 'skull': (skull, 250, 436)}
# The beam and the edge of the shut door both run away from the viewer: bare wood cut from the post and the leaf.
beam = art.crop((108, 255, 202, 311)).resize((60, 304), Image.LANCZOS)
# Snow along the beam: the painted snow from the top of the door leaf, stood on end.
cap = leaf.crop((12, 0, 232, 30))
c = np.asarray(cap).astype(int)
cap.putalpha(Image.fromarray(np.where(c[..., 2] > 165, c[..., 3], 0).astype(np.uint8)))
cap = cap.rotate(-90, expand=True).resize((34, 290), Image.LANCZOS)
beam.alpha_composite(cap, (12, 6))
spots['beam'] = (beam, 500, 0)
edge = leaf.crop((leaf.width // 2 - 22, 22, leaf.width // 2 + 24, leaf.height)).resize((46, 400), Image.LANCZOS)
spots['edge'] = (edge, 570, 0)
for name, (im, x, y) in spots.items():
    out.paste(im, (x, y))
    print(name, [x, y, im.width, im.height])
out.save(OUT, quality=90, method=6)
