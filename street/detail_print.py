"""Original shop, utility and station artwork. Run with Pillow on macOS."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from functools import lru_cache
from glob import glob
from math import sin,cos,pi
from random import Random
rng=Random(721)
atlas=Image.new("RGB",(2048,2048))
ivory="#ffedc2";ink="#132a32";red="#b43220";mint="#78b8a8"
@lru_cache(None)
def font(n,face):
    pattern,index=[("*角*W6.ttc",0),("*明朝*.ttc",2),("*丸*.ttc",1)][face]
    return ImageFont.truetype(glob("/System/Library/Fonts/"+pattern)[0],n,index=index)
def txt(y,s,n,c,face=0,x=256):
    d.text((x,y),s,c,font=font(n,face),anchor='mm')
def poster(i,bg,fg):
    global d
    im=Image.new('RGB',(512,512),bg)
    d=ImageDraw.Draw(im)
    d.rectangle((12,12,499,499),outline=fg,width=4)
    d.rectangle((20,20,491,491),outline=fg,width=1)
    if i in (0,1):
        txt(58,['セルフ洗濯','コイン乾燥'][i],56,fg,2)
        d.ellipse((143,109,369,335),outline=fg,width=12)
        for j in range(3):
            d.line([(178+x,199+28*j+12*sin(.07*x)) for x in range(157)],fill=fg,width=8)
        txt(385,['洗剤 自動投入','高温・低温 切替'][i],43,fg)
        txt(450,['8 kg    400 円','10 分    100 円'][i],49,fg)
    elif i in (2,3,4):
        txt(67,['本日のお品書き','月 見 食 堂','深夜小館'][i-2],56,fg,1)
        d.line((48,122,464,122),fill=fg,width=3)
        for j,s in enumerate([['炭火焼き','鯵の開き','しめ鯖','出汁巻き','生ビール'],['月見そば','天ぷら','冷や奴','親子丼','地酒'],['海鮮麺','小籠包','水餃子','焼売','青島啤酒']][i-2]):
            x=414-j*80
            for k,ch in enumerate(s):txt(168+k*49,ch,44,fg,1,x)
            txt(452,str([650,550,380,480,580][j]),30,fg,0,x)
    elif i in (5,6):
        txt(67,['朝凪荘','資源ごみ'][i-5],68,fg)
        txt(142,['入居者のみなさまへ','回収カレンダー'][i-5],37,fg,2)
        for j,s in enumerate([['夜間は静かに','扉はゆっくり','火の用心','管理室 101'],['月・木　可燃物','火曜　びん・缶','金曜　古紙','朝８時まで']][i-5]):
            d.rectangle((45,191+j*72,467,248+j*72),fg)
            txt(217+j*72,s,36,bg)
    elif i in (7,8,9):
        txt(68,['高圧注意','消火栓','排水ポンプ'][i-7],68,fg)
        d.polygon([(256,128),(138,339),(374,339)],fg)
        txt(264,'！',120,bg)
        txt(392,['受電設備','送水口','自動運転中'][i-7],47,fg)
        txt(456,'TSUKIMI    /    0'+str(i),29,fg)
    elif i==10:
        txt(52,'上り　発車時刻表',46,fg)
        for j,h in enumerate(range(5,15)):
            y=112+j*37
            d.rectangle((42,y-16,113,y+17),fg)
            txt(y,str(h),28,bg,0,78)
            txt(y,'   '.join('%02d'%n for n in sorted(rng.sample(range(60),5))),29,fg,0,295)
    elif i==11:
        txt(74,'きっぷ',86,fg,2)
        txt(155,'T I C K E T S',36,fg)
        for j,s in enumerate(['月見川　180 円','朝凪町　240 円','星見台　320 円']):
            txt(235+j*76,s,47,fg,1)
        txt(459,'こもれび駅',39,fg)
    elif i in (12,13):
        d.ellipse((277,54,428,205),fill='#ffc471')
        for j,c in enumerate(['#748190','#465566','#213842']):
            d.polygon([(29,380)]+[(x,182+j*60+34*sin(.016*x+j*3)+13*sin(x*.05)) for x in range(29,484)]+[(483,380)],fill=c)
        for x in range(36,480,14):
            y=rng.randrange(260,370)
            d.polygon([(x,y),(x-12,381),(x+12,381)],ink)
        txt(434,['朝 日 ヶ 丘','夜 の 山 へ'][i-12],48,fg,1)
    elif i==14:
        txt(82,'仕 立 て',76,fg,1);txt(438,'ほ つ れ 直 し',46,fg,1)
        for s in [-1,1]:
            x=256+s*69
            d.ellipse((x-41,283,x+41,365),outline=fg,width=13)
            d.line((x,284,256-s*110,153),fill=fg,width=14)
    else:
        txt(64,'星 の 観 察 会',52,fg,1)
        pts=[(72,174),(137,215),(194,226),(277,329),(402,337),(434,233),(301,232),(277,329)]
        d.line(pts,fill=fg,width=3)
        for x,y in pts:d.ellipse((x-9,y-9,x+9,y+9),fill=fg)
        txt(441,'午前１時　屋上温室',38,fg,2)
    for _ in range(4500):
        x,y=rng.randrange(512),rng.randrange(512)
        d.point((x,y),tuple(max(0,min(255,v+rng.randint(-28,28))) for v in im.getpixel((x,y))))
    atlas.paste(im,(i%4*512,i//4*512))
for i,(bg,fg) in enumerate([('#217591',ivory),(red,ivory),(ink,ivory),(ivory,red),(red,ivory),(ivory,ink),(mint,ink),('#ffc33a',ink),(red,ivory),(ink,ivory),(ivory,ink),('#215959',ivory),('#e59878',ink),('#6674a3',ivory),('#592334',ivory),('#153759',ivory)]):
    poster(i,bg,fg)
atlas.save(Path(__file__).parent/'maps'/'details.jpg',quality=93,subsampling=0)
# A separate small shipping label and repeating, lightly scored fibreboard.
label=Image.new("RGB",(512,256),"#efe6c8")
d=ImageDraw.Draw(label)
d.rectangle((6,6,505,249),outline=ink,width=4)
d.rectangle((16,16,495,77),ink)
txt(45,"月 見 青 果    ｜    要冷蔵",37,ivory)
txt(115,"こもれび農園",40,ink,1,163)
txt(172,"朝採れ　完熟",29,red,0,151)
txt(219,"No.  0472 – 07",24,ink,0,151)
for x in range(312,475,5):
    d.rectangle((x,105,x+rng.choice([0,1,3]),199),ink)
txt(222,"0 1 4 6 2 1",19,ink,0,397)
label.save(Path(__file__).parent/'maps'/'parcel.jpg',quality=92)
paper=Image.new("RGB",(512,512))
from math import tau
for j in range(512):
    for i in range(512):
        v=int(4*sin(i*tau/8)+2*cos((j+i*.22)*tau/32)+rng.gauss(0,10)+3*sin(j*tau/128)+2*sin(j*tau/8))
        paper.putpixel((i,j),(178+v,126+v,76+v))
d=ImageDraw.Draw(paper)
for _ in range(4600):
    x,y=rng.randrange(512),rng.randrange(512)
    d.line((x,y,x+rng.randrange(-2,3),y+rng.randrange(1,6)),rng.choice(["#9f6733","#ce9955","#86592e"]))
paper.save(Path(__file__).parent/'maps'/'kraft.jpg',quality=92)
