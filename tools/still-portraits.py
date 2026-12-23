"""Takes the first frame of each moving Wukong portrait for the small round pictures (profile button, profile page, fight HUD).
Run after tools/cut-forms.py. Writes art/face-<form>.webp."""
import glob, os
from PIL import Image

SIZE = 216
for path in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'portrait-*.webp'))):
    im = Image.open(path); im.seek(0)
    out = path.replace('portrait-', 'face-')
    im.convert('RGBa').resize((SIZE, SIZE), Image.LANCZOS).convert('RGBA').save(out, quality=86, method=6)
    print(os.path.basename(out), os.path.getsize(out), 'bytes')
