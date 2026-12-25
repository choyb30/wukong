"""Cuts the small round faces of the Logbook (logbook.js) out of the portraits the story scenes already use.
Usage: python3 tools/pack-log-faces.py      writes art/log-faces.webp
Keep the order the same as FACES in logbook.js.
"""
import os
from PIL import Image

SIZE = 160               # one face; logbook.js shows them about a third of that
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
# name: file, left, top, size of the square around the head
FACES = {
    'hero': ('story-faces', 632, 930, 340), 'elder': ('story-faces', 845, 474, 320), 'kid': ('story-faces', 1160, 2284, 300),
    'fisher': ('story-faces', 65, 1822, 320), 'scout': ('story-faces', 760, 2750, 310), 'pale': ('story-faces', 1305, 3814, 330),
    'subhuti': ('story-faces', 455, 3262, 340), 'havoc': ('story-faces', 252, 0, 290), 'pupil': ('lingtai-faces', 290, 0, 190),
    'king': ('palace-faces', 20, 5, 205), 'crab': ('palace-faces', 905, 60, 200), 'wolf': ('wolf-face', 80, 0, 300)}

sheet, out = {}, Image.new('RGBA', (SIZE * len(FACES), SIZE))
for i, (file, x, y, s) in enumerate(FACES.values()):
    if file not in sheet:
        sheet[file] = Image.open(os.path.join(ART, file + '.webp')).convert('RGBA')
    out.paste(sheet[file].crop((x, y, x + s, y + s)).resize((SIZE, SIZE), Image.LANCZOS), (i * SIZE, 0))
out.save(os.path.join(ART, 'log-faces.webp'), quality=88, method=6)
