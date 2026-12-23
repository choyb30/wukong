"""Makes art/opening-jade.webp from the jade carving Hayden picked in Google Flow (2026-12-23):
trims the slab's bright rim and lifts the murky green to a clearer jade.
Run: python3 tools/cut-opening-jade.py source.jpg     Needs: pip install pillow numpy"""
import os, sys
import numpy as np
from PIL import Image
RIM = .036        # how much of each edge to trim
KEEP = .22        # how much of the original colour stays
JADE = np.array([[6, 44, 36], [26, 98, 78], [74, 152, 122], [176, 222, 196]], np.float32)   # shadow to highlight

im = Image.open(sys.argv[1]).convert('RGB')
r = round(im.width * RIM)
im = im.crop((r, r, im.width - r, im.height - r))
a = np.asarray(im, np.float32)
x = np.clip((a @ [.3, .59, .11] / 255 - .10) / .62, 0, 1) * 3
jade = np.stack([np.interp(x, [0, 1, 2, 3], JADE[:, c]) for c in range(3)], -1)
out = Image.fromarray(np.clip(jade * (1 - KEEP) + a * KEEP, 0, 255).astype(np.uint8))
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'opening-jade.webp')
out.save(path, quality=82, method=6)
print(im.size, os.path.getsize(path), 'bytes')
