# Makes the nature sounds of the Home Screen, art/sfx/home-*.m4a for home-weather.js:
#   python3 -I tools/make-home-weather.py FOLDER_WITH_SOURCES
# Sources: the project files, wukong/home-weather/sources (README.txt there: who recorded what, licences). Real recordings, no AI.
# Every loop runs into its own beginning. LEAD seconds of overlap lie on both sides, so the m4a's own padding is never heard.
import os, subprocess, sys
import numpy as np
RATE, LEAD, BLEND = 44100, .25, 3.
SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'sfx')
LOUD = -24.          # every file ends up this loud (LUFS); home-weather.js sets how loud each one is heard
rng = np.random.default_rng(8)

def read(name, start=0, length=None):
    cut = ['-ss', str(start)] + (['-t', str(length)] if length else [])
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(SRC, name), *cut, '-ac', '2', '-ar', str(RATE), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float).reshape(-1, 2).T
def shape(x, gain):
    f = np.maximum(np.fft.rfftfreq(x.shape[1], 1 / RATE), 1); return np.fft.irfft(np.fft.rfft(x) * gain(f), x.shape[1])
low = lambda f, hz, n=2: 1 / np.sqrt(1 + (f / hz) ** (2 * n))      # keeps what lies below hz
high = lambda f, hz, n=2: 1 / np.sqrt(1 + (hz / f) ** (2 * n))     # keeps what lies above hz
hole = lambda f, hz, wide, left=.03: 1 - (1 - left) * np.exp(-(np.log(f / hz) / wide) ** 2)
def loop(x, blend=BLEND):   # the end melts into the beginning
    n = int(blend * RATE); x = x[:, :int((x.shape[1] - n) / RATE) * RATE + n]; a = np.linspace(0, np.pi / 2, n); y = x[:, :-n].copy(); y[:, :n] = y[:, :n] * np.sin(a) + x[:, -n:] * np.cos(a); return y
def swell(x, waves, depth):   # slow gusts; whole waves over the loop, so it never jumps
    t = np.arange(x.shape[1]) / x.shape[1] * 2 * np.pi; return x * (1 + depth * sum(np.sin(t * w + rng.random() * 6.3) for w in waves) / len(waves))
def calm(x, over, seconds=.3):   # evens out single loud moments, so nothing startles; the window wraps round the loop
    n = int(seconds * RATE); p = np.concatenate([(x ** 2).mean(0)[-n:], (x ** 2).mean(0), (x ** 2).mean(0)[:n]])
    level = np.sqrt(np.convolve(p, np.hanning(n) / np.hanning(n).sum(), 'same')[n:-n]); top = np.median(level) * over
    return x * np.where(level > top, (top / np.maximum(level, 1e-9)) ** .75, 1)
