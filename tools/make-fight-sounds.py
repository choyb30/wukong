# Packs the fight sounds into art/sfx/fight.m4a for fight-sounds.js:
#   python3 -I tools/make-fight-sounds.py FOLDER_WITH_MP3S
# punch, slam, monkey, growl and grunt (.mp3) are ElevenLabs recordings. The swings and the dodge are made here from
# filtered noise (the recorded swing was only a click), and so is the ring of a perfect dodge. Sound n starts at n*SLOT seconds, in the order of the list at the end.
import os, subprocess, sys
import numpy as np
RATE, SLOT, LEAD = 44100, .9, .05
LEVEL = .06   # every sound ends up this loud to the ear, like the footsteps; fight-sounds.js sets how loud each one is
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'sfx', 'fight.m4a')
rng = np.random.default_rng(9)

def load(name):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(sys.argv[1], name + '.mp3'), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)

def shape(x, gain):
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    return np.fft.irfft(np.fft.rfft(x) * gain(np.maximum(f, 1)), len(x))

def ear(f):   # how strongly the ear hears each pitch (A-weighting)
    a = 12194 ** 2 * f ** 4 / ((f * f + 20.6 ** 2) * np.sqrt((f * f + 107.7 ** 2) * (f * f + 737.9 ** 2)) * (f * f + 12194 ** 2))
    return a * 1.259

def even(x):
    n = int(RATE * .06); x = x * LEVEL / (np.sqrt(np.convolve(shape(x, ear) ** 2, np.ones(n) / n, 'same').max()) + 1e-9)
    top = np.abs(x).max()
    return x * .85 / top if top > .85 else x

def edges(x, up=.004, down=.06):
    a, b = int(up * RATE), int(down * RATE); x = x.copy()
    x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2; x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x

def take(x, start, length, low, high, up=.004, down=.06):
    """A piece of a recording without its rumble (phone speakers can't play it) and without its sharp top."""
    x = shape(x, lambda f: 1 / np.sqrt(1 + (low / f) ** 4) / np.sqrt(1 + (f / high) ** 4))
    return even(edges(x[int(start * RATE):int((start + length) * RATE)], up, down))

def whoosh(length, low, high, peak):
    """Air moving past: noise whose pitch rises to `high` and falls again, loudest at `peak` of its length."""
    n = int(length * RATE); t = np.linspace(0, 1, n); up = np.where(t < peak, t / peak, (1 - t) / (1 - peak))
    noise = rng.standard_normal(n + 4096); out = np.zeros(n); total = np.zeros(n)
    centres = np.geomspace(low, high, 9); now = low * (high / low) ** up
    for c in centres:   # a bank of soft bands, faded from one to the next
        band = shape(noise, lambda f: np.exp(-(np.log(f / c) / .42) ** 2))[:n]; w = np.exp(-(np.log(now / c) / .3) ** 2)
        out += band / band.std() * w; total += w
    return even(edges(out / total * np.sin(up * np.pi / 2) ** 2.4))

def ring(length, pitch):
    """A small struck bell: a few pitches that don't line up, the high ones dying first."""
    t = np.arange(int(length * RATE)) / RATE
    return even(edges(sum(v * np.sin(2 * np.pi * pitch * k * t) * np.exp(-t / d) for k, v, d in ((1, 1, .2), (1.003, .6, .22), (2.76, .3, .09), (5.4, .1, .04))), .003, .15))

punch, slam, monkey, growl, grunt = (load(n) for n in ('punch', 'slam', 'monkey', 'growl', 'grunt'))
thud = lambda at: take(punch, at, .2, 140, 2600)
SOUNDS = [
    whoosh(.17, 420, 1500, .45), whoosh(.19, 380, 1300, .5), whoosh(.16, 480, 1750, .4),          # swing
    thud(.47), thud(2.74),                                                                        # hit
    whoosh(.30, 240, 1000, .75),                                                                  # heavy: the wind-up
    take(slam, .225, .78, 95, 2800),                                                              # slam
    whoosh(.34, 260, 800, .35), whoosh(.38, 230, 720, .4), whoosh(.32, 290, 880, .35),            # dodge
    *[take(monkey, a, .3, 300, 5200) for a in (.30, 1.42, 2.35, 3.52)],                            # hurt
    *[take(growl, a, .38, 220, 3800, .05, .12) for a in (1.45, 1.95, 2.45)],                       # warn
    take(grunt, .62, .27, 200, 3600), take(grunt, 2.58, .30, 200, 3600), take(grunt, 3.86, .24, 200, 3600),  # grunt
    take(grunt, 1.5, .74, 180, 3200, .02, .3),                                                    # fall
    ring(.7, 1318.5),                                                                             # perfect
]
sheet = np.zeros(int(RATE * SLOT) * len(SOUNDS))
for i, x in enumerate(SOUNDS):
    at = int((i * SLOT + LEAD) * RATE); sheet[at:at + len(x)] = x
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '80k', '-movflags', '+faststart', OUT], input=sheet.astype(np.float32).tobytes(), check=True)
print(os.path.getsize(OUT) // 1024, 'KB,', len(SOUNDS), 'sounds, tops', [round(float(np.abs(x).max()), 2) for x in SOUNDS])
