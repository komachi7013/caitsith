"""Detail pass in gameplay metres (Y up). Separate collections let the game cull
whole blocks and reuse the laundry in the demo without duplicating meshes."""
from pathlib import Path
import json
exec((Path(__file__).resolve().parents[1]/'primitives.py').read_text())
tiles=wall=tar=None
dark=material('Gunmetal','26313a',.38,.5)
metal=material('Brushed steel','a0acb0',.65,.32)
gold=material('Old brass','ce9356',.53,.39)
red=material('Fire enamel','b74830',.32,.41)
teal=material('Oxide','236368',.24,.55)
oak=material('Oiled cedar','915338',rough=.78)
cream=material('Ivory paint','e2ceaa')
light=material('Filament','ffb65a',light=2.6)
printmat=material('Street print',tex='details.jpg',light=.24)
grass=material('Sedge','727241')
leaf=material('Laurel','344d39')
def sign(i,x,y,z,size,side=0):
    decal(printmat,x,y,z,size,size,(i%4*512,i//4*512,512,512),side)
def post(m,x,y,z,r,h,n=8):
    pipe(m,[(x,y,z),(x,y+h,z)],r,n)
def circle(m,x,y,z,r,t,n=16):
    pipe(m,[(x,y+r*sin(i*2*pi/n),z+r*cos(i*2*pi/n)) for i in range(n)],t,5,True)
def frame(i,x,y,z,w):
    box(oak,x,y,z,w+.08,w+.08,.05)
    box(cream,x,y,z+.028,w+.041,w+.041,.009)
    sign(i,x,y,z+.034,w)
def gauge(x,y,z,s):
    for m,a,r in [(dark,0,.116),(metal,.038,.103),(cream,.05,.09)]:
        pipe(m,[(x+s*a,y,z),(x+s*(a+.015 if a else .04),y,z)],r,20)
    for j in range(9):
        a=pi*(j-1)/6
        box(dark,x+s*.067,y+.073*sin(a),z+.073*cos(a),.005,.009,.009)
    pipe(red,[(x+s*.071,y-.017,z-.008),(x+s*.071,y+.054,z+.031)],.005,5)
def bracket(x,y,z,s):
    box(dark,x,y,z,.032,.32,.094)
    pipe(metal,[(x,y-.12,z),(x+s*.39,y+.11,z),(x,y+.11,z)],.016,6)
def lamp(x,y,z):
    post(dark,x,y+.12,z,.022,.19)
    post(metal,x,y+.09,z,.118,.045,12)
    post(light,x,y-.087,z,.076,.174,12)
    post(dark,x,y-.115,z,.093,.03,12)
    for j in range(6):
        a=j*pi/3
        post(dark,x+.089*cos(a),y-.09,z+.089*sin(a),.006,.192,4)
def sprig(x,y,z,h):
    pipe(leaf,[(x,y,z),(x+.04,y+h,z+.04)],.005,4)
    for j in range(7):
        a=j*2.4+x*31; u=cos(a);v=sin(a)
        p=(x+j*.006,y+h*(.3+.1*j),z+j*.006)
        vs=[p,(p[0]+.08*u-.037*v,p[1]+.055,p[2]+.08*v+.037*u),(p[0]+.194*u,p[1]+.04,p[2]+.194*v),(p[0]+.08*u+.037*v,p[1]+.035,p[2]+.08*v-.037*u)]
        geom(leaf if j%3 else grass,vs,[(0,1,2,3),(3,2,1,0)])
# I. Service windows, drain traps, meter boxes and metal roller shutters.
assembly('Parcel')
shipping=material('Shipping waybill',tex='parcel.jpg')
exec((here/'parcel.py').read_text())
assembly('Court')
for s in [-1,1]:
    for j,z in enumerate([65.21,67.9,70.59,73.28]):
        box(metal,s*2.21,1.185,z,.194,.047,1.98)
        for dz in [-.75,.75]:
            bracket(s*2.27,2.94,z+dz,-s)
        for h in [.31,.52]:
            pipe(dark,[(s*2.262,h,z-1.26),(s*2.262,h,z+1.26)],.018)
        if s==1 or j==0:
            box(teal,s*2.247,.809,z,.128,.617,.57,.015)
            box(dark,s*2.178,.962,z,.012,.162,.49)
            for k in range(4):
                box(metal,s*2.173,.61+.035*k,z,.017,.014,.39)
            sign([7,9,8,7][j],s*2.168,1.65,z,.54,-s)
            box(metal,s*2.192,1.65,z,.029,.58,.58)
            gauge(s*2.238,.89,z+.53,-s)
            pipe(gold,[(s*2.24,.11,z+.67),(s*2.24,.73,z+.67),(s*2.24,.82,z+.58),(s*2.24,.82,z+.28)],.023)
        if (j+s)%2:
            lamp(s*2.08,2.728,z)
            box(metal,s*2.08,3.034,z,.118,.025,.118)
            box(dark,s*2.243,3.058,z,.407,.043,.072)
            box(metal,s*2.334,3.008,z,.194,.163,.109)
    for z in [66.4,69.09,71.78]:
        for h in [.35,1.89,2.96]:
            box(metal,s*2.24,h,z,.16,.072,.335)
assembly('Wash')
for i in range(4):
    z=3.224+i*1.084
    for j in range(2):
        y=.592+1.075*j
        box(metal,2.772,y+.428,z-.26,.016,.082,.333)
        box(dark,2.761,y+.428,z-.26,.01,.056,.204)
        for k in range(4):
            box(light,2.754,y+.428,z-.315+.035*k,.005,.031,.012)
        box(metal,2.77,y,z-.326,.045,.154,.068,.009)
        for a in range(6):
            t=a*pi/3
            box(metal,2.77,y+.356*sin(t),z+.356*cos(t),.02,.022,.022)
    if i in [0,3]:
        sign(i%2,2.739,1.18,z,.485,-1)
    box(metal,2.737,.075,z,.026,.112,1.066)
    for k in range(9):
        box(dark,2.721,.073,z-.42+.104*k,.008,.058,.063)
# A projecting lightbox high above the collision envelope.
for z in [6.99,2.74]:
    box(dark,2.433,2.11,z,.565,.597,.118,.018)
    sign(int(z>4),2.433,2.11,z+.062,.535)
    for h in [1.793,2.424]:box(light,2.433,h,z,.552,.029,.089)
    pipe(metal,[(2.43,2.398,z),(2.43,2.77,z),(3.025,2.77,z)],.022)
    box(dark,2.977,2.77,z,.078,.167,.155)
    for dy in [-.054,.054]:pipe(gold,[(2.924,2.77+dy,z),(2.947,2.77+dy,z)],.012,6)
assembly('Shutter')
for x in [-.91,.45]:
    for h in [.16,1.26,2.16]:
        box(metal,x,h,57.739,.044,.087,.02)
        box(dark,x,h,57.752,.021,.026,.01)
box(teal,-.23,1.58,57.71,1.07,.73,.039)
sign(6,-.23,1.58,57.733,.655)
for j in range(6):
    box(gold,-1.48,1.018+j*.19,57.664,.738,.016,.015)
# II. A lit menu rail, ceramic condiment pots, shelves and proscenium joinery.
assembly('Arcade')
# The shuttered stall directly inside the arch is seen end-on from the alley.
for j in range(13):
    box(oak,-3.222+j*.109,.766,43.538,.063,1.495,.037)
for h in [.116,.937,1.394]:
    box(dark,-2.57,h,43.569,1.415,.056,.038)
for j in range(12):
    box(red if j%3 else cream,-3.231+j*.12,1.454,43.604,.116,.182,.043)
box(dark,-2.57,.784,43.61,.881,.964,.044)
sign(3,-2.57,.791,43.635,.814)
box(light,-2.57,1.321,43.64,.827,.041,.05)
for j in range(4):
    z=41.916+j*.454
    box(gold,-1.819,1.017,z,.026,.358,.369)
    sign([3,2,3,4][j],-1.803,1.017,z,.324,1)
    for k in range(6):box(dark,-1.819,.196+.085*k,z,.024,.031,.383)
for x,z in [(1.99,41.86),(2.12,27.25)]:
    decal(shipping,x+.21,.34,z+.375,.332,.166,(0,0,2048,2048))

for s in [-1,1]:
    for z in [45.86,24.15]:
        for j in range(4):
            x=s*(3.28+j*.29)
            box(gold,x,1.473,z+.212,.022,2.84,.032)
        box(oak,s*3.745,1.43,z+.238,1.059,1.224,.069,.015)
        sign(2 if s<0 else 4,s*3.745,1.43,z+.276,.963)
        box(light,s*3.745,2.077,z+.281,1.079,.034,.021)
        for y in [.592,2.319,2.955]:
            box(metal,s*3.76,y,z+.236,1.42,.034,.048)
    for j in range(4):
        z=43.25-5.5*j
        for k in [-1,1]:
            bracket(s*4.641,2.558,z+2.45*k,-s)
            for h in [.315,.92]:
                box(gold,s*4.697,h,z+2.05*k,.023,.034,.98)
        for k in [-1,0,1]:
            t=z+.93*k+.248
            post(teal,s*4.942,1.094,t,.052,.103,10)
            post(gold,s*4.942,1.197,t,.054,.013,10)
            post(cream,s*4.942,1.21,t,.017,.027)
            post(red,s*5.083,1.094,t,.059,.147,10)
            for n in range(6):
                pipe(cream,[(s*5.083,1.2,t),(s*(5.06+.009*n),1.345+.012*sin(n),t+.027*cos(n))],.004,5)
        # Pendant leads run into junction boxes under the concrete soffit.
        for t in [-.93,0,.93]:
            post(dark,s*5.25,2.801,z+t,.009,.482)
            post(metal,s*5.25,3.248,z+t,.062,.06)
        box(oak,s*5.72,3.302,z,.128,.096,3.27)
        for k in range(7):
            t=z-1.23+.41*k
            box(cream,s*5.72,2.54,t,.016,.338,.342)
            sign(2+(j+k)%3,s*5.709,2.54,t,.313,-s)
            pipe(dark,[(s*5.72,2.709,t),(s*5.72,3.32,t)],.009,4)
        if (s,j) in [(-1,1),(1,0)]:
            # Front cabinet, with temperature dial, burners and a gas supply.
            box(dark,s*3.75,.61,z-.54,.026,.731,1.65)
            box(red,s*3.73,.89,z-.54,.021,.094,1.654)
            for k in range(4):
                t=z-1.15+.41*k
                pipe(metal,[(s*3.739,.71,t),(s*3.685,.71,t)],.064,12)
                box(cream,s*3.68,.734,t,.012,.041,.011)
            for k in range(6):box(metal,s*3.73,.29+.045*k,z-.54,.042,.016,1.513)
            pipe(gold,[(s*4.3,.158,z+.256),(s*3.827,.158,z+.256),(s*3.827,.824,z+.256)],.026)
            gauge(s*3.82,.44,z+.134,-s)
            sign(2,s*4.099,.614,z+.337,.531)
# III. Riveted stair cheeks, service conduits, directory and handrail couplings.
assembly('Tenement')
for s in [-1,1]:
    x=2.095+.798*s
    for j in range(20):
        z=11.8-(j+.5)*.245;h=(j+1)*.125
        post(metal,x,h-.006,z,.041,.068)
        box(teal,x,h-.071,z+.114,.066,.083,.028)
        box(gold,x,h-.072,z+.128,.049,.049,.012)
        if j%4==0:
            post(metal,x,h+.437,z,.032,.075)
            box(light,x,h+.24,z,.045,.056,.047)
    for j in range(10):
        z=11.67-j*.49
        y=.501+(11.8-z)*.51
        box(dark,x,y,z,.019,.047,.066)
for z in [7.47,8.43]:
    box(teal,3.037,1.741,z,.05,.742,.716)
    sign(5 if z<8 else 6,3.008,1.741,z,.68,-1)
for h in [.42,.54,3.26]:
    pipe(metal,[(3.031,h,7.19),(3.031,h,8.93),(3.12,h,9.073),(5.682,h,9.073)],.022)
assembly('Flat')
frame(12,4.997,4.421,-7.896,.789)
frame(13,3.586,4.41,-7.896,.45)
# Bookshelf door hardware, finger pulls and a small stack of letters.
for x in [4.188,4.842,5.438,6.688]:
    for s in [-1,1]:box(gold,x+s*.077,2.86,-7.108,.017,.042,.029)
    box(dark,x,2.779,-7.121,.106,.046,.009)
    box(cream,x,2.779,-7.114,.079,.025,.006)
for j in range(3):
    box(cream,5.465+j*.014,2.863+j*.004,-4.438,.247,.004,.127)
box(red,5.57,2.877,-4.469,.04,.002,.034)
pipe(teal,[(5.359,2.884,-4.391),(5.613,2.884,-4.432)],.007,8)
# A woven bamboo roller over the window; keep the jumping gap clear.
box(oak,3.128,5.041,-4.961,.083,.072,2.16)
for z in [-5.91,-4.01]:
    box(metal,3.049,5.041,z,.263,.09,.073)
    box(dark,3.136,5.041,z,.088,.097,.105)
for j in range(11):
    box(oak,3.128,4.613+j*.038,-4.961,.038,.033,2.087)
for z in [-5.81,-4.12]:
    pipe(cream,[(3.159,5.034,z),(3.159,4.559,z),(3.11,4.5,z)],.008)
# IV. Capped parapets, copper drains, handrail infill and a framed maintenance hatch.
roofs=json.loads((here/'roofs.json').read_text())
for i,f in enumerate(roofs):
    assembly('Roof'+str(i))
    x=f['x']; y=f['y']; a=f['front']; b=f['edge']; w=f['w']
    for s in [-1,1]:
        X=x+s*(w/2-.092)
        pipe(gold,[(X-s*.129,y+.148,a-.19),(X-s*.129,y+.148,b+.31),(X,y+.148,b+.169),(X+s*.158,y+.063,b+.169),(X+s*.158,y-5,b+.169)],.034,7)
        for j in range(5):
            z=b+.43+(a-b-.91)*j/4
            box(metal,X,y+.303,z,.204,.01,.046)
            box(dark,X-s*.116,y+.149,z,.092,.097,.043)
            box(metal,X-s*.169,y+.149,z,.018,.036,.026)
        if i==6:continue
        run=abs(X)-2.54
        if run>.16:
            for j in range(max(1,int(run/.19))):
                u=(j+.5)/max(1,int(run/.19))
                box(dark,s*(2.54+u*run),y+.37,b+.105,.015,.676,.022)
            box(metal,s*(2.54+run/2),y+.073,b+.095,run,.046,.047)
        # Lamp guards and ceramic sockets along the edge.
        for k in [-1,1]:
            post(metal,s*2.47+k*.056,y+.274,b+.18,.008,.083,5)
        box(dark,s*2.47,y+.361,b+.132,.142,.027,.137)
    # Recessed access covers with anti-slip ribs, flush to the walkable plane.
    for s in [-1,1]:
        X=s*1.633
        Z=a-.946
        box(dark,X,y+.007,Z,.597,.008,.511)
        box(metal,X,y+.012,Z,.554,.005,.469)
        for j in range(12):
            box(dark,X,y+.016,Z-.194+.035*j,.414,.006,.018)
        for dx in [-.248,.248]:
            for dz in [-.207,.207]:post(gold,X+dx,y+.015,Z+dz,.016,.006,6)
    if not i:continue
    # Vertical fins, inset vents, clips and trim visible from the previous roof.
    for j in range(1,9):
        X=x+w*(j/9-.5)
        box(dark,X,y-1.912,a+.048,.058,3.58,.095)
        for k in range(3):box(metal,X,y-.338-1.51*k,a+.104,.088,.068,.026)
    for s in [-1,1]:
        X=x+s*(w/2-.74)
        box(dark,X,y-.766,a+.054,.979,.89,.064)
        for j in range(9):box(metal,X,y-1.114+j*.083,a+.114,.872,.023,.071)
    if i in (1,3,5):
        box(dark,x,y-.226,a+.035,2.447,.165,.032)
        for j in range(-5,6):
            box(metal,x+j*.204,y-.223,a+.066,.148,.032,.044)
# Use the actual facing window planes of the neighbouring towers, so service
# balconies remain attached even when the Skyline generator is reseeded.
def window_banks():
    import struct
    with open(here/'Skyline.glb','rb') as f:
        f.seek(12)
        n,kind=struct.unpack('<II',f.read(8))
        doc=json.loads(f.read(n))
        f.read(8)
        binary=f.read()
    node=next(o for o in doc['nodes'] if o['name']=='City_Lit offices')
    mesh=doc['meshes'][node['mesh']]['primitives'][0]
    a=doc['accessors'][mesh['attributes']['POSITION']]
    v=doc['bufferViews'][a['bufferView']]
    assert a['componentType']==5126 and a['type']=='VEC3' and not a.get('sparse')
    start=v.get('byteOffset',0)+a.get('byteOffset',0)
    banks={}
    for j in range(a['count']):
        x,y,z=struct.unpack_from('<fff',binary,start+j*v.get('byteStride',12))
        if 10<abs(x)<13.5:
            banks.setdefault(round(x,4),[]).append((y,z))
    # The front and rear window strips also contribute corner vertices,
    # 13 mm behind each side pane. Use only the nearest plane per tower.
    used=set()
    for x in sorted(banks,key=abs):
        ys,zs=zip(*banks[x])
        tower=(x>0,round((max(zs)+min(zs))*.5,2))
        if tower in used or max(zs)-min(zs)<=4:continue
        used.add(tower)
        yield x,max(ys)+.16,min(zs),max(zs)
assembly('Highrise')
for x,h,b,a in window_banks():
    s=1 if x<0 else -1
    if a<4:continue
    for t in [b+.13,a-.13]:
        pipe(metal,[(x+s*.125,-12,t),(x+s*.125,h-.31,t),(x,h-.11,t)],.052,6)
    for j in range(1,6):
        z=b+(a-b)*j/6
        box(dark,x+s*.067,h-6.391,z,.136,12.761,.074)
    for j in range(1,7):
        t=b+.27 if j%2 else a-2.16
        y=h-1.75*j
        if y< -13:continue
        box(metal,x+s*.361,y,t+.937,.742,.098,1.915)
        for k in range(9):
            box(dark,x+s*.714,y+.395,t+.229*k,.04,.79,.038)
        for k in [0,1]:
            box(metal,x+s*.362,y+.79,t+1.832*k,.755,.036,.04)
        box(metal,x+s*.714,y+.79,t+.916,.054,.043,1.878)
        box(teal,x+s*.295,y+.349,t+.324,.461,.591,.52)
        for k in range(4):box(dark,x+s*.533,y+.154+.124*k,t+.324,.021,.045,.406)
        if j%3==1:box(light,x+s*.468,y-.075,t+.947,.094,.053,1.39)
assembly('Tank')
for x,y,z in [(3.41,5.66,39.05),(-3.51,5.71,23.87)]:
    for s in [-1,1]:
        X=x+s*.859
        box(dark,X,y+.039,z+.814,.195,.078,.195)
        for k in [-1,1]:post(gold,X+k*.067,y+.076,z+.814,.016,.017,6)
        box(metal,x+s*.795,y+.941,z+.773,.178,.055,.111)
        pipe(metal,[(X,y+.061,z+.814),(X,y+1.836,z+.814),(X,y+1.937,z+.705)],.039)
        for k in range(5):post(gold,X,y+.23+.337*k,z+.814,.057,.044)
        ring(red,X,y+.563,z+.93,.118,.016,16)
        pipe(metal,[(X,y+.563,z+.814),(X,y+.563,z+.93)],.019)
        for a in [0,pi/3,2*pi/3]:
            pipe(red,[(X+j*.11*cos(a),y+.563+j*.11*sin(a),z+.93) for j in [-1,1]],.008,5)
    for h in [2.47,2.82]:
        box(metal,x+.559,y+h,z+.978,.398,.047,.163)
    box(teal,x+.559,y+2.644,z+1.057,.482,.542,.042)
    sign(9,x+.559,y+2.644,z+1.081,.45)
for s in [-1,1]:
    for z in [36.02,37.9,39.78]:
        for h in [5.83,6.45,7.07]:
            pipe(gold,[(.78+s*.09,h,z),(.78+s*.106,h,z)],.024,6)
    box(dark,.78+s*.085,6.46,37.26,.039,.567,.511)
    sign(7,.78+s*.109,6.46,37.26,.47,s)
# V. Flood gauge, isolator valves and armoured wiring anchored to bridge piers.
assembly('Flood')
for s in [-1,1]:
    for z in [1.22,4.28]:
        x=2.155*s
        box(teal,x,1.364,z+.346,.496,.381,.044)
        sign(8 if s>0 else 9,x,1.364,z+.372,.34)
        pipe(gold,[(x-s*.318,.22,z+.182),(x-s*.318,2.047,z+.182),(x-s*.218,2.147,z+.182)],.028)
        for j in range(8):
            box(metal,x-s*.301,.34+j*.203,z+.182,.098,.024,.083)
        gauge(x-s*.302,1.178,z+.148,-s)
        for k in range(3):
            t=z-.207+.083*k
            pipe(dark,[(x-s*.307,.26,t),(x-s*.307,2.36,t),(x,2.94,t),(x,3.117,t)],.015,6)
    for j in range(3):
        x=s*(1.51+j*.075)
        pipe(dark,[(x,3.328-.018*abs(sin(pi*k/4)),2.75+k*.26) for k in range(-6,7)],.024,6)
    for z in [1.19,1.71,2.75,3.79,4.31]:
        box(metal,s*1.63,3.285,z,.443,.048,.066)
        box(metal,s*1.63,3.598,z,.441,.048,.066)
        for x in [1.437,1.817]:post(metal,s*x,3.285,z,.012,.381)
assembly('FreightLane')
for x,z in [(-1.454,-1.01),(-1.454,-4.03),(-2.296,-7.97),(-2.296,-11.12)]:
    for j in range(5):
        box(metal,x+.086,.068+j*.026,z,.029,.014,2.571)
    for dz in [-1.276,1.276]:
        box(gold,x+.106,.37,z+dz,.048,.435,.06)
        for h in [.21,.51]:
            box(metal,x+.138,h,z+dz,.022,.031,.029)
    box(dark,x+.102,.822,z,.068,.234,.135)
    circle(metal,x+.147,.883,z,.055,.009)
    box(gold,x+.146,.775,z,.048,.133,.14,.009)
    box(dark,x+.174,.782,z,.008,.049,.015)
    for k in range(2):
        pipe(dark,[(x+.099,3.13+.21*k+.032*j*j,z+j*.238) for j in range(-6,7)],.016,6)
    box(metal,x+.115,3.304,z,.094,.619,.327)
    for j in range(4):box(dark,x+.171,3.241+.039*j,z,.028,.014,.241)
for x,z in [(1.337,-.39),(1.337,-1.91),(2.268,-5.37),(2.268,-8.64)]:
    for h in [.94,1.922]:box(metal,x-.168,h,z,.043,.037,.884)
    box(dark,x-.173,1.406,z,.036,.432,.453)
    sign(9 if z>-2 else 7,x-.195,1.406,z,.389,-1)
# VI. Flood-wall outfalls and rescue rings, station carpentry and ticket hatch.
assembly('River')
for z,s in [(-12.89,1),(-23.11,-1)]:
    for x in [-9.4,-6.11,5.56,11.13]:
        for m,r,d in [(dark,.489,.13),(metal,.41,.152),(dark,.348,.169)]:
            pipe(m,[(x,-1.266,z),(x,-1.266,z-s*d)],r,24)
        for j in range(-3,4):
            h=2*math.sqrt(.1225-(j*.094)**2)
            box(metal,x+j*.094,-1.266,z-s*.193,.027,h,.045)
        for j in [-1,1]:
            box(dark,x+j*.626,-1.66,z-s*.113,.099,2.575,.162)
            for k in range(4):box(metal,x+j*.626,-.664-k*.532,z-s*.214,.128,.067,.048)
for s in [-1,1]:
    for z in [-15.51,-20.49]:
        x=s*1.57
        # Hanger hooks over the handrail and retains the rescue line.
        box(dark,s*1.556,1.49,z,.244,.083,.124)
        box(metal,x,1.15,z,.059,.682,.078)
        pipe(metal,[(x,1.152,z),(s*1.76,1.152,z),(s*1.76,1.231,z)],.021)
        for dz in [-.268,.268]:
            pipe(cream,[(s*1.67,.837,z+dz),(s*1.67,.837,z+dz*1.4)],.013)
        box(metal,x,.827,z,.137,.172,.07)
        circle(red,s*1.67,.837,z,.274,.069,28)
        for j in range(4):
            a=j*pi/2+.61
            pipe(cream,[(s*1.67,.837+.274*sin(a+k*.22),z+.274*cos(a+k*.22)) for k in [-1,0,1]],.073,8)
        circle(cream,s*1.67,.837,z,.368,.009,28)
assembly('Station')
for z in [-25.311,-29.621]:
    box(teal,-1.69,.521,z,.107,.674,.52)
    for h in [.256,.796]:box(gold,-1.627,h,z,.023,.035,.466)
    for j in range(6):box(oak,-1.617,.337+.069*j,z,.036,.027,.437)
frame(10,-2.414,1.42,-24.775,1.081)
box(teal,-1.623,1.742,-26,.045,1.239,1.312)
sign(11,-1.598,1.831,-26,.877,1)
box(dark,-1.568,1.246,-26,.081,.158,.493,.009)
box(gold,-1.521,1.24,-26,.038,.049,.342)
for j in range(13):
    z=-24.941-.476*j
    box(oak,-1.622,2.756,z,.49,.092,.077)
    pipe(gold,[(-1.772,2.469,z),(-1.399,2.733,z)],.024,5)
for z in [-25.11,-30.55]:
    pipe(metal,[(-1.516,.04,z),(-1.516,2.219,z),(-1.479,2.334,z),(-1.479,2.674,z)],.036)
    for j in range(4):post(teal,-1.516,.36+j*.544,z,.049,.047)
for j in [0,1]:
    # Bench end caps and metal latch heads.
    x=.299+j*2.024
    for z in [-31.012,-31.499]:post(metal,x,.508,z,.012,.009,6)
    box(metal,x,1.006,-31.603,.081,.056,.017)
# Birds' habitat: cedar windbreaks beyond the path, layered fern banks and fence ties.
assembly('Hills')
crown=material('Hillside leaves',tex='../../journey/maps/canopy.png')
nodes=crown.node_tree.nodes
crown.node_tree.links.new(next(n for n in nodes if n.type=='TEX_IMAGE').outputs['Alpha'],nodes.get('Principled BSDF').inputs['Alpha'])
crown.surface_render_method='DITHERED'
for s in [-1,1]:
    for j in range(6):
        x=s*(2.52+j*1.391);z=-58.33-j*.39
        for h in [.36,.667]:
            for k in range(3):
                pipe(gold,[(x-.055,h-.062+.033*k,z-.054),(x-.055,h+.059,z+.061),(x+.055,h+.059,z+.063),(x+.055,h-.062+.033*k,z-.054)],.006,4)
        if j<3:
            for k in range(4):sprig(x+.119*k,0,z+.13,random.uniform(.24,.63))
    for j in range(19):
        z=-65-random.random()*8
        x=s*(6.6+j*1.239+random.random()*.59)
        h=random.uniform(1.62,3.49)+max(0,abs(x)-9)*.19
        post(oak,x,-1,z,.087,h+1)
        for n in range(7):
            a=n*2.39+x
            v=Vector((cos(a),0,sin(a)))
            u=Vector((-sin(a),0,cos(a)))
            base=Vector((x,h*(.39+.07*n),z))
            end=base+v*random.uniform(.51,1.2)+Vector((0,.22*h,0))
            pipe(oak,[base,end],.038,5)
            for k in [-1,1]:
                spread=(u+v*(k*.53))*h*.43
                top=Vector((0,h*.79,0))+v*.386
                pos=base.lerp(end,.68)
                geom(crown,[pos-spread,pos+spread,pos+spread+top,pos-spread+top],[(0,1,2,3)],[[(0,0),(1,0),(1,1),(0,1)]])
assembly('Trailside')
for s in [-1,1]:
    for j in range(26):
        x=s*(1.49+random.random()*.95);z=-33.4-j*.547
        sprig(x,.001,z,.17+random.random()*.419)
        for k in range(4):
            a=k*1.61+j
            u=cos(a)*.17;v=sin(a)*.17
            vs=[(x,.012,z),(x+u-v*.37,.006,z+v+u*.37),(x+2*u,.019,z+2*v),(x+u+v*.37,.009,z+v-u*.37)]
            geom(oak if k%2 else grass,vs,[(0,1,2,3),(3,2,1,0)])
# Small rooms share local coordinates, never the street scene.
for index in [0,3,5]:
    assembly('Room'+str(index))
    for s in [-1,1]:
        for i in range(5):
            z=-2.4+i*.78
            if index==0:
                for k in range(3):
                    x=s*1.705; y=.24+k*.41
                    box(gold,x,y+.117,z,.022,.109,.263)
                    box(cream,x-s*.013,y+.117,z,.012,.085,.21)
                    box(oak,x-s*.022,y+.117,z,.008,.016,.138)
            if index==3:
                for k in range(3):sprig(s*1.896,1.485,z+.066*k,.328+.089*k)
            if index==5:
                box(dark,s*1.62,.795,z,.04,.142,.32)
                box(gold,s*1.594,.795,z,.023,.024,.259)
        box(oak,s*2.071,2.367,-2.953,.68,.841,.126)
        sign({0:14,3:15,5:10 if s<0 else 11}[index],s*2.071,2.367,-2.886,.632)
    if index==0:
        # Ribbon spools and a rail for fabric swatches.
        for s in [-1,1]:
            for i in range(5):
                z=-2.4+.78*i
                for j in range(3):
                    x=s*(1.792+.137*j)
                    post(oak,x,1.345,z+.264,.059,.023)
                    post([teal,gold,red][(i+j)%3],x,1.368,z+.264,.047,.123)
                    post(cream,x,1.491,z+.264,.059,.014)
    if index==3:
        for z in [-2,-1,0,1,2]:
            for s in [-1,1]:
                pipe(teal,[(s*2.46,2.42,z),(s*1.66,3.096,z),(0,3.47,z)],.036)
    elif index==5:
        for j in range(7):
            box(gold,0,.227+j*.099,-1.276,1.116,.031,.024)
emit()
parcels()
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Details.blend'))
bpy.ops.export_scene.gltf(filepath=str(here/'Details.glb'),export_format='GLB',export_apply=True)
