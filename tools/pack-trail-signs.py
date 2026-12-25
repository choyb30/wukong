"""Packs the things lying along the first road into art/trail-signs.webp: the little ones' ball and flag, a peach,
the raiders' cold campfire, and a peach cart tipped over and burnt. All cut from the village sheets.
Prints the RECT table for opening-trail.js. Run: python3 -I tools/pack-trail-signs.py, then node tools/make-bamboo-ball.js (the float it cuts is only a stand-in)."""
import os
from PIL import Image, ImageEnhance
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sheet = lambda n: Image.open(os.path.join(ROOT, 'art', n)).convert('RGBA')
games, village = sheet('village-games.webp'), sheet('village.webp')
cut = lambda im, x, y, w, h: im.crop((x, y, x + w, y + h))
def tall(im, h): return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
def burnt(im):
    """Darker and browner, blackest at one end."""
    out = ImageEnhance.Color(im).enhance(.55); px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a:
                k = .3 + .5 * x / out.width
                px[x, y] = (int(r * k), int(g * k), int(b * k), a)
    return out
cart = tall(cut(village, 883, 1286, 124, 170), 170).rotate(78, Image.BICUBIC, expand=True)
cart = cart.crop(cart.getbbox())
parts = [('cart', burnt(cart)), ('camp', tall(cut(village, 619, 799, 266, 239), 180)), ('flag', tall(cut(games, 690, 0, 117, 150), 110)),
         ('peach', tall(cut(games, 438, 234, 115, 110), 60)), ('ball', cut(games, 0, 368, 59, 70))]
W = sum(p.width + 4 for _, p in parts); out = Image.new('RGBA', (W, max(p.height for _, p in parts))); x = 0; rect = []
for name, p in parts:
    out.paste(p, (x, 0)); rect.append('%s:[%d,0,%d,%d]' % (name, x, p.width, p.height)); x += p.width + 4
to = os.path.join(ROOT, 'art', 'trail-signs2.webp'); out.save(to, quality=88, method=6)
print(out.size, os.path.getsize(to)); print('{' + ','.join(rect) + '}')
