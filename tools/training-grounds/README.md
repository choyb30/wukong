# Training grounds film (small Wukong on the posts)
Source: Google Flow film (staff moves, 24 frames a second, frames 1 to 174), captured as screenshots. Order of the scripts, all in one work folder:
1. cut2.py: single frames from the screenshots (`all`). 2. clean.py: same sharpness, calm still parts (`clean`).
3. seq.py: playing order, forward and back, slowing down at each turn (`seq.json`). 4. turns.py: the in-between pictures at the turns (between.py, RIFE from the vsrife 2.0.0 package).
5. key2.py: takes the blue away (key.py). 6. pack.py: the film for the game, colours above, outline below.
Paths in the scripts point to the work folder of that day. The cut-out frames are in the project files, wukong/training-grounds/layers.
Another form of Wukong needs its own Flow film from the same picture, then these steps.

## Layers
`python3 -I layers.py posts-background.png OUT` cuts the painting (project files, wukong/training-grounds) into far, pavilion, posts and rocks. Saved as WebP, quality 82: art/training/posts-far, -pavilion, -near (posts), -rocks.
