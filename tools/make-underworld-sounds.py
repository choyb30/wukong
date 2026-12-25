# Makes the Underworld's background sounds, art/sfx/underworld.m4a for underworld-sound.js:
#   python3 -I tools/make-underworld-sounds.py FOLDER_WITH_WHISPERS_MP3
# The wind, the far-off temple bell and the chains are made here. The whispers are an ElevenLabs recording (free plan, credited in
# Settings, not for commercial use). Sounds lie one after another; the script prints where each starts and how long it lasts.
import os, subprocess, sys
import numpy as np
RATE = 32000
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'sfx', 'underworld.m4a')
LEVEL = .06          # every sound ends up this loud to the ear; underworld-sound.js sets how loud each one is
WIND = 24.           # seconds; its end runs into its beginning
rng = np.random.default_rng(13)

def shape(x, gain):
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    return np.fft.irfft(np.fft.rfft(x) * gain(np.maximum(f, 1)), len(x))
def ear(f):          # how strongly the ear hears each pitch (A-weighting)
    return 1.259 * 12194 ** 2 * f ** 4 / ((f * f + 20.6 ** 2) * np.sqrt((f * f + 107.7 ** 2) * (f * f + 737.9 ** 2)) * (f * f + 12194 ** 2))
def even(x, ms=400):
    n = int(RATE * ms / 1000); x = x * LEVEL / np.sqrt(np.convolve(shape(x, ear) ** 2, np.ones(n) / n, 'same').max()); top = np.abs(x).max()
    return x * .85 / top if top > .85 else x
def edges(x, up, down):
    a, b = int(up * RATE), int(down * RATE); x = x.copy(); x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2; x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2; return x
def cave(x, seconds, wet, dull=1800, tail=None):      # a large empty place: a long, dull echo
    n = int(seconds * 1.6 * RATE); t = np.arange(n) / RATE
    echo = shape(rng.normal(0, 1, n) * np.exp(-t * 6.9 / seconds) * np.minimum(t / .03, 1), lambda f: 1 / (1 + (f / dull) ** 2) * (f > 120)); echo /= np.sqrt((echo ** 2).sum())
    size = len(x) + n; y = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(echo, size), size)
    y = y * wet; y[:len(x)] += x * (1 - wet); return y[:int((tail or 99) * RATE)]

def wind():          # all its swells are whole waves over the loop, so it never jumps
    n = int(WIND * RATE); t = np.arange(n) / n * 2 * np.pi; out = np.zeros(n)
    for mid, wide, loud, a, b in [(190, .5, 1., 2, 3), (330, .22, .8, 3, 5), (520, .12, .42, 1, 4), (1100, .5, .12, 5, 7)]:
        band = shape(rng.normal(0, 1, n), lambda f: np.exp(-(np.log(f / mid) / wide) ** 2 / 2)); band /= band.std()
        swell = .55 + .3 * np.sin(t * a + rng.random() * 6.3) + .15 * np.sin(t * b + rng.random() * 6.3); out += band * swell ** 1.5 * loud
    return even(out, 1000)

def bell():          # an old bronze temple bell a long way off: slow, sour partials that beat against each other
    t = np.arange(int(8.5 * RATE)) / RATE; x = np.zeros(len(t))
    for r, loud, life in [(1, .55, 5), (2, 1, 4.2), (2.41, .5, 3), (3.02, .55, 2.3), (4.15, .3, 1.5), (5.43, .2, .9), (6.8, .1, .5)]:
        for d in (0, .55): x += np.sin(2 * np.pi * (104 * r + d) * t + rng.random() * 6.3) * loud * np.exp(-t / life)
    return edges(even(cave(x * np.minimum(t / .012, 1), 3.4, .62, 1100, 9)), .004, 2.5)

def chains(links):   # single links knocking together, then a short drag
    x = np.zeros(int(3.2 * RATE)); at = .15
    for i in range(links):
        n = int(.35 * RATE); t = np.arange(n) / RATE; base = rng.uniform(620, 980); hit = sum(np.sin(2 * np.pi * base * r * t + rng.random() * 6) * np.exp(-t / d) * a for r, d, a in [(1, .07, 1), (1.62, .05, .8), (2.37, .04, .7), (3.48, .025, .5), (4.9, .015, .3)])
        hit += rng.normal(0, 1, n) * np.exp(-t / .006) * .8; k = int(at * RATE); x[k:k + n] += hit[:len(x) - k] * rng.uniform(.25, 1); at += rng.exponential(.12) + .035
        if at > 2.7: break
    t = np.arange(len(x)) / RATE; x += shape(rng.normal(0, 1, len(x)), lambda f: np.exp(-(np.log(f / 1500) / .5) ** 2 / 2)) * .5 * np.exp(-((t - 1.2) / .5) ** 2)
    return edges(even(cave(shape(x, lambda f: 1 / (1 + (f / 2600) ** 4) * (f > 200)), 1.8, .5, 2000, 4.2)), .02, 1.2)

def whispers():
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(sys.argv[1], 'whispers.mp3'), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    x = shape(np.frombuffer(raw, np.float32).astype(np.float64), lambda f: 1 / np.sqrt(1 + (260 / f) ** 6) / np.sqrt(1 + (f / 4200) ** 4)); half = len(x) // 2
    return [edges(even(cave(edges(p, .5, .5), 2.2, .45, 2600, 5)), .3, 1.4) for p in (x[:half], x[half:])]

w = wind(); lead = int(.25 * RATE); parts = [('wind', np.concatenate([w[-lead:], w, w[:lead]]))]          # a bit of overlap on both sides for the loop
parts += [('bell', bell()), ('chains', chains(13)), ('chains', chains(8))] + [('whispers', p) for p in whispers()]
all_, at = [], 0
for name, x in parts:
    print(f"{name}: [{(at + (lead if name == 'wind' else 0)) / RATE:.3f},{(WIND if name == 'wind' else len(x) / RATE):.3f}]"); gap = np.zeros(int(.3 * RATE)); all_ += [x, gap]; at += len(x) + len(gap)
data = np.concatenate(all_).astype(np.float32); print('loudest', np.abs(data).max())
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', OUT], input=data.tobytes(), check=True)
if len(sys.argv) > 2: data.tofile(sys.argv[2])
