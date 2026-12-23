"""Artwork for curved noren, paper lanterns, sake labels and hanging menus.
Called by market_print.py. Rectangles shared with shopfront.py."""
from math import sin, pi
a=Image.new('RGB',(2048,2048),'#231816')
d=ImageDraw.Draw(a)
for i,(bg,ink) in enumerate(zip(['#8e2119','#142944','#243240','#472c22','#ad2215','#1a2942','#15423a','#281c28'],['#ffdeb0','#fbe7c2','#e8d6aa','#ffdc9f','#fed178','#fff1cf','#ffe3a9','#f2c080'])):
    x=i%2*1024;y=i//2*256
    # One printed character per split panel, with sewn borders.
    title=['炭火やきとり','浜焼魚政直送','十割手打そば','洋食銀星珈琲','福来手工饺子','江戸前波音鮨','純喫茶スバル','夜の音楽酒場'][i]
    for j,c in enumerate(title):
        u=x+j*170
        d.rectangle((u,y,u+169,y+255),bg)
        for h in [12,232,238]:d.line((u+3,y+h,u+166,y+h),ink,width=2)
        txt(u+85,y+124,c,117,ink,styles[i],145)
        for h in range(20,224,5):
            for k in [7,162]:d.line((u+k,y+h,u+k,y+h+2),ink)
    x=i*256;y=1024
    base=[(246,65,28),(255,196,102),(255,165,73),(250,169,96),(248,59,24),(255,219,160),(106,232,207),(255,130,115)][i]
    for h in range(512):
        val=(.74+.25*sin(pi*h/512))*(.78 if h%16<2 else 1)
        d.line((x,y+h,x+255,y+h),tuple(int(k*val) for k in base))
    label=['炭火','魚政','そば','洋食','饺子','鮨','喫茶','宵'][i]
    for j,c in enumerate(label):txt(x+128,y+256+152*(j-(len(label)-1)/2),c,137,'#220f0b',styles[i],158)
    # Shelf tags and menu slips
    d.rectangle((x,1536,x+255,1791),ink)
    d.rectangle((x+8,1544,x+247,1783),outline=bg,width=5)
    txt(x+128,1627,['月白','凪','花霞','珈琲','福','波音','星','NOIR'][i],81,bg,styles[i],210)
    txt(x+128,1720,'TSUKIMI',26,bg,'roman')
    for j,v in enumerate(menus[i].split()):
        u=x+64*j
        d.rectangle((u,1792,u+63,2047),'#fae5bc')
        for k,c in enumerate(v):txt(u+32,1818+min(37,169//len(v))*k,c,32,'#2e1511',styles[i],56)
        txt(u+32,2018,str(180+j*100+i*60),22,'#99220e','heavy',56)
# Fine paper fibres and interleaved threads
px=a.load()
for j in range(2048):
    for i in range(2048):
        n=random.randint(-8,8)+(5 if j<1024 and (i+j)%3==0 else 0)
        r,g,b=px[i,j];px[i,j]=(r+n,g+n,b+n)
a.save(Path(__file__).parent/'maps/shopfront.jpg',quality=94,subsampling=0)
