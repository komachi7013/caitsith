"""Moonlit dining district • original 2K sign painter's sheet."""
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from pathlib import Path
import glob,random
from functools import lru_cache
random.seed(148)
a=Image.new("RGB",(2048,2048),"#151321")
d=ImageDraw.Draw(a)
@lru_cache(None)
def font(n,serif=False):
 return ImageFont.truetype(glob.glob('/System/Library/Fonts/'+('*明朝*' if serif else '*角*W6')+'.ttc')[0],n)
def txt(x,y,s,n,c,f=False):
 d.text((x,y),s,font=font(n,f),fill=c,anchor='mm')
names=['炭火やきとり　鳥八','浜焼き　魚政','手打ちそば　朔','珈琲と洋食　銀星','餃子と中華　福来','すし処　波音','純喫茶　スバル','夜更けの酒場　宵']
sub=['SUMIBI   •   TORIHACHI','鮮魚直送　｜　名物  炉端焼','信州十割　　手打ち蕎麦','G I N S E I    /    1 9 6 4','自家製餃子　中華そば','江戸前　　にぎり・地魚','SUBARU    COFFEE','Y O I     /     J A Z Z    B A R']
short=['焼き鳥','浜焼き','蕎麦','洋食','餃子','寿司','喫茶','酒場']
menus=['ねぎま つくね 塩かわ 生ビール','焼き魚 ほたて 浜焼き 日本酒','ざるそば 天ぷら 鴨南蛮 冷やし','オムライス カレー ナポリタン 珈琲','焼餃子 水餃子 炒飯 拉麺','にぎり まぐろ 穴子汁 ちらし','珈琲 プリン サンド アイス','ハイボール ウイスキー 梅酒 おつまみ']
for i,(bg,ink) in enumerate([('#771319','#ffda8e'),('#0d2640','#77f6ff'),('#ffe1aa','#351709'),('#192b39','#ff9ead'),('#a11212','#ffdc8a'),('#ffe9cd','#191d35'),('#103c40','#6dffd0'),('#270f32','#ff579c')]):
 x=i%2*1024;y=i//2*256
 d.rectangle((x,y,x+1023,y+255),bg)
 for b in [12,19]:d.rectangle((x+b,y+b,x+1023-b,y+255-b),outline=ink,width=2)
 txt(x+512,y+91,names[i],101,ink,i%2==0)
 txt(x+512,y+200,sub[i],36,ink)
 x=i*256;y=1024
 d.rectangle((x,y,x+255,y+639),bg)
 d.rounded_rectangle((x+12,y+12,x+243,y+627),22,outline=ink,width=5)
 for j,c in enumerate(short[i]):txt(x+128,y+44+(j+.5)*544/len(short[i]),c,159,ink,i%2==0)
 y=1664
 d.rectangle((x,y,x+255,y+383),'#201c1e')
 d.rectangle((x+8,y+8,x+247,y+375),outline='#d4b682',width=2)
 txt(x+128,y+37,'本日のおすすめ',26,'#ffcb66')
 # Small food illustration for the pavement chalkboard
 d.ellipse((x+36,y+67,x+220,y+188),'#dbd5b2')
 d.ellipse((x+45,y+77,x+211,y+177),'#632b17')
 for k in range(96):
  X=x+random.randint(77,177);Y=y+random.randint(95,148)
  d.ellipse((X,Y,X+random.randint(5,23),Y+random.randint(5,16)),random.choice(['#ff9328','#a74214','#ffc672','#6a9239','#ffedbe']))
 for j,v in enumerate(menus[i].split()):
  d.text((x+18,y+206+j*40),v,font=font(23),fill='#fffadd')
  d.text((x+232,y+206+j*40),'¥'+str(random.randint(3,9)*100-20),font=font(23),anchor='ra',fill='#ffce82')
a.save(Path(__file__).parent/'maps/market.png')
