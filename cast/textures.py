"""Optional texture rebuild. Pass the MakeHuman system assets CC0 zip as argv[1]."""
from base import *
import sys, zipfile
pack=zipfile.ZipFile(sys.argv[1])
files={'Home':'young_asian_female/young_lightskinned_female_diffuse3','Walk':'young_asian_male/young_lightskinned_male_diffuse3','Cook':'middleage_asian_male/middleage_lightskinned_male_diffuse2'}
from PIL import Image,ImageDraw,ImageFilter
out=source.parent/'maps'
for role in ['Home','Cook','Walk']:
 a,k=head(role)
 mask=Image.new('L',(2048,2048))
 d=ImageDraw.Draw(mask)
 for f in faces:
  if all(a[i,1]>1.43 or abs(a[i,0])>.14 for i,j in f):
   d.polygon([(uv[j][0]*2048,(1-uv[j][1])*2048) for i,j in f],255)
 texture=Image.open(pack.open('skins/'+files[role]+'.png')).convert('RGB')
 Image.composite(texture,Image.new('RGB',texture.size,'#c28a6a'),mask.filter(ImageFilter.MaxFilter(9))).save(out/(role+'.jpg'),quality=95)
rng=np.random.default_rng(46)
y,x=np.mgrid[:512,:512]
for name,base in [('Oat',[222,209,176]),('Indigo',[28,44,67]),('Olive',[88,103,90]),('Clay',[167,74,48]),('Jeans',[48,56,71])]:
 a=rng.normal(0,5,x.shape)+rng.normal(0,2,512)[None,:]+rng.normal(0,2,512)[:,None]+np.sin((x-y)*1.57)*4
 if name=='Clay':a+=np.cos(x*.7854+1.6*np.sin(y*.7854))*12
 Image.fromarray(np.uint8(np.clip(a[:,:,None]+base,0,255))).save(out/(name+'.jpg'),quality=95)
h=rng.normal(0,10,x.shape)+np.cos(x*1.571)*np.sin(y*.7854)*27
Image.fromarray(np.uint8(np.clip(np.stack([128+np.gradient(h,axis=1),128+np.gradient(h,axis=0),246+x*0],axis=-1),0,255))).save(out/'thread_n.jpg',quality=94)
for name,mix in [('bob02',(.22,.139,.113)),('short01',(1.34,1.21,1.12)),('short03',(.56,.59,.62)),('eyebrow001',(1,1,1))]:
 img=Image.open(source/(name+('' if name=='eyebrow001' else '_diffuse')+'.png'))
 if img.width>1024:img=img.resize((1024,1024),Image.Resampling.LANCZOS)
 a=np.array(img,dtype=float)
 a[:,:,:3]*=mix
 a[:,:,3]*=1.45
 Image.fromarray(np.clip(a,0,255).astype('uint8')).save(out/(name+'.png'))
