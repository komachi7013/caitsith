"""Night offices, apartment windows and original illuminated shopfronts."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
from glob import glob
import random as r
r.seed(52)
a=Image.new("RGB",(2048,2048),"#101529")
d=ImageDraw.Draw(a)
# Four facade families. Window bays share a floor colour, with dark suites
# between occupied ones, corridor spill, curtains and desk silhouettes.
for k in range(12):
 X=k%4*512;Y=k//4*512
 style=k%4
 base=['#101623','#24212c','#101625','#191d2d'][style]
 d.rectangle((X,Y,X+511,Y+511),fill=base)
 for j in range(8):
  tint=r.choice([(252,181,119),(185,222,255),(139,183,247),(252,218,172)])
  occupied=r.random()<[.53,.62,.43,.72][style]
  for i in range(8):
   x=X+i*64+3;y=Y+j*64+5
   lit=r.random()<(.64 if occupied else .076)
   c=r.choice([tint,tint,(245,166,97),(151,182,206)]) if lit else (37,53,82)
   power=r.uniform(.49,1.06) if lit else r.uniform(.51,.94)
   def rgb(t):return tuple(min(255,int(v*t*power)) for v in c)
   h=[45,35,42,51][style];w=[58,47,53,59][style]
   for t in range(h):
    d.line((x,y+t,x+w,y+t),fill=rgb((1.13-.69*t/h) if lit else (.57+.31*t/h)))
   d.rectangle((x+1,y+1,x+w-1,y+4),rgb(.66))
   if lit:
    u=r.randint(4,11)
    d.rectangle((x+u,y+5,x+w-u,y+6),fill=rgb(1.83))
    d.polygon([(x,y),(x+7,y+8),(x+7,y+h),(x,y+h)],rgb(.56))
    if style==1 or r.random()<.22:
     for q in range(4):
      d.rectangle((x+w-12+3*q,y+1,x+w-11+3*q,y+h),rgb(.28+.12*q))
    for u in range(9,w-10,17):
     if r.random()<.38:continue
     t=y+h-r.randint(7,15)
     d.rectangle((x+u,t,x+u+10,t+6),rgb(.16))
     d.line((x+u+5,t+6,x+u+5,y+h),rgb(.14),2)
    d.rectangle((x,y+h-5,x+w,y+h),rgb(.13))
   if r.random()<.51:
    for t in range(2,r.randint(6,h-2),3):d.line((x,y+t,x+w,y+t),rgb(.36))
   for q in ([.33,.67] if style==3 else [.5]):
    d.line((x+w*q,y,x+w*q,y+h),base,width=2)
   d.line((x,y+h+2,x+w,y+h+2),'#425168')
   if style==1:d.line((x-2,y+h+7,x+w+8,y+h+7),'#131b29',3)
def text(x,y,s,n,c,face="*角*W6"):
 f=ImageFont.truetype(glob('/System/Library/Fonts/'+face+'.ttc')[0],n)
 d.text((x,y),s,font=f,anchor='mm',fill=c)
for i,s in enumerate(['月見百貨店','星野電機','うたひろば','中央ホテル','朝凪銀行','夜間診療','新华书店','喫茶銀河']):
 x=i*128
 c=['#ff6677','#5addff','#ff89d0','#ffa75b'][i%4]
 d.rounded_rectangle((x+5,1542,x+122,2041),10,outline=c,width=5)
 for j,t in enumerate(s):text(x+64,1555+(j+.5)*470/len(s),t,86,c,['*明朝*','*角*W9','*丸*','*角*W3','*明朝*','*角*W8','Supplemental/Songti','*丸*'][i])
d.rectangle((1024,1536,2047,1791),fill='#194659')
text(1536,1620,'月 見 放 送',116,'#f5edd6')
text(1536,1740,'T S U K I M I   /   F M   8 2 . 5',50,'#80e6fd')
d.rectangle((1024,1792,2047,2047),fill='#eee6ca')
d.rectangle((1024,1792,2047,1880),fill='#ffb541')
text(1536,1838,'▲  注意　回転機器',70,'#241e23')
text(1536,1941,'運転中は手を触れないこと',55,'#241e23')
text(1536,2010,'MIZUKI    /    TYPE   AC - 4500',36,'#365064')
a.save(Path(__file__).parent/'maps/skyline.jpg',quality=94,subsampling=0)

a=Image.new('RGB',(1024,1024),'#15212a')
d=ImageDraw.Draw(a)
for j,(title,sub,bg,fg) in enumerate([
 ('高架水槽　給水設備','TSUKIMI    /    WATER SUPPLY    •    WT-02','#f2edcb','#12435a'),
 ('↓  非常階段  ↓','EMERGENCY EXIT    /    1F','#0b654a','#edffde'),
 ('受信設備　接続盤','MIZUKI   /   ANTENNA   •   04','#e8ebde','#182730'),
 ('冷水　→　還り','CHILLED WATER    /    RETURN','#083f58','#f6f9cf')]):
 y=j*256
 d.rectangle((0,y,1023,y+255),bg)
 d.rectangle((14,y+14,1009,y+241),outline=fg,width=5)
 text(512,y+95,title,94,fg)
 text(512,y+191,sub,37,fg)
a.save(Path(__file__).parent/'maps/roofworks.png')
