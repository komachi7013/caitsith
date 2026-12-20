from PIL import Image, ImageDraw, ImageFont
import numpy as np,glob
from scipy.ndimage import gaussian_filter
from pathlib import Path
out=Path(__file__).parent/'maps'
rng=np.random.default_rng(19)
n=1024
y,x=np.mgrid[:n,:n]
def noise(h=0,w=0):
 a=rng.normal(size=(n,n))
 if h:a=gaussian_filter(a,(h,w or h),mode='wrap')
 return a/a.std()
def save(name,a):
 Image.fromarray(np.clip(a,0,255).astype('uint8')).save(out/(name+'.jpg'),quality=93)
def surface(name,base,a,b):
 save(name,np.array(base)+a[:,:,None])
 dx,dy=[np.roll(b,1,k)-np.roll(b,-1,k) for k in (1,0)]
 norm=np.stack([dx,-dy,1+0*x],-1)
 save(name+'_n',128+127*norm/np.linalg.norm(norm,axis=-1,keepdims=True))
grain=noise(1,45)*6+noise(13,110)*10+noise()*4+np.sin(.47*y+noise(25,100)*2)*5
surface('oak',[154,93,58],grain,grain*.007)
surface('plaster',[215,205,183],noise(28)*3+noise()*4,noise(.65)*.065)
weave=np.cos(x*1.57)*np.sin(y*.785)+np.sin(x*.785)*np.cos(y*1.57)
surface('loom',[39,97,91],weave*10+noise()*13+noise(9)*4,weave*.16+noise()*.1)
surface('linen',[208,154,85],weave*15+noise()*10,weave*.14+noise()*.085)
d=np.minimum.reduce([x,n-1-x,y,n-1-y])
a=np.abs((x-512)/168)+np.abs((y-512)/135)
rug=np.tile([140.,56.,36.],(n,n,1))
rug[(d<64)|((a%1<.16)&(d>80))]=[35,58,63]
rug[((d//6)%3==0)&(d<80)|(a%1<.043)|(a<.85)]=[221,176,116]
rug[(d<8)|(a<.52)]=[124,48,32]
save('rug',rug+(noise()*15+weave*12+noise(22)*4)[:,:,None])
im=Image.new('RGB',(2048,2048),'#f1e6c9')
p=ImageDraw.Draw(im)
font=glob.glob('/System/Library/Fonts/*角*W6.ttc')[0]
def txt(x,y,t,s,c='#172634'):p.text((x,y),t,fill=c,font=ImageFont.truetype(font,s))
p.rectangle((48,52,974,1120),'#254957')
p.ellipse((373,170,845,642),'#f37546')
for i,c in enumerate(['#92ada4','#406366','#123039']):
 pts=[(j,680+i*139+int(104*np.sin(.006*j+i)+33*np.cos(.012*j+i))) for j in range(48,975)]
 p.polygon(pts+[(974,1120),(48,1120)],c)
txt(75,92,'月\n見\n山',89,'#ffeac9')
txt(44,1150,'TSUKIMI   /   霧と山の写真展',57)
txt(48,1284,'TOKYO     10. 11    —    11. 28       2026',39)
p.rectangle((1070,50,1997,1117),'#e6693e')
for i in range(21):
 r=450-i*21
 p.ellipse((1534-r,567-r,1534+r,567+r),fill='#142839' if i<17 else '#f6d6a5',outline='#af684f',width=3)
txt(1088,1148,'MIDNIGHT   JAZZ',85)
txt(1096,1291,'夜更けのレコード室     VOL. 06',47)
txt(60,1450,'12',142,'#ba4022')
txt(380,1480,'DECEMBER    2026',50)
for i in range(31):
 j=i+2
 txt(72+j%7*130,1640+j//7*78,str(i+1),42,'#bd4329' if j%7==0 else '#1b3432')
p.ellipse((100,1854,207,1953),outline='#c63623',width=6)
txt(1110,1490,'喫茶　波音',114)
txt(1116,1720,'珈琲 と 音楽',68,'#9e4029')
for i in range(4):p.line((1116,1890+30*i,1910,1890+30*i),fill='#886043',width=4)
im.save(out/'paper.png')
