"""Night offices, apartment windows and original illuminated shopfronts."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
from glob import glob
import random as r
r.seed(52)
a=Image.new("RGB",(2048,2048),"#101529")
d=ImageDraw.Draw(a)
for k in range(12):
 X=k%4*512;Y=k//4*512
 base=['#151d2b','#242331','#131729','#131d32'][k%4]
 d.rectangle((X,Y,X+511,Y+511),fill=base)
 for j in range(8):
  tint=r.choice([(235,167,95),(188,213,244),(92,162,216),(251,219,162)])
  for i in range(8):
   x=X+i*64+3;y=Y+j*64+5
   lit=r.random()<[.24,.37,.13,.5][k%4]
   c=r.choice([tint,(255,175,87),(128,176,221)]) if lit else (29,40,63)
   power=r.uniform(.48,1.1)
   def rgb(t):return tuple(min(255,int(v*t*power)) for v in c)
   h=[44,34,40,51][k%4];w=[58,47,53,59][k%4]
   for t in range(h):d.line((x,y+t,x+w,y+t),fill=rgb(1-.65*t/h))
   if lit:
    d.rectangle((x+10,y+4,x+42,y+6),fill=rgb(1.6))
    if r.random()<.4:
     for t in range(0,r.randrange(9,34),3):d.line((x,y+t,x+w,y+t),fill=rgb(.4))
    for m in range(4):
     u=r.randint(1,w-11)
     d.rectangle((x+u,y+h-r.randint(4,17),x+u+9,y+h),fill=rgb(.16))
   d.line((x+w//2,y,x+w//2,y+h),fill=base,width=2)
   d.line((x,y+h+2,x+w,y+h+2),fill='#30374a')
def text(x,y,s,n,c):
 f=ImageFont.truetype(glob('/System/Library/Fonts/*角*W6.ttc')[0],n)
 d.text((x,y),s,font=f,anchor='mm',fill=c)
for i,s in enumerate(['月見百貨店','星野電機','カラオケ','中央ホテル','朝凪銀行','夜間診療','新都印刷','喫茶銀河']):
 x=i*128
 c=['#ff6677','#5addff','#ff89d0','#ffa75b'][i%4]
 d.rounded_rectangle((x+5,1542,x+122,2041),10,outline=c,width=5)
 for j,t in enumerate(s):text(x+64,1555+(j+.5)*470/len(s),t,86,c)
d.rectangle((1024,1536,2047,1791),fill='#194659')
text(1536,1620,'月 見 放 送',116,'#f5edd6')
text(1536,1740,'T S U K I M I   /   F M   8 2 . 5',50,'#80e6fd')
d.rectangle((1024,1792,2047,2047),fill='#eee6ca')
d.rectangle((1024,1792,2047,1880),fill='#ffb541')
text(1536,1838,'▲  注意　回転機器',70,'#241e23')
text(1536,1941,'運転中は手を触れないこと',55,'#241e23')
text(1536,2010,'MIZUKI    /    TYPE   AC - 4500',36,'#365064')
a.save(Path(__file__).parent/'maps/skyline.jpg',quality=94,subsampling=0)
