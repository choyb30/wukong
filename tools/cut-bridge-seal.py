#!/usr/bin/env python3
"""Havoc's bridge seal, made from the game's own painted art: the arena's mist and Qi rings unrolled into
strips and turned red, and the flaming dragon seal. Writes art/bridge-seal.webp.
Run from the project folder: python3 -I tools/cut-bridge-seal.py"""
import numpy as np
from PIL import Image
W = 720                                   # one full turn of a ring, so the strip repeats without a seam
SHEET = (W + 260, 560)                    # the first 260 pixels of each strip are repeated at its end

def unroll(path, inner, outer, high):
    im = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32)
    im[..., :3] *= im[..., 3:] / 255
    size = im.shape[0]; turn = np.arange(W) / W * 2 * np.pi
    r = (outer + (inner - outer) * np.arange(high) / (high - 1))[:, None] * size / 2
    x, y = size / 2 + r * np.cos(turn), size / 2 + r * np.sin(turn)
    x0, y0 = np.clip(x.astype(int), 0, size - 2), np.clip(y.astype(int), 0, size - 2)
    fx, fy = np.clip(x - x0, 0, 1)[..., None], np.clip(y - y0, 0, 1)[..., None]
    p = (im[y0, x0] * (1 - fx) + im[y0, x0 + 1] * fx) * (1 - fy) + (im[y0 + 1, x0] * (1 - fx) + im[y0 + 1, x0 + 1] * fx) * fy
    p[..., :3] = p[..., :3] * 255 / np.maximum(p[..., 3:], 1)
    return p

def red(p, dark, mid, light):
    """Keeps the painting's light and shade, with Havoc's colours in place of its own."""
    v = (p[..., :3] @ [.3, .59, .11] / 255).clip(0, 1)[..., None]
    d, m, l = (np.array(c, np.float32) for c in (dark, mid, light))
    p[..., :3] = np.where(v < .5, d + (m - d) * v * 2, m + (l - m) * (v - .5) * 2)
    return p

def picture(p): return Image.fromarray(p.clip(0, 255).astype(np.uint8), 'RGBA')
sheet = Image.new('RGBA', SHEET)
mist = picture(red(unroll('art/arena-mist-ring.webp', .56, .98, 230), (38, 4, 16), (168, 26, 34), (255, 176, 120)))
qi = picture(red(unroll('art/arena-qi-ring.webp', .66, .98, 110), (90, 6, 14), (226, 44, 30), (255, 226, 160)))
for y, strip in ((0, mist), (232, qi)):
    sheet.paste(strip, (0, y)); sheet.paste(strip.crop((0, 0, 260, strip.height)), (W, y))
ring = np.asarray(Image.open('art/arena-qi-ring.webp').convert('RGBA').resize((210, 210), Image.LANCZOS)).astype(np.float32)
sheet.paste(picture(red(ring, (90, 6, 14), (226, 44, 30), (255, 226, 160))), (0, 346))
seals = Image.open('tools/art-src/loadout-seals.webp').convert('RGBA')
s = seals.height; dragon = seals.crop((seals.width - s, 0, seals.width, s)); dragon = dragon.crop(dragon.getbbox())
dragon.thumbnail((206, 210), Image.LANCZOS); sheet.paste(dragon, (220, 346)); print('dragon', dragon.size)
sheet.save('art/bridge-seal.webp', quality=88, method=6)