def tile(x, length, at=0.):   # a short loop repeated, starting somewhere inside
    n = int(length * RATE); return np.tile(x, 1 + n // x.shape[1])[:, :n] if not at else np.roll(np.tile(x, 1 + n // x.shape[1])[:, :n], int(at * RATE), 1)
def loudness(x):
    log = subprocess.run(['ffmpeg', '-nostats', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], input=x.T.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(log.split('I:')[-1].split('LUFS')[0])
def save(name, x, looped=True, rate=64):
    x = x * 10 ** ((LOUD - loudness(x)) / 20); top = np.abs(x).max(); x = np.where(np.abs(x) > .7, np.sign(x) * (.7 + .25 * np.tanh((np.abs(x) - .7) / .25)), x)
    seconds = x.shape[1] / RATE; k = int(LEAD * RATE)
    if looped: x = np.concatenate([x[:, -k:], x, x[:, :k]], 1)
    path = os.path.join(OUT, f'home-{name}.m4a')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-c:a', 'aac', '-b:a', f'{rate}k', '-movflags', '+faststart', path], input=x.T.astype(np.float32).tobytes(), check=True)
    print(f'{name}: {seconds:.3f} s, top {top:.2f}, {os.path.getsize(path) // 1024} KB')

# birds: without the rumble below and one insect that whines at 7000 Hz
save('birds', loop(calm(shape(read('birds.ogg', 8, 51), lambda f: high(f, 1100, 3) * hole(f, 7000, .05) * low(f, 7500)), 3.5)))
save('stream', loop(shape(read('stream.ogg', 20, 27), lambda f: high(f, 260) * low(f, 5200, 1))))
save('crickets', loop(shape(read('crickets.ogg', 4, 33), lambda f: high(f, 1500, 3) * low(f, 7000))))
save('rain', loop(calm(shape(read('rain.ogg', 58, 35), lambda f: high(f, 190) * low(f, 6500, 1)), 1.4)))
# wind: gusts you hear on a phone, over the low push of a real storm wind
hi = loop(read('wind-high.mp3', .3, 14), 2); lo = loop(read('wind-low.ogg'), 2.5); T = 32.
a = swell(shape(tile(hi, T), lambda f: high(f, 160) * low(f, 1500)), (2, 3), .55); b = swell(shape(tile(hi, T, 6.3)[::-1], lambda f: low(f, 800)), (3, 5), .6)
c = swell(shape(tile(lo, T), lambda f: high(f, 90) * low(f, 900, 1)), (1, 4), .4); unit = lambda x: x / x.std()
w = unit(a) + .8 * unit(b) + .7 * unit(c)
w = loop(w, 2)   # and the end of the tiles melts into the beginning
save('wind', w)
# cicadas: made here, there was no free recording. Many small singers far away on both sides. Each one is a train of short clicks that
# ring at its own pitch, and swells and fades in its own slow phrases. Soft highs, so it is a summer haze and not a whistle.
def cicadas(T=32, seed=5):
    r = np.random.default_rng(seed); n = int(T * RATE); t = np.arange(n) / RATE; out = np.zeros((2, n)); whole = lambda f: round(f * T) / T   # whole waves: the loop has no seam
    for i in range(11):
        pitch = r.uniform(3300, 4700); rate = whole(r.uniform(95, 190)); drift = .02 * np.sin(2 * np.pi * whole(r.uniform(.05, .3)) * t + r.random() * 6.3)
        f = np.maximum(np.fft.rfftfreq(n, 1 / RATE), 1); hiss = np.fft.irfft(np.fft.rfft(r.standard_normal(n)) * np.exp(-((f - pitch) / r.uniform(110, 230)) ** 2), n); hiss /= hiss.std()
        beat = np.clip(np.sin(2 * np.pi * rate * t + 60 * drift), 0, 1) ** 1.5
        words = .5 + .5 * np.sin(2 * np.pi * whole(r.uniform(3.5, 7)) * t + r.random() * 6.3)   # tsch-tsch-tsch
        phrase = np.clip(.45 + .8 * np.sin(2 * np.pi * r.integers(2, 6) / T * t + r.random() * 6.3), 0, 1) ** 1.4
        near = r.uniform(.25, 1); side = r.uniform(.1, .9); v = hiss * (.15 + .85 * beat) * (words if i % 3 else 1) * phrase * near
        out += np.array([np.sqrt(1 - side) * v, np.sqrt(side) * v])
    # air between: the sound comes back from the trees, a little later and duller
    for d, g in ((.031, .3), (.057, .24), (.093, .18), (.149, .12), (.23, .08)): out += g * np.roll(out[::-1], int(d * RATE), 1)
    return shape(out, lambda f: high(f, 1800, 2) * low(f, 4300, 2))
save('cicadas', cicadas())
# thunder: far away and round, it swells instead of cracking
parts = []
for start, dull, slow in ((10.1, 800, 1), (18.7, 600, 1.22)):   # the recording repeats itself, so the second one is played slower and deeper
    x = shape(read('storm.ogg', start, 6.9), lambda f: high(f, 45) * low(f, dull, 1) * low(f, 2200)); x /= x.std()
    # A phone speaker plays nothing below about 250 Hz. Gentle overdrive adds higher tones to the rumble, so it is heard there too.
    x = shape(.35 * x + np.tanh(1.6 * x + .5), lambda f: high(f, 170, 1) * low(f, 850, 2)); x = np.array([np.interp(np.arange(0, x.shape[1] - 1, 1 / slow), np.arange(x.shape[1]), y) for y in x]); n = x.shape[1]; t = np.arange(n) / RATE
    x = x * np.minimum(t / .9, 1) ** 1.5 * np.clip((n / RATE - t) / 4.5, 0, 1) ** 1.3; tail = np.zeros((2, int(2.6 * RATE)))
    m = int(3 * RATE); s = np.arange(m) / RATE; echo = shape(rng.normal(0, 1, (2, m)) * np.exp(-s * 2.2) * np.minimum(s / .05, 1), lambda f: low(f, 500)); echo /= np.sqrt((echo ** 2).sum(1, keepdims=True))
    y = np.concatenate([x, tail], 1); size = y.shape[1] + m; wet = np.fft.irfft(np.fft.rfft(y, size) * np.fft.rfft(echo, size), size)[:, :y.shape[1]]
    y = y * .6 + wet * .6; k = int(1.2 * RATE); y[:, -k:] *= np.linspace(1, 0, k); parts.append(y / y.std())
save('thunder', np.concatenate(parts, 1), False)
print('thunder takes start at', [0, round(parts[0].shape[1] / RATE, 3)], 'and last', [round(p.shape[1] / RATE, 3) for p in parts])
