# Puts the few things of the road events (road-life.js) in one small sheet, art/road-life.webp.
# All of them are cut from pictures the game already has. Run: python3 tools/pack-road-life.py
from PIL import Image
A = 'art/'
CUTS = [('cart', 'village', (880, 1285, 1010, 1460), 130), ('chest', 'foothill-camp', (0, 360, 180, 540), 110),
        ('camp', 'trail-signs2', (187, 0, 387, 180), 180), ('ball', 'trail-signs2', (548, 0, 620, 72), 60),
        ('peach', 'trail-signs2', (481, 0, 544, 60), 40), ('sled', 'north-sled', (0, 0, 290, 190), 150)]
parts, x = [], 0
for name, sheet, box, high in CUTS:
    m = Image.open(A + sheet + '.webp').convert('RGBA').crop(box)
    m = m.crop(m.getchannel('A').point(lambda v: 255 * (v > 20)).getbbox())
    m = m.resize((round(m.width * high / m.height), high), Image.LANCZOS) if m.height > high else m
    parts.append((name, m, x)); x += m.width + 4
o = Image.new('RGBA', (x, max(m.height for _, m, _ in parts)))
for name, m, at in parts: o.paste(m, (at, 0))
o.save(A + 'road-life.webp', quality=92, method=6)
print('const RECT={' + ','.join(f'{n}:[{at},0,{m.width},{m.height}]' for n, m, at in parts) + '}')
