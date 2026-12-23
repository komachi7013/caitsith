"""Original bottle sleeves and equipment decals. 2048 px UV grid."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
from glob import glob
from functools import lru_cache
from random import Random
rng=Random(13)
@lru_cache(None)
def font(size,style):
    face,index=[("*角*W6.ttc",0),("*明朝*.ttc",2),("*丸*.ttc",1)][style]
    return ImageFont.truetype(glob("/System/Library/Fonts/"+face)[0],size,index=index)
def text(x,y,t,n,c,style=0):
    draw.text((x,y),t,font=font(n,style),anchor='mm',fill=c)
atlas=Image.new('RGB',(2048,2048),'#e6e1cc')
colors=['#293341','#982c27','#24504c','#ffda69','#d0e9f0','#e78b26','#4784ad','#44362a','#eacda7','#236086','#f0ecdb','#822149','#7a9639','#fbd965','#282027','#a9e4cd']
names=['黒珈琲','月見珈琲','深蒸し','ゆず','天然水','みかん','ラムネ','無糖','カフェオレ','潮風','乳酸菌','葡萄','緑茶','レモン','濃いめ','ほうじ茶']
sub=['BLACK','ROAST','SENCHA','YUZU','WATER','ORANGE','SODA','ESPRESSO','AU LAIT','SPORTS','MILK','GRAPE','MATCHA','LEMON','COFFEE','ROAST TEA']
for i,bg in enumerate(colors):
    im=Image.new('RGB',(256,384),bg);draw=ImageDraw.Draw(im)
    fg='#192f3d' if i in (3,4,8,10,13,15) else '#fff2d2'
    accent=['#c99e54','#fff5d0','#9eb671','#ffffff'][i%4]
    for y in [7,13,357,370]:draw.line((0,y,256,y),fill=accent,width=3)
    if i in (0,1,7,8,14):
        draw.ellipse((58,33,198,169),outline=accent,width=4)
        draw.ellipse((68,43,188,159),outline=accent,width=1)
        text(128,99,'月',77,accent,1)
        text(128,207,names[i],41,fg,1)
    elif i in (2,12,15):
        for _ in range(28):
            x=rng.randrange(256);y=rng.randrange(305)
            draw.polygon([(x,y),(x+20,y-7),(x+47,y-35),(x+18,y-19)],fill=accent)
        draw.rectangle((80,20,176,271),fill='#f2ebd4')
        for k,c in enumerate(names[i]):text(128,66+k*67,c,53,bg if i!=15 else fg,1)
    else:
        for k in range(27):
            x=rng.randrange(256);y=rng.randrange(245);r=rng.randint(3,14)
            draw.ellipse((x-r,y-r,x+r,y+r),outline=accent,width=2)
        draw.polygon([(0,101),(256,61),(256,211),(0,251)],fill=accent)
        text(128,153,names[i],44,'#133854',2)
    text(128,301,sub[i],25,fg);text(128,340,'TSUKIMI   /   0%d'%(i+1),12,fg)
    atlas.paste(im,(256*(i%8),384*(i//8)))
draw=ImageDraw.Draw(atlas)
for j in range(8):
    x=j*256
    hot=j>=4
    draw.rectangle((x,768,x+255,895),fill='#a32919' if hot else '#104c8c')
    text(x+128,798,'あたたかい' if hot else 'つめた〜い',29,'white',2)
    text(x+128,855,'¥ '+str([120,140,160,180][j%4]),54,'#fff6dd')
for j,(name,bg,fg) in enumerate([('¥  0','#0d1a19','#91ff76'),('1000 円札','#fbf6dd','#22354a'),('返却  ▼','#f7bb43','#321713'),('500 100 50 10','#f4f4e6','#1b2737'),('売切','#3d0b18','#ff4940'),('IC   タッチ','#165985','white'),('取 出 口','#283745','white'),('押 す','#eff0e5','#2e3445')]):
    x=j*256
    draw.rectangle((x,896,x+255,1023),fill=bg)
    text(x+128,960,name,32 if j==3 else 49,fg)
for j in range(4):
    x=j*512
    draw.rectangle((x,1024,x+511,1343),fill='#ece9d5',outline='#293742',width=9)
    draw.rectangle((x+6,1032,x+505,1100),fill=['#e7b532','#344454','#a53b22','#1a595b'][j])
    text(x+256,1067,['▲ 注意   回転部','KIRI  /  AC-240','空缶回収のお願い','月見飲料   管理番号'][j],41,'#111721' if j==0 else 'white')
    text(x+256,1146,['吹出口に手を入れない','室外ユニット  50/60 Hz','飲み終わった空き缶は','故障・返金のお問い合わせ'][j],30,'#1f2932')
    text(x+256,1196,['点検時は電源を切る','冷媒  R32    0.76 kg','回収箱へお入れください','月見サービスセンター'][j],29,'#1f2932')
    for k in range(92):
        u=x+25+5*k
        draw.rectangle((u,1230,u+rng.randint(0,3),1282),fill='#181e28')
    text(x+256,1309,'TS - 00476 - 0%d    /    01  B'%(j+1),20,'#1f2932')
for j in range(2):
    x=j*1024
    draw.rectangle((x,1344,x+1023,1663),fill=['#8e1823','#1b4354'][j])
    draw.polygon([(x,1635),(x+1024,1390),(x+1024,1430),(x,1662)],fill=['#ae2631','#396b7b'][j])
    text(x+512,1468,['月ノ珈琲','月見天然水'][j],146,'#fef2d8',1)
    text(x+512,1595,['TSUKI   ROASTERS','M I N E R A L     W A T E R'][j],39,'#f6ca85')
atlas.save(Path(__file__).parent/'maps/machines.jpg',quality=94,subsampling=0)
# Full circumference for the playable can, with the same red coffee crest.
label=Image.new('RGB',(768,384),'#ab2421')
label.paste(atlas.crop((256,0,512,384)),(256,0))
draw=ImageDraw.Draw(label)
for i in (0,512):
    draw.rectangle((i+24,42,i+232,334),fill='#f1dbb5')
    text(i+128,83,'月ノ珈琲',34,'#622c21',1)
    text(i+128,140,'無糖　焙煎豆',23,'#532b25')
    for k in range(43):
        x=i+42+k*4
        draw.rectangle((x,194,x+rng.randint(0,2),286),fill='#302224')
label.save(Path(__file__).parent/'maps/coffee.jpg',quality=92)
