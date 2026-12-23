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

def finish(cut):
    n = len(cut); fade = int(n * .45); up = int(RATE * .003)
    cut[:up] *= np.linspace(0, 1, up); cut[-fade:] *= np.cos(np.linspace(0, np.pi / 2, fade)) ** 2
    cut *= .16 / (np.sqrt(np.mean(np.sort(cut * cut)[-int(RATE * .06):])) + 1e-9)   # same loudness for every step
    over = np.abs(cut).max()
    return np.tanh(cut / .8) * .8 if over > .8 else cut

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
        cut = finish(cuts[n % len(cuts)].copy()); at = int((s * TAKES + n) * SLOT * RATE + LEAD * RATE)
        sheet[at:at + len(cut)] = cut
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '80k', '-movflags', '+faststart', OUT], input=sheet.astype(np.float32).tobytes(), check=True)
print(os.path.getsize(OUT) // 1024, 'KB,', len(sheet) / RATE, 'seconds')
