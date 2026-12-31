import json,sys;from between import *
torch.set_num_threads(2);W='/tmp/w/';U=json.load(open(W+'seq.json'))['U'];p=int(sys.argv[1])
L=lambda k:np.asarray(Image.open(f'{W}clean/{k:03d}.png').convert('RGB'),float)
for i,u in enumerate(U):
  if i%2!=p:continue
  a=int(u);t=u-a
  o=L(a) if t<.02 else L(a+1) if t>.98 else between(L(a),L(a+1),t,False)
  Image.fromarray(o.round().astype('uint8')).save(f'{W}pos/{i:03d}.png')
