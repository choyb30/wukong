import sys,types,importlib,torch,numpy as np
from PIL import Image
sys.path.insert(0,'/tmp/w');P='/tmp/rife/vs/vsrife'
p=types.ModuleType('vsr');p.__path__=[P];sys.modules['vsr']=p
IF=importlib.import_module('vsr.IFNet_HDv3')
net=IF.IFNet(torch.device('cpu'));sd=torch.load(P+'/flownet.pkl',map_location='cpu',weights_only=True)
print(net.load_state_dict({k.replace('module.',''):v for k,v in sd.items()},strict=False));net.eval();torch.set_num_threads(4)
def between(a,b,t,ens=True):
  T=lambda x:torch.nn.functional.pad(torch.from_numpy(x.transpose(2,0,1)[None]/255.).float(),(0,8,0,17),mode='replicate')
  with torch.no_grad():m=net(torch.cat((T(a),T(b)),1),t,[8,4,2,1],ensemble=ens)[2][3]
  return (m[0,:,:655,:760].numpy().transpose(1,2,0)*255).clip(0,255)
