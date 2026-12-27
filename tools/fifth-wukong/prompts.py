# writes prompts.md (all eight prompts) and the zip for Hayden: python3 prompts.py FOLDER (after sheets.py)
import sys,zipfile,glob,os
O=sys.argv[1]+'/'
N='1-walk-side-front-back 2-walk-diagonal-and-stand 3-run-side-front-back 4-run-diagonal-and-punches 5-hurt-and-defeat 6-staff-1 7-staff-2 8-walk-fists-up'.split()
TW='There are 12 poses, 4 in each row, 3 rows.'
STAFF='Where picture {k} shows a staff, keep it: same length, same angle, black iron with gold ends, in front of or behind him as in picture {k}. Where picture {k} shows empty fists, keep them empty and closed. Do NOT add a staff there, the game draws it.'
P=[(TW,'Row 1: walking to the right, seen from the side, 4 steps.\nRow 2: walking towards us, seen from the front, 4 steps.\nRow 3: walking away from us, seen from behind, 4 steps.\nNo staff in any pose.'),
(TW,'Row 1: walking towards us at a slant to the right, 4 steps.\nRow 2: walking away from us at a slant to the right, 4 steps, seen from behind.\nRow 3: first he stands still, then three times his fighting guard with both fists up.\nNo staff in any pose.'),
(TW,'Row 1: running to the right, seen from the side, 4 steps.\nRow 2: running towards us, seen from the front, 4 steps.\nRow 3: running away from us, seen from behind, 4 steps.\nNo staff in any pose.'),
(TW,'Row 1: running towards us at a slant to the right, 4 steps. Mouth closed in all four.\nRow 2: running away from us at a slant to the right, 4 steps, seen from behind.\nRow 3: a straight punch, a second straight punch, a low wide swing, then a jump with both fists over his head, shouting.\nNo staff in any pose.'),
(TW,'Row 1: both fists slammed on the ground, fighting guard, hit and leaning back with open mouth, hit harder and falling back on one foot.\nRow 2: bent over holding his stomach, fighting guard, thrown backwards, down on his knees.\nRow 3: on hands and knees, lying on the ground with eyes closed, standing with one hand at his ear, standing with one hand at his ear and the other fist up.\nWhen he lies down, feathers and cape lie flat on the ground. No staff in any pose.'),
(TW,'Row 1: arms pulled in, holding a short staff upright, one fist forward, lunging with a long staff.\nRow 2: long staff slanting across his body, the same with the staff steeper, jumping with the staff held over his head, crouching with the staff level.\nRow 3: crouching with the staff level at his hip, both EMPTY fists back over his shoulder, both EMPTY fists forward at chest height, both EMPTY fists stretched far forward.\n'+STAFF),
('There are 8 poses, 4 in row 1 and 4 in row 2. The lower third stays empty.','Row 1: both EMPTY fists low in front of him, seen from behind with both EMPTY fists behind his head, both EMPTY fists high above his head, both EMPTY fists up and forward.\nRow 2: bent low with both EMPTY fists near the ground, standing with the staff upright beside him, staff held high over his head at a slant, crouching with the staff upright beside him.\n'+STAFF),
('There are only 4 poses, in one row across the middle. The rest stays empty.','Walking to the right, seen from the side, 4 steps, with both fists up in a fighting guard the whole time. No staff.')]
def prompt(i):
    k=2 if i==0 else 3;count,poses=P[i]
    head=('I attached two pictures. Picture 1 is my character, the Monkey King. Picture 2 is a sheet of poses for my 2D game, showing a younger version of him.\n\nRedraw picture 2 with the character from picture 1.' if i==0 else
    'I attached three pictures. Picture 1 is my character, the Monkey King. Picture 2 is a finished sheet of him for my 2D game: draw him exactly like that, same head size, same feathers, same cape, same colours, same lines, same amount of detail. Picture 3 is another sheet of poses, showing a younger version of him.\n\nRedraw picture 3 with the character from pictures 1 and 2. Take the poses only from picture 3.')
    return f'''{head} Change only who he is. Every pose stays exactly where it is: same place on the sheet, same size, same direction, same arms, legs, fists and tail, feet on the same spot. The empty space above him is for his feathers, don't make him bigger to fill it. {count} Don't add, remove, move, mirror or swap any pose.

THE POSES
{poses.replace('{k}',str(k))}

THE CHARACTER, the same in every pose. He is small in the game, so draw him simpler than picture 1: big clear shapes, no tiny ornaments.
- Monkey warrior, calm and stern, mouth closed unless the pose says otherwise. Same body size and proportions as the monkey in picture {k}, not bulkier, the armour fits close.
- CLOSED round helmet of green jade with two square gold spirals on the forehead, one small dark ringed horn on each side, and a small gold crest on top. No hair on top of his head. Golden fur only at his cheeks and chin.
- Two long red feathers grow out of the gold crest. They rise a little, bend over and sweep BACK, away from his face, ending at the height of his shoulders. Plain dark red, no pattern. Always two, always the same length. They never cross his face or his fists and never leave his own quarter of the row.
- Red scarf knotted at his neck. Red cape on his back, SHORT, ending at his knees. Seen from the front only a little of it shows on both sides. It swings a little behind him when he moves. It never covers his legs, feet or fists.
- Green jade armour with gold edges: breastplate with a very simple gold dragon face, upper arm plates, forearm guards, skirt plates, shin guards. One small gold dragon head on each shoulder, only a few big shapes.
- The jade is cut crystal: two or three large flat facets on each plate, deep emerald to light jade.
- Red sash with one round gold buckle. Dark brown sleeves and trousers. Gold shoes. Long golden-brown tail that comes out under the cape.
- From behind: the cape covers his back, the helmet is plain jade with no spirals, both feathers hang down on the cape.
- A short stalk of wheat with a full ear in his mouth wherever picture {k} shows one. Leave out the scar of picture 1, it is too small to see in the game.

THE STYLE
Hand-painted 2D game art: thin dark brown outlines (#2b1d14), flat colours in two or three tones, colours as in picture 1. No black lines, no glow, no sparkles, no white shine, no texture, no noise, no shadow on the ground. Background is one flat blue (#4f74c8), the same as picture {k}. No text, no numbers, no grid lines. Nothing touches another pose or gets cut off at the edges. Landscape picture, 4:3, the largest size you can make.'''
FIX=[('Poses moved or changed',"The poses don't match the last picture I attached. Lay your drawing over it: every head, fist and foot must be on the same spot. Fix that and keep the character as he is."),
('He got bigger or the feathers are cut off','Keep the character as he is, but make every pose exactly as big as in the last picture I attached, with the same empty space above his head. Both feathers must be complete and bend back behind him.'),
('The cape hides his legs or arms','Keep everything as it is, only make the cape shorter and narrower: it ends at his knees and stays behind his body, so both legs and both arms are fully visible.'),
('He looks different from picture 1','Keep all poses exactly as they are. Correct only the character so he matches picture 1: closed jade helmet, two long red feathers, gold dragon shoulders, red scarf and short cape, gold buckle, gold shoes.'),
('Too shiny or too detailed','Keep everything as it is, only repaint the surface: flat colours, two or three tones, thin dark brown outline, no white shine, no texture, two or three large facets on each jade plate.'),
('The background is not flat','Keep everything as it is, only make the background one flat blue, #4f74c8, with no shading and no shadows.')]
t='''# Prompts for the Monkey King

How to do it
1. Do sheet 1 first and send it to Claude for a check. Every other sheet copies it, so a mistake there ends up in all eight.
2. Save the good sheet 1 as "sheet-1-done". Sheets 2 to 8 need it as the second picture.
3. Start a NEW chat for every sheet. In a long chat he slowly changes.
4. Attach the pictures named above the prompt, in that order, then paste the prompt.
5. Compare the result with the pose sheet: same number of poses, same places, same direction, two feathers on every head.
6. Send Claude the downloaded pictures, not screenshots. Keep the sheet number in the name.
'''
for i,n in enumerate(N):t+=f"\n---\n\n## Sheet {i+1}\nAttach: 0-monkey-king.jpg, then {'' if i==0 else 'your sheet-1-done, then '}{n}.jpg\n\n```\n{prompt(i)}\n```\n"
t+='\n---\n\n## If something is wrong\nPaste one of these in the same chat, one at a time.\n'+''.join(f'\n{a}:\n```\n{b}\n```\n' for a,b in FIX)
open(O+'prompts.md','w').write(t)
with zipfile.ZipFile(O+'monkey-king-chatgpt.zip','w') as z:
    for f in sorted(glob.glob(O+'*.jpg'))+[O+'prompts.md']:z.write(f,'monkey-king-chatgpt/'+os.path.basename(f))
