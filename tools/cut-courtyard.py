"""Makes art/courtyard.webp from the slanted wall, gate and fence in art/props2.webp:
straight pieces for the square courtyard at the back gate and the village fence.
Run from the game folder: python3 tools/cut-courtyard.py"""
from PIL import Image, ImageDraw
import random

sheet = Image.open('art/props2.webp').convert('RGBA')


def straight(box, slope):
    x, y, w, h = box
    extra = int(abs(slope) * w) + 2
    a = Image.new('RGBA', (w, h + 2 * extra))
    a.paste(sheet.crop((x, y, x + w, y + h)), (0, extra))
    a = a.transform(a.size, Image.AFFINE, (1, 0, 0, slope, 1, -slope * w / 2), Image.BICUBIC)
    return a.crop(a.getbbox())


def snow(img, y, depth, seed):
    """Lies along a roof: a soft white bank with an uneven lower edge."""
    rnd, w = random.Random(seed), img.width
    big = Image.new('L', (w * 3, img.height * 3))
    d = ImageDraw.Draw(big)
    x = -10
    while x < w + 10:
        r, drop = rnd.uniform(9, 20), rnd.uniform(.35, 1) * depth
        if rnd.random() < .78:
            d.ellipse([(x - r) * 3, (y - 5) * 3, (x + r) * 3, (y + drop) * 3], fill=235)
        x += r * .8
    mask = big.resize(img.size, Image.LANCZOS)
    alpha = img.getchannel('A')
    shade = Image.new('RGBA', img.size, (168, 192, 214, 255))
    white = Image.new('RGBA', img.size, (240, 246, 251, 255))
    low = Image.new('L', img.size)
    low.paste(mask, (0, 3))
    out = Image.composite(shade, img, low)
    out = Image.composite(white, out, mask)
    out.putalpha(alpha)
    return out


wall = straight((242, 0, 257, 253), -.497)
face = wall.crop((34, 0, 234, wall.height))
twin = Image.new('RGBA', (400, face.height))
twin.paste(face, (0, 0))
twin.paste(face.transpose(Image.FLIP_LEFT_RIGHT), (200, 0))
front = snow(twin, 4, 20, 3)

# The side walls run away from us, so only their tiled tops show: two slopes, back to back.
tiles = twin.crop((0, 11, 400, 44)).resize((400, 36))
top = Image.new('RGBA', (400, 72))
top.paste(tiles.transpose(Image.FLIP_TOP_BOTTOM).transpose(Image.FLIP_TOP_BOTTOM), (0, 36))
top.paste(tiles.transpose(Image.FLIP_TOP_BOTTOM), (0, 0))
side = snow(top, 34, 14, 8).rotate(90, expand=True).crop((0, 0, 72, 200))
# It is drawn at the height of the wall, so there is empty space under it.
tall = Image.new('RGBA', (72, 332))
tall.paste(side, (0, 0))

# Half the gate and its mirror image: a gate seen square on.
gate = straight((0, 0, 240, 308), .38)
half = gate.crop((0, 0, 112, gate.height))
# Swing the door open: squeeze it against its post.
leaf = half.crop((70, 124, 112, 226))
half.paste(Image.new('RGBA', leaf.size), (70, 124))
half.paste(leaf.resize((17, 102), Image.LANCZOS), (70, 124))
door = Image.new('RGBA', (224, gate.height))
door.paste(half, (0, 0))
door.paste(half.transpose(Image.FLIP_LEFT_RIGHT), (112, 0))
door = snow(door.crop(door.getbbox()), 26, 18, 5)

rail = straight((688, 310, 192, 187), .53)
out = Image.new('RGBA', (1024, 336))
for name, img, at in (('snow_yardwall', front, (0, 0)), ('snow_yardgate', door, (410, 0)), ('snow_yardside', tall, (650, 0)), ('villagerail', rail, (730, 0))):
    out.paste(img, at)
    print(name, [*at, *img.size])
out.save('art/courtyard.webp', quality=90, method=6)
