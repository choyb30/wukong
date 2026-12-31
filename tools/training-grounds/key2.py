import json,numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor as P
from key import key
N=len(json.load(open('seq.json'))['U'])
def go(i):Image.fromarray(key(np.asarray(Image.open(f'pos/{i:03d}.png').convert('RGB'),float))).save(f'lay2/{i:03d}.png')
if __name__=='__main__':
  with P() as e:list(e.map(go,range(N)))
  s=Image.new('RGB',(2280,1310),(215,210,195))
  U=json.load(open('seq.json'))['U']
  for j,u in enumerate([1,17,18,38,85,153.3]):
    i=min(range(N),key=lambda q:abs(U[q]-u));im=Image.open(f'lay2/{i:03d}.png');s.paste(im,(j%3*760,j//3*655),im)
  s.save('k2.jpg')
