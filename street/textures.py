"""Deterministic, original material maps and print atlas. Run from the repository root."""
from pathlib import Path
import math,random,glob
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from scipy.ndimage import gaussian_filter as gauss
from scipy.spatial import cKDTree
import numpy as np
directory=Path(__file__).parent/'maps'
directory.mkdir(exist_ok=True)
rng=np.random.default_rng(49)
random.seed(10)
def sat(a):return np.clip(a,0,1)
def jpg(name,a,q=91):
 Image.fromarray(np.clip(a,0,255).astype('uint8')).save(directory/(name+'.jpg'),quality=q,subsampling=0)
N=1024
def field(w,h=None):
 h=h or w
 a=rng.standard_normal((h,w)).astype('float32')
 return np.array(Image.fromarray(a).resize((N,N),Image.Resampling.BICUBIC))
def normals(a,amount=1):
 dy,dx=np.gradient(a)
 f=np.stack((-dx*amount,dy*amount,np.ones_like(a)),axis=-1)
 return (f/np.linalg.norm(f,axis=-1,keepdims=True)+1)*127.5
y,x=np.mgrid[:N,:N]
sand=field(N)
def grains(count):
 pts=rng.random((count,2))*N
 d,i=cKDTree(pts,boxsize=N).query(np.stack((x,y),-1),k=2)
 h=sat((d[:,:,1]-d[:,:,0])*.9)
 return h,rng.standard_normal(count)[i[:,:,0]]
a,b=grains(122000)
fines=gauss(a,.48)
asphalt=fines*(.8+.15*b)+.13*sand+.17*field(235)+.08*field(37)
base=48+15*sand+16*b*fines+9*field(120)+6*field(6)+11*(a-.5)
jpg('tar',np.stack([base*.88,base*.93,base+4],-1),93)
jpg('chips',normals(asphalt,1.23),96)
# Puddle basin, branching expansion cracks and old tar repairs over the whole lane.
h,w=2048,768
def patch(n):
 return np.array(Image.fromarray(rng.standard_normal((n*3,n)).astype('float32')).resize((w,h),Image.Resampling.BICUBIC))
j,i=np.mgrid[:h,:w]
Y=-10+j*20/h;X=(i/w-.5)*6
pool=.37+.135*patch(3)+.091*patch(10)+.039*patch(45)+.024*patch(135)+.012*patch(503)
for cx,cy,rx,ry in [(.05,4.18,1.29,.79),(-1.3,5.65,.67,.91),(1.71,2.02,.63,1.17),(-.52,-3.5,1.24,.63)]:
 pool+=.48*np.exp(-((X-cx)/rx)**2-((Y-cy)/ry)**2)
cracks=Image.new('L',(w,h))
d=ImageDraw.Draw(cracks)
def fissure(x,y,angle,n,thickness):
 for j in range(n):
  angle+=random.uniform(-.44,.44)
  r=random.uniform(3,11)
  x1=x+math.sin(angle)*r;y1=y+math.cos(angle)*r
  d.line((x,y,x1,y1),random.randint(115,254),thickness)
  if thickness>1 and random.random()<.078:fissure(x,y,angle+1,10,1)
  x,y=x1,y1
for j in range(26):fissure(random.uniform(0,w),random.uniform(0,h),random.random()*6,random.randint(15,94),2)
wet=sat((pool-.33)*2.2)
crack=np.array(cracks.filter(ImageFilter.GaussianBlur(.45)))/255
# R chip exposure, G roughness, B crack coverage.
jpg('basins',np.stack([sat(pool),sat(.54-.505*wet+crack*.25),crack],-1)*255,96)
for name in ['cement','tile','enamel','timber']:
 sand=field(N)
 mortar=field(34)*.25+field(153)*.22+sand*.18+field(7)*.22+field(90,4)*.32
 leach=sat(field(48,3)*.48+.36*field(180,8)+field(14,5)*.28+.25*mortar-.17)
 if name=='tile':
  xx=x%128;yy=y%64
  gap=sat((np.minimum.reduce([xx,128-xx,yy,64-yy])+.36*sand-1.4)*.5)
  col=141+field(8,16)*4+np.repeat(np.repeat(rng.standard_normal((16,8)),64,0),128,1)*11+13*mortar-36*leach
  col*=.39+.61*gap
  rgb=np.stack([col*1.06,col,col*.93],-1)
  elev=gap*.91+.037*mortar+.02*sand
 elif name=='cement':
  void=sat((-field(620)-1.34)*1.05)
  col=136+26*mortar+7*sand-37*leach-44*void
  rgb=np.stack([col,col*.986,col*.953-leach*10],-1)
  elev=.31*mortar+.093*sand-.55*void
 elif name=='timber':
  veins=field(237,6)+field(500,18)*.64
  col=116+19*veins-21*leach+9*mortar
  rgb=np.stack([col,col*.637,col*.415],-1)
  elev=.086*veins+.054*sand
 else:
  rust=sat((field(12,4)+field(65,16)*.55+mortar*.97-2.06)*1.62)
  col=221+8*mortar-17*leach+3*sand
  rgb=np.stack([col-rust*80,col-rust*135,col-rust*158-8*leach],-1)
  elev=.025*sand+.03*mortar-.31*rust
 jpg(name,rgb);jpg(name+'_n',normals(elev),91)

# One UV atlas shared across the shopfronts, product wraps and inspection plates.
S=2048
atlas=Image.new('RGB',(S,S),'#101827')
def font(n,bold=True,face=None):
 return ImageFont.truetype(glob.glob('/System/Library/Fonts/'+(face or ('*角*W'+('6' if bold else '3')))+'.ttc')[0],n)
