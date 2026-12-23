"""Make the Map 1 meadow and snow ground tiles from the full-size paintings.
Usage: python3 tools/build-ground.py SOURCE_FOLDER   (needs meadow.jpg and snow.jpg)
Evens out big light and dark patches, then joins opposite edges along the least visible line."""
import sys
import numpy as np
from PIL import Image, ImageFilter

# name: source, output width, how much of the big patches to keep, brightness, contrast, colour strength
TILES = {
    'meadow': ('meadow.jpg', 1100, .35, 1.0, .85, 1.0),
    'drift': ('snow.jpg', 1100, .45, 1.0, 1.3, 1.1),
}
SEAM = 130  # overlap used to hide each join, in output pixels
FEATHER = 5


def flatten(img, keep):
    small = img.resize((img.width // 8, img.height // 8))
    w, h = small.size
    wide = Image.new('RGB', (w * 3, h * 3))
    for i in range(3):
        for j in range(3):
            wide.paste(small, (i * w, j * h))
    soft = wide.filter(ImageFilter.GaussianBlur(w / 14)).crop((w, h, 2 * w, 2 * h)).resize(img.size, Image.BICUBIC)
    a, s = np.asarray(img, np.float32), np.asarray(soft, np.float32)
    return a - (s - s.mean((0, 1))) * (1 - keep)


def join(a):
    """Wrap left to right: blend the right strip over the left one along the cheapest path."""
    n = SEAM
    left, right = a[:, :n], a[:, -n:]
    cost = ((left - right) ** 2).sum(2)
    path = cost.copy()
    for y in range(1, len(path)):
        up = np.pad(path[y - 1], 1, constant_values=1e12)
        path[y] += np.minimum(np.minimum(up[:-2], up[1:-1]), up[2:])
    x = int(path[-1, 20:-20].argmin()) + 20
    out = a[:, :-n].copy()
    ramp = np.arange(n)
    for y in range(len(path) - 1, -1, -1):
        t = np.clip((ramp - x) / FEATHER + .5, 0, 1)[:, None]
        out[y, :n] = right[y] * (1 - t) + left[y] * t
        if y:
            lo = max(0, x - 1)
            x = lo + int(path[y - 1, lo:x + 2].argmin())
    return out


for name, (src, width, keep, light, contrast, colour) in TILES.items():
    img = Image.open(f'{sys.argv[1]}/{src}').convert('RGB')
    img = img.resize((width, round(width * img.height / img.width)), Image.LANCZOS)
    a = join(flatten(img, keep))
    a = join(a.transpose(1, 0, 2)).transpose(1, 0, 2)
    mean = a.mean((0, 1))
    a = (mean + (a - mean) * contrast) * light
    grey = a.mean(2, keepdims=True)
    a = grey + (a - grey) * colour
    out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    out.save(f'art/tex-{name}.webp', quality=82, method=6)
    print(name, out.size, mean.round())
