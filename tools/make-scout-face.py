# The Red Sash Scout's two talking faces for the scene "clamp" (story-scenes.js), cut from his fight sheet and drawn larger.
# Run from the game folder: python3 -I tools/make-scout-face.py   Writes art/scout-face.webp, faces side by side, 480 high.
from PIL import Image, ImageFilter
sheet = Image.open('art/mob-foothill-raiders.webp').convert('RGBA')
TALL = 480
FACES = {'mean': (98, 98, 226, 226), 'grin': (742, 104, 870, 232)}
cut = []
for name, box in FACES.items():
    p = sheet.crop(box); k = TALL / p.height
    p = p.convert('RGBa').resize((round(p.width * k), TALL), Image.LANCZOS).convert('RGBA')
    a = p.getchannel('A').point(lambda v: max(0, min(255, (v - 70) * 2)))
    p = p.filter(ImageFilter.UnsharpMask(5, 160, 2)); p.putalpha(a); cut.append((name, p))
out = Image.new('RGBA', (sum(p.width + 4 for _, p in cut), TALL)); x = 0
for name, p in cut:
    out.paste(p, (x, 0)); print(name, [x, 0, p.width, TALL]); x += p.width + 4
out.save('art/scout-face.webp', quality=88, method=6)
