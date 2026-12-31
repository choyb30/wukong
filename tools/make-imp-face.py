# The imp's three talking faces for the scene "split" (story-scenes.js), cut from his fight sheet and drawn larger.
# Run from the game folder: python3 -I tools/make-imp-face.py   Writes art/imp-face.webp, faces side by side, all 480 high.
from PIL import Image, ImageFilter
sheet = Image.open('art/mob-imp.webp').convert('RGBA')
TALL = 480
FACES = {'beaten': (680, 1050, 830, 1200), 'laugh': (55, 515, 225, 685), 'afraid': (355, 1032, 515, 1192)}
cut = []
for name, box in FACES.items():
    p = sheet.crop(box); k = TALL / p.height
    p = p.convert('RGBa').resize((round(p.width * k), TALL), Image.LANCZOS).convert('RGBA')
    a = p.getchannel('A').point(lambda v: max(0, min(255, (v - 70) * 2)))
    p = p.filter(ImageFilter.UnsharpMask(5, 160, 2)); p.putalpha(a); cut.append((name, p))
out = Image.new('RGBA', (sum(p.width + 4 for _, p in cut), TALL)); x = 0
for name, p in cut:
    out.paste(p, (x, 0)); print(name, [x, 0, p.width, TALL]); x += p.width + 4
out.save('art/imp-face.webp', quality=88, method=6)
