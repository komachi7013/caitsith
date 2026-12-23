"""Original station enamel, departure boards and branching foliage."""
from PIL import Image,ImageDraw,ImageFont
from glob import glob
from pathlib import Path
import math,random
out=Path(__file__).parent/'maps'
random.seed(57)
a=Image.new("RGB",(2048,2048),'#1a292c')
d=ImageDraw.Draw(a)
def text(x,y,s,n,c='#efe8cf',face='*角*W6'):
 f=ImageFont.truetype(glob('/System/Library/Fonts/'+face+'.ttc')[0],n)
 d.text((x,y),s,font=f,fill=c,anchor='mm')
for i,(bg,head,sub) in enumerate([('#165156','月　見　川','T S U K I M I     R I V E R     /     昭和 四十二年 竣工'),('#faf4d8','こもれび駅','K O M O R E B I    S T A T I O N'),('#873a24','朝日ヶ丘　↑','A S A H I G A O K A     /     展 望 の 丘'),('#214335','森の小径　↑','W O O D L A N D    T R A I L'),('#122130','普通　 月見中央','L O C A L     T S U K I M I - C H U O'),('#163538','待 合 室','W A I T I N G    R O O M'),('#182326','05 : 08   普通   月見中央','１番線　　黄 色 い 線 ま で お 下 が り く だ さ い'),('#253644','きっぷうりば','乗 車 券   ／   T I C K E T S')]):
 y=i*256
 d.rounded_rectangle((4,y+4,1019,y+251),12,fill=bg,outline='#bfb6a2',width=5)
 text(512,y+99,head,75 if i==6 else 93,'#ffb756' if i in [4,6] else '#143938' if i==1 else '#fff7dc',face=['*明朝*','*丸*','*角*W8','*明朝*','*角*W7','*明朝*','*角*W6','*丸*'][i])
 text(512,y+204,sub,29,'#175252' if i==1 else '#fff8de')
d.rectangle((1025,0,2047,1023),fill='#ede5ca')
d.rectangle((1030,10,2040,126),fill='#126165')
text(1536,68,'月見線　発車時刻表',64)
for j in range(15):
 y=149+j*57
 d.rectangle((1041,y,2030,y+54),fill='#d1dfd1' if j%2 else '#fff5d8')
 text(1102,y+27,str(5+j),35,'#193637')
 for k,v in enumerate(['08','22','37','51']):
  if j and random.random()<.26:continue
  text(1270+k*195,y+27,v,34,'#9c3822' if k==2 else '#283a44')
d.rectangle((1024,1024,2047,2047),fill='#f7eed2')
for j in range(60):
 def pt(r):return (1536+math.sin(j*math.pi/30)*r,1536-math.cos(j*math.pi/30)*r)
 d.line([pt(482),pt(404 if j%5==0 else 449)],fill='#142839',width=14 if j%5==0 else 7)
 if j%5==0:text(*pt(345),str(j//5 or 12),78,'#142839')
d.line([(1536,1536),(1643,1754)],width=42,fill='#18232d')
d.line([(1536,1536),(1846,1259)],width=19,fill='#18232d')
d.ellipse((1506,1506,1566,1566),fill='#a8542b')
a.save(out/'komorebi.jpg',quality=92,subsampling=0)
# Build a leafy branch with tapered stems, sunlit margins and veins.
a=Image.new('RGBA',(1024,1024),(92,122,50,0))
d=ImageDraw.Draw(a)
def twig(x,y,t,l,k):
 u=x+math.cos(t)*l;v=y+math.sin(t)*l
 d.line((x,y,u,v),fill='#504729',width=2+k)
 if k:
  for j in range(4):
   f=.36+.2*j
   twig(x+(u-x)*f,y+(v-y)*f,t+(-1)**j*random.uniform(.17,1.21),l*random.uniform(.48,.75),k-1)
 else:
  for j in range(5):
   p=t+(-1)**j*random.uniform(.28,1.32)
   b=complex(x+(u-x)*j*.22,y+(v-y)*j*.22)
   h=complex(math.cos(p),math.sin(p))*random.uniform(28,57)
   def xy(s,w=0):
    z=b+h*complex(s,w);return z.real,z.imag
   c=random.uniform(.55,1.1)
   d.polygon([xy(0),xy(.22,.18),xy(.61,.24),xy(1),xy(.49,-.21),xy(.14,-.13)],fill=(int(146*c),int(176*c),int(67*c),255))
   d.line([xy(0),xy(.92)],fill=(int(193*c),int(215*c),int(95*c),255),width=2)
for t in [-2.18,-1.57,-.97]:twig(510,974,t,337,3)
a.resize((512,512),Image.Resampling.LANCZOS).save(out/'canopy.png')
