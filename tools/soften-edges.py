"""Two small repairs to finished paintings (v108), each run once on the file as it was in v107:
1. art/palace-ground-5-1.webp: the path at the landing pool runs out under drifted sand instead of a straight cut.
2. art/loading/frost.webp: the square patch round the loading bar, where a knot had been painted out."""
import os
import numpy as np
from PIL import Image, ImageFilter
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
rng = np.random.default_rng(4)

def load(name):
    return np.asarray(Image.open(os.path.join(ART, name)).convert('RGB')).astype(np.float32)

def save(a, name, q):
    Image.fromarray(a.clip(0, 255).astype('uint8')).save(os.path.join(ART, name), quality=q, method=6)

def soft(mask, r):
    return np.asarray(Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255

# 1. The path: x 376 to 523, ends at y 853 of this piece. Sand comes from the same rows further right.
a = load('palace-ground-5-1.webp')
x0, x1, y0, y1 = 340, 560, 690, 900
sand = a[y0:y1, x0 + 215:x1 + 215].copy()
w = x1 - x0
line = sum(np.interp(np.arange(w), np.linspace(0, w, n), rng.uniform(-s, s, n)) for n, s in ((5, 26), (12, 9), (30, 4)))
mid = np.abs(np.arange(w) - w / 2) / (w / 2)
edge = 92 - 34 * mid + line                       # the sand reaches higher at the kerbs than in the middle
mask = (np.arange(y1 - y0)[:, None] > edge[None]).astype(np.float32)
mask = soft(mask, 5)
sides = np.clip(np.minimum(np.arange(w), w - 1 - np.arange(w)) / 26, 0, 1)
mask = mask * sides[None]
a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - mask[..., None]) + sand * mask[..., None]
save(a, 'palace-ground-5-1.webp', 90)

# 2. The snow painting. The patch lies at x 906 to 1032, above the bar (2290 to 2308) and under it (2411 to 2451).
b = load('loading/frost.webp')
def heal(x0, x1, y0, y1, up):
    """Fills a strip with the painting next to it, mirrored, and lets its edges melt into what is around it."""
    pad, h = 14, y1 - y0
    src = b[y0 - h:y0][::-1] if up else b[y1:y1 + h][::-1]
    fill = src[:, x0 - pad:x1 + pad]
    m = np.zeros((h, x1 - x0 + 2 * pad), np.float32)
    m[:, pad:-pad] = 1
    m = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.BoxBlur(0))).astype(np.float32) / 255
    ramp = np.clip(np.minimum(np.arange(m.shape[1]), m.shape[1] - 1 - np.arange(m.shape[1])) / pad, 0, 1)
    m = np.repeat(ramp[None], h, 0)
    if not up:                                    # keep the bar's own shadow
        fill = fill * (1 - .42 * np.exp(-np.arange(h) / 9))[:, None, None]
    old = b[y0:y1, x0 - pad:x1 + pad]
    b[y0:y1, x0 - pad:x1 + pad] = old * (1 - m[..., None]) + fill * m[..., None]
heal(906, 1032, 2290, 2308, True)
heal(906, 1032, 2412, 2452, False)
save(b, 'loading/frost.webp', 86)