def rect(x,y,w,h,bg):
 d=ImageDraw.Draw(atlas);d.rectangle((x,y,x+w-1,y+h-1),fill=bg)
def label(x,y,w,h,text,bg,fg='#ffffff',sub='',edge=True):
 rect(x,y,w,h,bg)
 d=ImageDraw.Draw(atlas)
 if edge:d.rounded_rectangle((x+6,y+6,x+w-7,y+h-7),radius=5,outline=fg,width=2)
 face={'大衆酒場':'*明朝*','カラオケ':'*角*W9','やきとり':'*丸*','兰州拉面':'Supplemental/Songti','ホテル':'*角*W3','月ノ珈琲':'*明朝*','夜喫茶':'*明朝*','月 見 通 り':'*明朝*','いらっしゃいませ':'*丸*','やきとり  月見亭':'*明朝*'}.get(text)
 if h>w:
  for j,v in enumerate(text):d.text((x+w/2,y+(j+.48)*(h-32)/len(text)+12),v,font=font(int(min(w*.74,(h-38)/len(text))),face=face),anchor='mm',fill=fg)
 else:
  size=int(min(h*(.59 if sub else .71),w/(len(text)+.7)))
  d.text((x+w/2,y+h*(.38 if sub else .48)),text,font=font(size,face=face),fill=fg,anchor='mm')
  if sub:d.text((x+w/2,y+h*.824),sub,font=font(int(min(h*.167,w/(len(sub)*.7))),False),anchor='mm',fill=fg)
for i,(name,bg,c,tag) in enumerate([
 ('天然水','#bdeeff','#1055a2','SPRING'),('緑茶','#306832','#ffedad','宇 治 茶'),('月珈琲','#242439','#ebcb84','BLACK'),('蜜柑','#ff8522','#ffffff','100%'),('ラムネ','#148cc2','#efffff','SODA'),('白桃','#ffb6b6','#962148','果 汁'),('麦茶','#b6712b','#ffffdf','香ばし'),('コーラ','#b31c2c','#fffedc','COLA')]):
 x=i*256;rect(x,0,256,320,bg);d=ImageDraw.Draw(atlas)
 for r in range(14):d.arc((x+12-r*4,149-r*4,x+423+r*4,324+r*4),193,281,fill=c,width=1)
 d.ellipse((x+84,24,x+172,112),fill=c);d.ellipse((x+104,17,x+172,94),fill=bg)
 d.text((x+128,157),name,font=font(62,face=['*角*W5','*明朝*','*明朝*','*丸*','*角*W8','*丸*','*明朝*','*角*W9'][i]),fill=c,anchor='mm',stroke_width=1)
 d.text((x+128,224),tag,font=font(29),fill=c,anchor='mm')
 d.line((x+19,270,x+237,270),fill=c,width=3)
 d.text((x+128,293),'TSUKIMI   /   350 ml',font=font(16),fill=c,anchor='mm')
label(0,320,768,192,'月見天然水','#fafafa','#0b4482','M I N E R A L    W A T E R     •    0 1',False)
label(768,320,768,192,'月ノ珈琲','#a81223','#fff1cc','T S U K I    R O A S T E R S',False)
for i in range(4):label(1536+i*128,320,128,96,'¥'+str(120+10*i),'#e4edff','#092963','つめた〜い',False)
label(1536,416,512,96,'おつり・返却','#151c22','#fbf7d3',edge=False)
for i,(t,b,c) in enumerate([('大衆酒場','#260f1c','#ff3d43'),('カラオケ','#101e39','#36e8ff'),('やきとり','#efdfb8','#2b1520'),('兰州拉面','#b61418','#fff2c5'),('洗濯','#0d2842','#89ffff'),('ホテル','#331328','#ff6b35')]):
 label(i*160,512,160,640,t,b,c)
label(960,512,1088,192,'コインランドリー','#23162e','#ff4a95','WASH   &   DRY     •     OPEN   24   HOURS')
label(960,704,1088,224,'月 見 通 り','#101828','#68eaff','T S U K I M I    A L L E Y')
label(960,928,544,224,'夜 市','#31102c','#ff2879','M I D N I G H T')
label(1504,928,544,224,'夜喫茶','#321627','#ffd39c','OPEN   UNTIL   3 AM')
label(0,1152,640,152,'K I R I','#244362','#fff','INVERTER    •    R 32')
label(640,1152,704,152,'室外機　使用上の注意','#ede4c8','#171b29','電源 100V    TYPE  TY–24    製造番号  407346')
label(1344,1152,704,152,'⚠  回転部に注意','#ffba2a','#15191e','運転中はカバーを開けないでください')
for j,t in enumerate(['無断駐輪禁止','夜間はお静かに','火の用心','ごみ収集日','配電盤','新 装 開 店','月見商店','冷し中華']):
 x=j%4*512;y=1304+j//4*240
 label(x,y,512,240,t,['#ffe7bb','#133855','#ab1914','#d4dcbb'][j%4],['#b41214','#cbf8ff','#ffedc0','#285454'][j%4],'月 見 町   ・   三 丁 目   商 店 会')
label(0,1784,1024,264,'やきとり  月見亭','#6f1a14','#ffde9a','炭 火 焼   ／   一 品 料 理   ／   地 酒')
label(1024,1784,1024,264,'いらっしゃいませ','#243450','#f7edce','営 業 中　　17:00 — 02:00')
atlas.save(directory/'print.png')
