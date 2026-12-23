"""Nameplates, enamel notices, intercom directory and municipal signs."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
from glob import glob
a=Image.new("RGB",(1024,1024),"#17343d")
d=ImageDraw.Draw(a)
def text(x,y,s,n,c='#fff0bc',serif=False,face=None):
 f=ImageFont.truetype(glob('/System/Library/Fonts/'+(face or ('*明朝*' if serif else '*角*W6'))+'.ttc')[0],n)
 d.text((x,y),s,anchor='mm',font=f,fill=c)
d.rectangle((9,9,1014,246),outline='#ccae70',width=5)
text(512,91,'朝 凪 荘',143,serif=True)
text(512,201,'A S A N A G I     A P A R T M E N T S',35)
for i,n in enumerate([101,102,103,201,202,203]):
 x=i%3*340;y=256+i//3*160
 d.rounded_rectangle((x+7,y+7,x+333,y+153),17,fill='#f5e6c8',outline='#b29765',width=6)
 text(x+170,y+72,str(n),103,'#183841',face='Supplemental/Rockwell')
for i,(s,t) in enumerate([('桜ヶ丘','三丁目  12'),('よるはおしずかに','朝凪荘  管理室'),('自転車置場','入居者専用'),('回  覧','町内清掃のお知らせ')]):
 x=i%2*512;y=576+i//2*224
 d.rectangle((x+4,y+4,x+508,y+220),fill=['#165781','#87312a','#265649','#cfa775'][i],outline='#ffffdf',width=5)
 text(x+256,y+72,s,57,face=['*角*W8','*丸*','*角*W5','*明朝*'][i]);text(x+256,y+164,t,37)
a.save(Path(__file__).parent/'maps/as anagi.png'.replace(' ',''))
