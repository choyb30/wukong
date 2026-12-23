#!/usr/bin/env python3
"""Saves the game's PNG and JPG art as WebP, about a quarter of the size, and points the code at the new files.
Sizes in pixels and see-through edges stay the same. Icons stay PNG because phones need that for the home screen.
Run from the project folder: python3 -I tools/shrink-art.py"""
import glob, io, os, re
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
files = [f for f in glob.glob('art/**/*', recursive=True) if f.endswith(('.png', '.jpg'))]
code = [f for f in os.listdir('.') if f.endswith(('.js', '.css', '.html'))]
before = after = 0
for f in sorted(files):
    im = Image.open(f); im = im.convert('RGBA' if 'A' in im.getbands() or 'transparency' in im.info else 'RGB')
    new = os.path.splitext(f)[0] + '.webp'
    assert not os.path.exists(new), new + ' is already there'
    im.save(new, quality=92, alpha_quality=100, method=6, exact=False)
    a, b = np.asarray(im, float), np.asarray(Image.open(new).convert(im.mode), float)
    assert a.shape == b.shape
    seen = a[..., 3] > 8 if im.mode == 'RGBA' else np.ones(a.shape[:2], bool)
    off = np.abs(a[..., :3] - b[..., :3])[seen]
    alpha = np.abs(a[..., 3] - b[..., 3]).max() if im.mode == 'RGBA' else 0
    x, y = os.path.getsize(f), os.path.getsize(new)
    print(f'{x/1e6:5.2f} -> {y/1e6:5.2f} MB  average change {off.mean():.2f} of 255, see-through change {alpha:.0f}  {f}')
    before += x; after += y
    os.remove(f)
    for c in code:
        s = open(c).read(); t = s.replace(os.path.basename(f), os.path.basename(new))
        if t != s: open(c, 'w').write(t)
print(f'total {before/1e6:.1f} -> {after/1e6:.1f} MB')
