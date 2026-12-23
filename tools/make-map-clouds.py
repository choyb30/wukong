#!/usr/bin/env python3
"""Makes art/map-clouds.webp, the cloud over unexplored parts of the mountain map. Run from the project folder."""
import numpy as np
from PIL import Image, ImageFilter
N = 768
rng = np.random.default_rng(5)
def lit(a): return np.clip(a, 0, 1)
y, x = np.mgrid[0:N, 0:N].astype(np.float32)
# Rounded puffs in rows, each lit from above, laid from the top of the map down like painted cloud banks.
out = np.ones((N, N, 3), np.float32) * [.74, .81, .82]
for row in range(-1, 12):
    for i in range(-1, 8):
        cx = (i + (row % 2) * .5 + rng.uniform(-.45, .45)) * N / 6
        cy = (row + rng.uniform(-.5, .5)) * N / 10 + 30
        rx = N / 6 * rng.uniform(.4, 1.1); ry = rx * rng.uniform(.45, .75)
        dx, dy = (x - cx) / rx, (y - cy) / ry
        wob = .10 * np.sin(np.arctan2(dy, dx) * rng.integers(4, 7) + rng.uniform(0, 6))
        d = np.sqrt(dx * dx + dy * dy) + wob
        a = lit((1 - d) / .22)[..., None] * .8
        shade = lit(.5 - dy * .55)[..., None]
        col = np.array([.66, .75, .78]) * (1 - shade) + np.array([.97, .975, .95]) * shade
        out = out * (1 - a) + col * a
im = Image.fromarray((lit(out) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3.2))
im.save('art/map-clouds.webp', quality=80)
