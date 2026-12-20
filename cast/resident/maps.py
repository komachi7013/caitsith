from pathlib import Path
from PIL import Image
import numpy as np
root=Path(__file__).resolve().parent
out=root.parent/'maps'
def read(key):
 return np.asarray(Image.open(next(root.glob('*/*_'+key+'.png'))).convert('RGB').resize((1536,1536)),dtype='f')
def save(key,a):Image.fromarray(np.clip(a,0,255).astype('uint8')).save(out/(key+'.jpg'),quality=94)
d=read('diffuse')
ao=read('ao')/255
y,x=np.mgrid[:1536,:1536]
noise=np.random.default_rng(91).normal(0,3,x.shape)+4*np.sin(x*2.6+np.sin(y*2))
shade=d[:,:,2]/139
logo=((x/6-202)**2+(y/6-60)**2<22**2)
shade[logo]=1
trim=(d[:,:,0]>d[:,:,2])&~logo
rust=shade[:,:,None]*[167,74,49]
rust[trim]=[225,161,104]
save('Ochre',rust*(.4+.6*ao)+noise[:,:,None])
save('Selvage',d*[.72,.77,.84]*(.4+.6*ao))
n=read('normal')
n[logo]=[128,128,255]
n[:,:,0]+=noise
save('Weave_n',n)
