# Cuts single footsteps out of the ElevenLabs recordings and packs them into one small file for footsteps.js:
#   python3 -I tools/cut-footsteps.py FOLDER_WITH_MP3S
# Each recording (grass-walk.mp3, grass-run.mp3 ...) gives TAKES steps, evened out in loudness. They are laid out
# in slots of SLOT seconds, in the order of SETS, so step n of set s starts at (s*TAKES+n)*SLOT.
# A missing recording borrows its steps from the other pace on the same ground (made duller for a walk; grass-walk is done that way, the recorded ones were only hiss).
import os, subprocess, sys
import numpy as np
RATE, SLOT, TAKES, LEAD = 44100, .4, 5, .05
LENGTH = {'walk': .30, 'run': .24}
GROUNDS = ['grass', 'snow', 'dirt', 'wood', 'stone']
# Bare feet a few metres away: no sharp click, little treble, no boom. (lowest Hz, highest Hz, slope; softest start in seconds)
TONE = {'grass': (250, 5000), 'snow': (180, 4500), 'dirt': (150, 2600), 'wood': (170, 2000), 'stone': (200, 2200)}
SOFT_START = .010
TOE = (.105, .38)   # walking: the front of the foot comes down this much later and this much softer; running is one contact
LEVEL = .06         # every step ends up this loud to the ear; footsteps.js sets how loud each ground really is
SETS = [f'{g}-{p}' for g in GROUNDS for p in ('walk', 'run')]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'sfx', 'steps.m4a')

def load(path, extra=''):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-af', 'highpass=f=70' + extra, '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)

def envelope(x, ms):
    n = int(RATE * ms / 1000)
    return np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same'))

def steps(x, pace):
    """The clearest TAKES steps: loud start, quiet just before."""
    e, floor, gap = envelope(x, 12), None, int(RATE * (.3 if pace == 'walk' else .17))
    left, found = e.copy(), []
    for _ in range(24):
        p = int(left.argmax())
        if left[p] < e.max() * .06: break
        left[max(0, p - gap):p + gap] = 0
        start = p
        while start > 0 and p - start < RATE * .09 and e[start] > e[p] * .12: start -= 1
        n = int(RATE * LENGTH[pace])
        if start < RATE * .12 or start + n > len(x): continue
        cut = x[start:start + n].copy()
        before = e[max(0, start - int(RATE * .05)):start].mean() + 1e-9
        found.append((e[p] / before, start / RATE, cut))
    found.sort(key=lambda f: -f[0])
    best = sorted(found[:TAKES], key=lambda f: f[1])
    print('   ', len(found), 'steps, kept at', [round(f[1], 2) for f in best], 'clearness', [round(float(f[0]), 1) for f in best])
    return [f[2] for f in best]

def shape(cut, gain):
    f = np.fft.rfftfreq(len(cut), 1 / RATE)
    return np.fft.irfft(np.fft.rfft(cut) * gain(np.maximum(f, 1)), len(cut))

def ear(f):   # how strongly the ear hears each pitch (A-weighting)
    a = 12194 ** 2 * f ** 4 / ((f * f + 20.6 ** 2) * np.sqrt((f * f + 107.7 ** 2) * (f * f + 737.9 ** 2)) * (f * f + 12194 ** 2))
    return a * 1.259

def loudness(cut):
    e = shape(cut, ear) ** 2; n = int(RATE * .06)
    return np.sqrt(np.convolve(e, np.ones(n) / n, 'same').max()) + 1e-9

def soften(cut, ground):
    low, high = TONE[ground]
    cut = shape(cut, lambda f: 1 / np.sqrt(1 + (low / f) ** 4) / np.sqrt(1 + (f / high) ** 4))
    n = len(cut); fade = int(n * .6); up = int(RATE * SOFT_START)
    cut[:up] *= np.sin(np.linspace(0, np.pi / 2, up)) ** 2; cut[-fade:] *= np.cos(np.linspace(0, np.pi / 2, fade)) ** 2
    return cut * LEVEL / loudness(cut)

def finish(cuts, n, ground, pace):
    main = soften(cuts[n % len(cuts)].copy(), ground)
    if pace == 'walk':
        late = int(TOE[0] * RATE); toe = soften(cuts[(n + 2) % len(cuts)][:int(.17 * RATE)].copy(), ground) * TOE[1]
        out = np.zeros(max(len(main), late + len(toe))); out[:len(main)] = main; out[late:late + len(toe)] += toe; main = out
    top = np.abs(main).max()
    return main * .85 / top if top > .85 else main

folder = sys.argv[1]
sheet = np.zeros(int(RATE * SLOT) * TAKES * len(SETS))
for s, name in enumerate(SETS):
    ground, pace = name.split('-')
    path, extra = os.path.join(folder, name + '.mp3'), ''
    if not os.path.exists(path):
        path = os.path.join(folder, ground + ('-run' if pace == 'walk' else '-walk') + '.mp3')
        extra = ',lowpass=f=4500' if pace == 'walk' else ''
        print(name, 'is missing, borrowed from', os.path.basename(path))
    else: print(name)
    cuts = steps(load(path, extra), pace)
    if not cuts: sys.exit(name + ': no steps found')
    for n in range(TAKES):
        cut = finish(cuts, n, ground, pace); at = int((s * TAKES + n) * SLOT * RATE + LEAD * RATE)
        sheet[at:at + len(cut)] = cut
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '80k', '-movflags', '+faststart', OUT], input=sheet.astype(np.float32).tobytes(), check=True)
print(os.path.getsize(OUT) // 1024, 'KB,', len(sheet) / RATE, 'seconds')
