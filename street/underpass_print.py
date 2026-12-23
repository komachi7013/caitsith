"""Paint breakdown, salt blooms, wet aggregate and municipal enamel signs."""
from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
from glob import glob
import numpy as np
root=Path(__file__).parent/'maps'
rng=np.random.default_rng(74)
n=1024
def field(w,h):
 a=rng.normal(size=(h,w)).astype('float32')
 return np.asarray(Image.fromarray(a).resize((n,n),Image.Resampling.BICUBIC))
def save(a,name):
 Image.fromarray(np.clip(a,0,255).astype('uint8')).save(root/(name+'.jpg'),quality=92,subsampling=0)
def normal(h,name):
 y,x=np.gradient(h)
 v=np.stack([-x,y,np.ones_like(h)],-1)
 save(127.5+127*v/np.linalg.norm(v,axis=2,keepdims=True),name+'_n')
grit=field(n,n)
streak=field(91,5)*.55+field(326,9)*.19
oxide=field(6,7)*.76+field(38,36)*.48+field(174,163)*.31+grit*.21+streak
mix=np.clip((oxide[...,None]-1.04)*4,0,1)
save((1-mix)*[48,91,94]+mix*[146,70,35]+(streak*11+grit*9+field(12,10)*9)[...,None],'patina')
normal(.12*grit-.65*mix[:,:,0],'patina')
stone=np.asarray(Image.open(root/'cement.jpg').resize((n,n)).convert('RGB'),float)
save(stone.mean(axis=-1,keepdims=True)*[.86,.89,.91]-(np.maximum(0,streak)*17+field(15,13)*15+grit*13+field(141,126)*7)[...,None],'soot')
rain=field(6,8)*.61+field(13,15)*.39+field(45,64)*.19+field(200,252)*.09+grit*.044
save(np.stack([128+rain*51,128+grit*41,128+field(360,360)*42],-1),'runoff')
a=Image.new('RGB',(2048,1024),'#182632')
d=ImageDraw.Draw(a)
def text(x,y,s,n,c='#fff2d1',face='*角*W6'):
 f=ImageFont.truetype(glob('/System/Library/Fonts/'+face+'.ttc')[0],n)
 d.text((x,y),s,font=f,fill=c,anchor='mm')
for i,(bg,top,sub) in enumerate([('#165558','月 見 高 架 橋  ・  03','T S U K I M I    V I A D U C T     /     1 9 7 8'),('#922f22','増水時 通行注意','大雨の際は川に近づかないでください'),('#14395a','月見川遊歩道　↑','T S U K I M I   R I V E R    /    1 2 m'),('#253a40','中央倉庫　第二棟','貨物搬入口　　夜間閉鎖   22 : 00  ―  05 : 00')]):
 y=256*i
 d.rounded_rectangle((4,y+4,1019,y+251),16,fill=bg,outline='#b2bea8',width=6)
 text(512,y+97,top,88,face=['*明朝*','*角*W9','*角*W5','*角*W8'][i]);text(512,y+202,sub,38)
for i,(bg,chars) in enumerate([('#114a70','つきみゆ'),('#993e23','酒処みなと')]):
 x=1024+i*256
 d.rectangle((x+5,6,x+250,1018),fill=bg,outline='#f9edd7',width=7)
 for j,c in enumerate(chars):text(x+128,100+(j+.5)*824/len(chars),c,150,face='*丸*' if i==0 else '*明朝*')
for i in range(4):
 y=i*256
 d.rectangle((1536,y,2047,y+255),fill='#ecb23c')
 for j in range(4):
  x=1536+128*j
  d.polygon([(x,y+255),(x+64,y+255),(x+128,y),(x+64,y)],fill='#202228')
save(np.asarray(a).astype(float)+rng.normal(0,9,(1024,2048,1)),'viaduct')
