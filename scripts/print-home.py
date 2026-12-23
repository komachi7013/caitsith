"""Original stationery, notices and covers for Sakuragaoka and 203 (macOS)."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from functools import lru_cache
from glob import glob
from math import sin,cos,pi
root=Path(__file__).resolve().parents[1]
@lru_cache(None)
def face(n,i):
    pattern,index=[('*角*W6',0),('*明朝*',2),('*丸*',1),('Supplemental/Didot',0)][i]
    return ImageFont.truetype(glob('/System/Library/Fonts/'+pattern+'.ttc')[0],n,index=index)
def text(x,y,s,n,c,f=0):
    d.text((x,y),s,c,font=face(n,f),anchor='mm')
cream='#fff0cb';navy='#15303b';red='#bc432c';gold='#e0ae55'
atlas=Image.new('RGB',(2048,1024),cream)
d=ImageDraw.Draw(atlas)
for i,title in enumerate(['夜汽車の窓','月と灯台','朝凪の庭','音の記憶','野の花','台所手帖','珈琲時間','川辺の鳥','路地裏散歩','猫の地図','星降る港','うつわ','山の便り','草木図譜','夜想曲','小さな家']):
    x=i*128
    bg=[navy,cream,red,'#245351','#69333b','#c58b42'][i%6]
    c=navy if bg in (cream,'#c58b42') else cream
    d.rectangle((x,0,x+127,511),bg)
    for y in [14,20,422,480]:d.line((x+7,y,x+121,y),gold,width=3)
    for j,k in enumerate(title):text(x+64,77+j*66,k,54,c,i%3)
    text(x+64,450,'%02d'%(i+1),32,c,3)
# A landscape format periodical seen from the front of the tea table.
d.rectangle((0,512,671,1023),'#edce94')
d.ellipse((398,555,559,716),'#bb4326')
for j,c in enumerate(['#d48352','#853f3e','#2a454a',navy]):
    d.polygon([(x,758+53*j+44*sin(x*.009+1.65*j)+16*cos(x*.018+j)) for x in range(672)]+[(671,1023),(0,1023)],c)
text(203,619,'街の音',96,navy,1)
text(194,703,'CITY NOTES    /    09',26,navy,3)
text(296,966,'特集　終電のあとのジャズ喫茶',32,cream)
# Woven cushion fronts
for j,(bg,c) in enumerate([('#953821',cream),('#e6bd89','#243736')]):
    x=672+j*512
    d.rectangle((x,512,x+511,1023),bg)
    for k in range(12):
        y=522+k*44
        for u in range(13):
            a=x+16+u*40
            d.line([(a-14,y),(a,y-9),(a+14,y),(a,y+9),(a-14,y)],fill=c,width=3 if k%4 in [0,3] else 1)
            if k%4==1:d.ellipse((a-3,y-3,a+3,y+3),c)
    for y in range(513,1024,4):d.line((x,y,x+511,y),bg)
d.rectangle((1696,512,2047,1023),navy)
text(1872,605,'月 見',81,gold,1)
text(1872,705,'J A Z Z',70,cream,3)
for j in range(8):d.arc((1742+j*10,754+j*10,2000-j*10,1012-j*10),23,325,gold,width=4)
atlas.save(root/'apartment/maps/living.png')
atlas=Image.new('RGB',(2048,1024),cream)
d=ImageDraw.Draw(atlas)
for i,(name,c,lines) in enumerate([
    ('資源回収','#1c6059',['水曜　びん・かん','金曜　新聞・雑誌','朝８時までに']),
    ('掲示板',red,['共用灯の交換','来週の木曜日','午後２時より']),
    ('町内ねこだより',navy,['路地の猫たち','見守り当番','集合は管理室前'])]):
    x=i*672
    d.rectangle((x+4,4,x+667,507),outline=c,width=8)
    d.rectangle((x+20,20,x+651,136),c)
    text(x+336,74,name,53,cream,2)
    for j,line in enumerate(lines):text(x+390,212+j*99,line,47 if j!=1 else 54,c)
    for j in range(3):d.ellipse((x+55,189+99*j,x+91,225+99*j),c)
for i,name in enumerate(['青木','小川','藤井','森','高橋','坂本','吉田']):
    x=i*288
    d.rectangle((x,512,x+287,767),navy)
    d.rectangle((x+9,521,x+278,758),outline=gold,width=4)
    text(x+144,603,name,81,cream,1)
    text(x+144,706,'桜ヶ丘 三丁目',28,cream)
for i in range(6):
    x=i*336
    d.rectangle((x,768,x+335,1023),'#222b32')
    text(x+168,857,str(36071+143*i),71,cream)
    text(x+168,960,'kWh    100 V',37,gold)
atlas.save(root/'street/maps/residential.png')
