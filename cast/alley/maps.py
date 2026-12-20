from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parent
out=root.parent/'maps'
for asset,name in [('male_worksuit01','Workwear'),('male_casualsuit05','Parka'),('shoes03','Clogs'),('shoes06','Runners')]:
 size=1536 if asset.startswith('male') else 768
 def read(kind):
  path=root/asset/(asset+'_'+kind+'.png')
  return np.array(Image.open(path).convert('RGB').resize((size,size)),dtype='f')
 def save(key,a):Image.fromarray(np.clip(a,0,255).astype('uint8')).save(out/(key+'.jpg'),quality=94)
 d=read('diffuse')
 if size==1536:
  normal=read('normal')
  save(name+'_n',normal)
  if name=='Workwear':
   # Indigo work trousers and warm unbleached cotton.
   linen=d.min(2)>188
   d[linen]*=[.91,.85,.71]
   d[~linen]*=[.46,.46,.41]
  else:
   green=(d[:,:,1]>=d[:,:,0])&(d[:,:,1]>=d[:,:,2])
   d[green]*=[1.23,1.37,1.12]
   d[~green]*=[.68,.78,.84]
  d*=.42+.58*read('ao')/255
  d+=np.random.default_rng(59).normal(0,2,(size,size,1))
 save(name,d)
