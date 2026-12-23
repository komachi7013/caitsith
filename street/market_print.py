"""Moonlit dining district • original 2K sign painter's sheet."""
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from pathlib import Path
import glob,random
from functools import lru_cache
random.seed(148)
a=Image.new("RGB",(2048,2048),"#151321")
d=ImageDraw.Draw(a)
# Use the same face across the fascia, projecting sign and menu of a shop.
faces = {
 'round': ('*丸*.ttc', 1), 'mincho': ('*明朝*.ttc', 2),
 'heavy': ('*角*W9.ttc', 0), 'thin': ('*角*W3.ttc', 0),
 'song': ('Supplemental/Songti.ttc', 0), 'roman': ('Supplemental/Didot.ttc', 2),
 'slab': ('Supplemental/Rockwell.ttc', 0), 'light': ('*明朝*.ttc', 0),
}
@lru_cache(None)
def font(n,face='thin'):
 pattern,index=faces[face]
 return ImageFont.truetype(glob.glob('/System/Library/Fonts/'+pattern)[0],n,index=index)
def txt(x,y,s,n,c,face='thin',width=942):
 while font(n,face).getlength(s)>width:n-=1
 d.text((x,y),s,font=font(n,face),fill=c,anchor='mm')
styles=['round','heavy','mincho','light','song','mincho','round','light']
names=['やきとり　とりはち','浜焼き　魚政','手打ちそば　朔','珈琲と洋食　銀星','福来手工饺子馆','すし処　波音','純喫茶　スバル','宵　JAZZ BAR']
sub=['すみびで じっくり','鮮魚直送　｜　名物  炉端焼','信州十割　　手打ち蕎麦','G I N S E I    /    1 9 6 4','现包现煮　·　家常小炒','江戸前　　にぎり・地魚','SUBARU    COFFEE','Live from 9 PM']
short=['やきとり','浜焼き','蕎麦','洋食','饺子','寿司','喫茶','酒場']
menus=['ねぎま つくね かわ おさけ','焼き魚 ほたて 浜焼き 日本酒','ざるそば 天ぷら 鴨南蛮 冷やし','オムライス カレー ナポリタン 珈琲','锅贴 水饺 蛋炒饭 担担面','にぎり まぐろ 穴子汁 ちらし','珈琲 プリン サンド アイス','ハイボール ウイスキー 梅酒 おつまみ']
for i,(bg,ink) in enumerate([('#771319','#ffda8e'),('#0d2640','#77f6ff'),('#ffe1aa','#351709'),('#192b39','#ff9ead'),('#a11212','#ffdc8a'),('#ffe9cd','#191d35'),('#103c40','#6dffd0'),('#270f32','#ff579c')]):
 x=i%2*1024;y=i//2*256
 d.rectangle((x,y,x+1023,y+255),bg)
 for b in ([12,19] if i in (2,3,5,7) else [15]):d.rectangle((x+b,y+b,x+1023-b,y+255-b),outline=ink,width=2)
 style=styles[i]
 txt(x+512,y+91,names[i],110,ink,style)
 if i in (1,2,4,5):
  for side in [64,960]:
   d.polygon([(x+side,y+69),(x+side+22,y+91),(x+side,y+113),(x+side-22,y+91)],fill=ink)
 txt(x+512,y+200,sub[i],38,ink,{0:'round',3:'roman',4:'song',6:'slab',7:'roman'}.get(i,'thin'))
 x=i*256;y=1024
 d.rectangle((x,y,x+255,y+639),bg)
 d.rounded_rectangle((x+12,y+12,x+243,y+627),[94,6,4,56,9,5,92,48][i],outline=ink,width=5)
 for j,c in enumerate(short[i]):txt(x+128,y+44+(j+.5)*544/len(short[i]),c,min(170,510//len(short[i])),ink,style)
 y=1664
 d.rectangle((x,y,x+255,y+383),'#201c1e')
 d.rectangle((x+8,y+8,x+247,y+375),outline='#d4b682',width=2)
 txt(x+128,y+37,{0:'きょうのおすすめ',4:'今日推荐',7:'Tonight'}.get(i,'本日のおすすめ'),26,'#ffcb66','roman' if i==7 else style,220)
 # Small food illustration for the pavement chalkboard
 d.ellipse((x+36,y+67,x+220,y+188),'#dbd5b2')
 d.ellipse((x+45,y+77,x+211,y+177),'#632b17')
 for k in range(96):
  X=x+random.randint(77,177);Y=y+random.randint(95,148)
  d.ellipse((X,Y,X+random.randint(5,23),Y+random.randint(5,16)),random.choice(['#ff9328','#a74214','#ffc672','#6a9239','#ffedbe']))
 for j,v in enumerate(menus[i].split()):
  d.text((x+18,y+206+j*40),v,font=font(23,style),fill='#fffadd')
  d.text((x+232,y+206+j*40),'¥'+str(random.randint(3,9)*100-20),font=font(23),anchor='ra',fill='#ffce82')
a.save(Path(__file__).parent/'maps/market.png')

exec((Path(__file__).parent/'shop_print.py').read_text())
