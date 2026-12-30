"""The three dragon kings with the Monkey King's armour in their hands (v186).
Takes tools/art-src/kings/people-before.webp, puts the three repainted kings (tools/art-src/kings) in their old places
and writes art/palace-people2.webp. Prints the boxes for FOLK in dragon-sea.js.
Run from the game folder: python3 -I tools/cut-king-gifts.py"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
TALL = 198                       # height of a king in the sheet
def cut(name):
    a = np.asarray(Image.open(f'tools/art-src/kings/{name}.png').convert('RGB')).astype(np.float32)
    back = np.median(a[:6].reshape(-1, 3), 0)
    pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]                 # how magenta a dot is
    full = min(back[0], back[2]) - back[1]
    alpha = 1 - np.clip((pink / full - .12) / .7, 0, 1)
    lab, n = nd.label(alpha > .3); size = nd.sum(alpha > .3, lab, range(1, n + 1))
    keep = lab == 1 + int(np.argmax(size)); alpha *= nd.binary_dilation(keep, iterations=2)
    rgb = (a - back * (1 - alpha[..., None])) / np.maximum(alpha[..., None], .15)
    spill = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, None)
    edge = nd.binary_dilation(alpha < .5, iterations=4) | (spill > 14)
    rgb[..., 0] -= spill * edge; rgb[..., 2] -= spill * edge
    im = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
    ys, xs = np.nonzero(alpha > .3); im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    p = Image.fromarray(im, 'RGBA').convert('RGBa')
    return p.resize((round(p.width * TALL / p.height), TALL), Image.LANCZOS).convert('RGBA')
old = Image.open('tools/art-src/kings/people-before.webp').convert('RGBA')
sheet = Image.new('RGBA', (old.width, old.height)); sheet.paste(old)
sheet.paste((0, 0, 0, 0), (130, 0, 604, 203))
x = 0
for name, at in (('aorun', (130, 0)), ('aoqin', None), ('aoshun', None)):
    im = cut(name); at = at or (x, 0); sheet.paste(im, at); x = at[0] + im.width + 4
    print(f'{name}:[{at[0]},{at[1]},{im.width},{im.height},90]', 'free until 604' if x <= 611 else 'TOO WIDE')
sheet.save('art/palace-people2.webp', quality=88, method=6)
