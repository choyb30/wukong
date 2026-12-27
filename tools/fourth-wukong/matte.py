# ChatGPT's painted sheets (project files, draw-wukong/sheets-fourth, magenta behind) -> m1 to m7 and w8.png with real transparency.
# Run in a scratch folder: python3 matte.py. Also makes his trousers beige: they were painted as golden as his fur.
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
D='/mnt/project-files/wukong/forms/draw-wukong/sheets-fourth/chatgpt-'
def matte(i,name):
    x=np.asarray(Image.open(D+f'{i}.png').convert('RGB').resize((2025,1511),Image.LANCZOS)).astype(np.float32)
    m=(x[...,2]>x[...,1]+45)&(x[...,0]>x[...,1]+80);m=nd.binary_erosion(m,iterations=3)
    s=lambda a:nd.zoom(nd.gaussian_filter(a[::8,::8].astype(np.float32),18),(a.shape[0]/len(a[::8]),a.shape[1]/len(a[0,::8])),order=1)
    w=s(m)+1e-4;bg=np.dstack([s(x[...,c]*m)/w for c in range(3)])[:x.shape[0],:x.shape[1]]
    d=np.sqrt(((x-bg)**2).sum(2))
    share=lambda a:np.minimum(a[...,0]-a[...,1],(a[...,2]-a[...,1])*1.6)
    hue=share(x)/np.maximum(share(bg),1)      # share of magenta left
    al=np.clip((d-20)/48,0,1);al=np.minimum(al,np.where(hue>.45,np.clip((1.02-hue)/.5,0,1),1))
    al=np.where(nd.binary_dilation(al<.05,iterations=5),al,1);al[:3]=al[-3:]=0;al[:,:3]=al[:,-3:]=0
    l,n=nd.label(al>.3);sz=nd.sum(al>.3,l,range(1,n+1));al*=nd.binary_dilation(np.isin(l,1+np.nonzero(sz>70)[0]),iterations=2)
    k=np.maximum(al,.25)[...,None];rgb=((x-(1-k)*bg)/k).clip(0,255)
    near=nd.distance_transform_edt(al>.5);ink=np.array([43,29,20])
    lum=(rgb@[.3,.6,.1])[...,None]
    # the outer line and every reddish dark line: ink brown, like the other forms
    w=(np.clip((3-near)/1.6,0,1)*(al>0)*.7)[...,None];rgb=rgb*(1-w)+ink*w
    w=(np.clip((rgb[...,2]-rgb[...,1]*.86)/10,0,1)*np.clip((rgb[...,0]-rgb[...,1]*1.25)/14,0,1)*np.clip((105-lum[...,0])/35,0,1))[...,None]
    rgb=rgb*(1-w)+(lum*np.array([1.3,.93,.68]))*w
    return rgb,al
def golden(rgb,al):
    r,g,b=rgb.transpose(2,0,1);return (al>.9)&(r-b>62)&(r>140)&(g>r*.6)&(g<r*.86)&(r-g>30)
# his trousers in each sheet: numbers of the golden pieces, in the order nd.label finds them
LEGS=dict(m1=[162,149,158,159,163,150,157,161,388,391,387,393,389,390,386,392,563,571,572,566,565,569,574,567],
m2=[154,142,147,148,155,144,150,145,311,312,313,314,532,531,535,530,536,526,537,523],
m3=[155,150,148,144,154,149,153,143,375,379,369,377,376,378,374,380,491,495,492,488,490,494,493,489],
m4=[152,136,147,134,154,137,159,138,290,291,278,273,288,292,280,274,495,481,497,487,492,493,494,480],
m5=[170,176,162,143,153,142,151,137,405,396,410,394,392,385,438,430,623,620,624,599,594,601,595],
m6=[203,191,192,185,194,187,221,219,521,501,567,525,519,479,578,561,808,800,772,762,764,759,770,756],
m7=[133,109,139,117,128,108,127,110,381,356,370,361,376,364,377,363],w8=[222,216,212,217,223,213,211,220])
JADE=np.array([62,82,67.]);FUR=np.array([196,146,88.])     # the armour and the fur, the same in every sheet
def colours(rgb,al,name):
    r,g,b=rgb.transpose(2,0,1);lum=rgb@[.3,.6,.1]
    gold=golden(rgb,al);l,n=nd.label(gold);leg=np.isin(l,LEGS[name])
    low=nd.binary_closing(leg,iterations=5);tail=nd.binary_dilation(gold&~leg&(nd.uniform_filter(gold.astype(np.float32),5)>.5),iterations=2)
    low=nd.binary_dilation(low,iterations=2)&~tail
    warm=np.clip((r-b-34)/24,0,1)*np.clip((lum-58)/34,0,1)*np.clip((g-r*.5)/12,0,1)
    w=nd.gaussian_filter(low.astype(np.float32),.8)*warm
    fur=np.clip((r-b-62)/22,0,1)*np.clip((g-r*.585)/14,0,1)*np.clip((r*.9-g)/8,0,1)*np.clip((lum-60)/34,0,1)*(1-w)   # skin is pinker, wheat and headband are yellower
    o=rgb*(1+(FUR/np.median(rgb[gold&~leg&(g>r*.64)],0)-1)*fur[...,None])
    k=lum/np.median(lum[leg]);o=o*(1-w[...,None])+(k[...,None]*np.array([198,168,116.]))*w[...,None]
    arm=(al>.95)&(lum>48)&(lum<105)&(g>r*.96)&(np.abs(r-b)<34);print(name,'armour',np.median(rgb[arm],0).round(),'fur',np.median(rgb[gold&~leg],0).round())
    q=np.clip((g-r*(.84 if name in('m2','m3') else .88))/6,0,1)*np.clip((44-np.abs(r-b))/12,0,1)*np.clip((lum-34)/14,0,1)*(1-w)   # sheets 2 and 3 were painted browner
    tint=lum[...,None]/np.median(lum[arm])*JADE;pale=np.clip((lum-105)/60,0,.55)[...,None];tint=tint*(1-pale)+lum[...,None]*np.array([.9,1.05,.92])*pale   # light scales stay a little paler
    o=o*(1-q[...,None])+tint*q[...,None]
    skin=np.clip((r*.77-g)/8,0,1)*np.clip((b-r*.44)/12,0,1)*np.clip((lum-84)/24,0,1)*np.clip((r-g-24)/12,0,1);o=o*(1+(np.array([1.0,1.05,.88])-1)*skin[...,None])   # less pink, like the third form
    return o.clip(0,255)
if __name__=='__main__':
    for i,name in enumerate(LEGS,1):
        rgb,al=matte(i,name)
        if i==8:rgb=np.roll(rgb,-506,0);al=np.roll(al,-506,0)     # the only row back to the top
        a=np.dstack([colours(rgb.astype(np.uint8).astype(np.float32),(al*255).astype(np.uint8)/255,name),al*255]).astype(np.uint8);im=Image.fromarray(a);im.save(name+'.png')
        v=Image.new('RGB',im.size,'#8a9a5b');v.paste(im,(0,0),im);v.save('v-'+name+'.png')
