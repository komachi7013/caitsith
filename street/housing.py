"""Asanagi apartments and Sakuragaoka. Dimensions are in metres, +Y up in Three."""
from pathlib import Path
exec((Path(__file__).resolve().parents[1]/'primitives.py').read_text())
tar=None
tiles=material('Glazed ceramic',tex='tile.jpg',bump='tile_n.jpg',rough=.37)
wall=material('Stucco',tex='cement.jpg',bump='cement_n.jpg',strength=.68)
cedar=material('Cedar',tex='timber.jpg',bump='timber_n.jpg')
enamel=material('Ivory paint',tex='enamel.jpg',bump='enamel_n.jpg')
ink=material('Plaques',light=.56,tex='asanagi.png')
lightbox=material('Gate plaque',light=1.35,tex='asanagi.png')
def mat(name,c,met=0,r=.65,e=0):return material(name,c,met,r,e)
teal=mat('Aged teal','286062',.36,.38)
rust=mat('Oxide','8d5341',.28)
metal=mat('Galvanized zinc','9baab0',.61,.38)
black=mat('Tyres','151824')
slate=mat('Roof tiles','313a50',.24,.32)
night=mat('Night glass','16213a',.4,.13)
ivory=mat('Porcelain','f4e6d3',0,.32)
brick=mat('Clay','a45e42')
butter=mat('Paper lamp','ffb461',0,.53,3)
ice=mat('Cool white','b6e6ff',0,.47,2.8)
shoji=mat('Rice paper','f8ba70',0,.77,.69)
blue=mat('Television','77b6ff',0,.45,1.5)
gold=mat('Old copper','be915e',.55,.37)
green=[mat('Leaf '+str(i),v) for i,v in enumerate(['1d573e','719047','456837','306b52'])]
cloth=[mat('Linen '+str(i),c) for i,c in enumerate(['f0cc8c','f6ead8','457899','b44541','7c9e9e','192e4d','ba847d'])]
notice=material('Neighbourhood print',tex='residential.png',rough=.72,light=.23)
def label(x,y,z,w,h,rect,side=0):
 decal(notice,x,y,z,w,h,(rect[0],rect[1]*2,rect[2],rect[3]*2),side)

def rod(m,x,y,z,r,h,n=10):pipe(m,[(x,y,z),(x,y+h,z)],r,n)
def bulb(x,y,z,c=butter):
 rod(black,x,y-.08,z,.097,.18)
 rod(c,x,y-.165,z,.081,.135)
def plant(x,y,z,r,h):
 rod(random.choice([brick,ivory,teal]),x,y,z,r*.89,r*1.58,16)
 rod(brick,x,y+r*1.42,z,r,.17*r,16)
 rod(cedar,x,y+r*1.58,z,r*.82,.015)
 for k in range(19):
  a=k*2.4;l=h*(.36+.59*k/19);s=sin(a);c=cos(a)
  b=Vector((x,y+1.52*r,z));v=Vector((c,0,s));u=Vector((-s,0,c))
  pts=[]
  for j in range(5):
   t=j/4;mid=b+v*r*(2.42-k*.081)*t+Vector((0,l*(1.7*t-.89*t*t),0))
   for i in [-1,0,1]:pts.append(tuple(mid+u*r*.35*i*sin(pi*t)+Vector((0,abs(i)*r*.09,0))))
  faces=[(i,i+3,i+4,i+1) for i in range(12) if i%3!=2]
  geom(random.choice(green),pts,faces,smooth=True)
def fabric(x,y,z,w,h,m,fold=.042):
 vs=[];fs=[]
 for k in range(9):
  for j in range(33):
   a=j/32;b=k/8
   vs.append((x+fold*(sin(a*34+.39*b)+.4*sin(a*17))+b*b*.04,y-b*h+.016*b*sin(a*13),z+w*(a-.5)))
   i=len(vs)-1
   if k and j:fs.append((i-34,i-33,i,i-1))
 geom(m,vs,fs,smooth=True)
def plate(x,y,z,w,h,rect,side=-1,m=ink):
 decal(m,x,y,z,w,h,tuple(k*2 for k in rect),side)
def number(i,x,y,z):
 box(teal,x,y,z,.038,.204,.438,.009)
 plate(x-.021,y,z,.404,.185,(i%3*340,256+i//3*160,340,160))
def line(x,y,z,d,m=metal,r=.019):pipe(m,[(x,y,z-d/2),(x,y,z+d/2)],r)
def wheel(x,y,z,r):
 def rim(rad,t,m):pipe(m,[(x,y+rad*sin(i*pi/16),z+rad*cos(i*pi/16)) for i in range(32)],t,6,True)
 rim(r,.026,black);rim(r-.029,.009,metal)
 for k in range(12):
  a=k*pi/12;dy=(r-.032)*sin(a);dz=(r-.032)*cos(a)
  pipe(metal,[(x,y-dy,z-dz),(x,y+dy,z+dz)],.0028,4)
def bike(x,z,m):
 for t in [-.55,.55]:
  wheel(x,.36,z+t,.335)
  pipe(metal,[(x-.072,.36,z+t),(x+.072,.36,z+t)],.031,12)
  pipe(m,[(x,.36+.365*sin(k*pi/16),z+t+.365*cos(k*pi/16)) for k in range(2,15)],.02,7)
 pipe(metal,[(x,.36,z-.55),(x,.91,z-.35),(x,1.046,z-.39)],.025)
 pipe(metal,[(x,.88,z-.367),(x,.78,z-.646)],.012)
 pipe(black,[(x,.37,z+.55),(x+.123,.058,z+.422),(x+.152,.058,z+.422)],.012)
 for q in [-1,1]:
  pipe(black,[(x+q*.158,1.071,z-.347),(x+q*.279,1.091,z-.319)],.021)
  pipe(metal,[(x,.378,z+.1),(x+q*.078,.378,z+.1),(x+q*.078,.378+.134*q,z+.1)],.011)
  box(black,x+q*.125,.378+.134*q,z+.1,.098,.036,.064)
 pipe(metal,[(x+.056,.378+.094*sin(k*pi/12),z+.1+.094*cos(k*pi/12)) for k in range(24)],.01,6,True)
 for q in [-1,1]:pipe(black,[(x+.056,.378+q*.094,z+.1),(x+.056,.36+q*.035,z+.55)],.006)
 for path in [[(-.55,.36),(.1,.38),(.55,.36),(.24,.86),(-.36,.92),(-.55,.36)],[(-.35,.92),(.1,.38),(.26,.96)]]:
  pipe(m,[(x,y,z+t) for t,y in path],.021)
 box(black,x,.99,z+.27,.192,.069,.25,.024)
 pipe(metal,[(x-.27,1.09,z-.32),(x,1.046,z-.39),(x+.27,1.09,z-.32)],.017)
 for h in [.78,.83,.89,.94,1.01]:
  pipe(black,[(x+a*.16,h,z-.655+b*.13) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]],.008,5,True)
 for a in [-1,1]:
  for b in [-1,1]:rod(black,x+a*.16,.78,z-.655+b*.13,.009,.23)
# Quiet street: timber row houses with glazed tiled eaves, light wells and gardens.
assembly('Sakuragaoka')
for side,centres in [(-1,[-5.5,.95,7.4,13.85,20.3]),(1,[14.22,20.67])]:
 for j,z in enumerate(centres):
  # The first bay on the east must leave the apartment directory visible.
  compact=side==1 and j==0
  if compact:
   assembly('SakuragaokaEntrance')
   bay=collection
  x=side*(4.43+random.random()*.48)
  def face(m,q,y,t,w,h,d):box(m,x+side*q,y,z+t,w,h,d)
  face(wall if j%2 else cedar,2.01,3.17,0,4,6.33,6.29)
  for y in [2.52,5.83]:
   face(slate,-.345,y,0,.89,.133,6.39)
   face(metal,-.795,y-.046,0,.044,.109,6.43)
   for k in range(36):
    pipe(slate,[(x,y+.208,z-3.1+k*.177),(x-side*.77,y+.061,z-3.1+k*.177)],.062,7)
  face(teal,-.07,1.13,-1.91,.154,2.26,1.112)
  for k in range(10):face(cedar,-.17,1.14,-2.38+k*.104,.045,2.18,.043)
  face(gold,-.216,1.08,-1.53,.075,.37,.024)
  bulb(x-side*.38,2.26,z-1.95)
  for y,t in [(1.52,1.09),(4.49,-1.52),(4.49,1.44)]:
   face(black,-.044,y,t,.102,1.59,2.24)
   face(random.choice([shoji,shoji,night,night]),-.11,y,t,.03,1.46,2.122)
   for k in range(9):face(cedar,-.143,y,t-.99+k*.247,.03,1.51,.028)
   for h in [-.37,.37]:face(cedar,-.14,y+h,t,.04,.032,2.19)
   face(slate,-.148,y-.796,t,.272,.061,2.32)
  rod(metal,x-side*.28,0,z+2.87,.057,6)
  for t in [-2.82,-.78,2.79]:face(wall,-1.28,.677,t,.338,1.35,.333)
  for k in range(9):
   for row in range(4):face(wall,-1.28,.134+.234*row,-.41+k*.36,.24,.226,.351)
   for r in [-1,1]:face(cedar,-1.28,1.27,-.41+k*.36+r*.076,.076,.62,.079)
  face(slate,-1.28,.973,1.01,.345,.076,3.71)
  face(teal,-1.3,1.19,-.77,.428,.31,.446)
  face(black,-1.531,1.24,-.77,.014,.043,.31)
  # Mail flap, address plaque, ceramic bell and recessed entry steps.
  face(metal,-1.547,1.277,-.77,.053,.016,.372)
  face(black,-1.521,1.116,-.661,.022,.041,.043)
  face(slate,-1.47,.87,-.78,.058,.233,.285)
  label(x-side*1.503,.87,z-.78,.255,.202,((j+(5 if side>0 else 0))*288,512,288,256),-side)
  face(metal,-1.463,.612,-.779,.042,.143,.088)
  face(butter,-1.493,.629,-.779,.021,.023,.028)
  face(slate,-.54,.093,-1.87,.954,.186,1.41)
  for k in range(7):face(tiles,-.54,.193,-2.466+k*.2,.95,.018,.196)
  for k in (-1,1):
   face(black,-.215,1.19,-1.91+k*.582,.106,2.38,.095)
   face(metal,-.164,1.635,2.829*k,.015,.21,.144)
  for t in [-2.82,-.78,2.79]:face(slate,-1.28,1.371,t,.397,.057,.393)
  for h in [.34,1.81,3.16,4.819,5.61]:
   rod(black,x-side*.28,h,z+2.87,.066,.054)
   face(metal,-.148,h+.027,2.87,.27,.033,.038)
  for k in range(3):
   face(slate,-1.421,.37+k*.234,1.02,.048,.16,.326)
   for t in [-.071,.071]:face(black,-1.449,.37+k*.234,1.02+t,.008,.112,.087)
  if compact:assembly('KerbPot')
  plant(side*2.78,.06,z-.65,.155,.78)
  if compact:collection=bay
  for k in range(5):plant(x-side*.73,.1,z+.52*k,.23,1.52+random.random())
  if j%2==1:bike(side*2.68,z+1.49,teal if side==1 else rust)
  face(wall,0,1.2,3.128,3,2.4,.14)
  if compact:
   # Remap this frontage only. Keep the rear party wall and the plant by the kerb.
   for (col,material_id,bevel),(pts,_,_,_) in parts.items():
    if col==bay:
     for k,(a,b,c) in enumerate(pts):
      pts[k]=(a,-17.42+(17.42+b)*.648,c)
   assembly('Sakuragaoka')
# Service poles, porcelain insulators, street lamps, suspended cables.
for z in [-6,6.1,18.2]:
 x=-2.53
 rod(wall,x,0,z,.125,9,16)
 for h in [1.12,1.32,1.52,2.98,5.94,7.35,8.14]:rod(black,x,h,z,.135,.091)
 for h in [6.1,8.46]:
  box(metal,x,h,z,2.24,.064,.077)
  for k in [-1,0,1]:rod(ivory,x+k*.84,h,z,.058,.169)
 rod(slate,x+.29,5.27,z,.221,.713,14)
 pipe(teal,[(x,3.79,z),(x+.3,4.04,z),(x+1.16,4.04,z)],.036)
 box(teal,x+1.14,4.026,z,.8,.124,.29)
 box(ice,x+1.14,3.95,z,.68,.052,.23)
 plate(x+.009,1.96,z+.139,.408,.191,(0,576,512,224),0)
 for k in range(6):
  pipe(black,[(x+(k%3-1)*.84,6.28+(k//3)*2.36-(.38+.09*k)*sin(pi*j/14),z+j*12.1/14) for j in range(15)],.012,5)
for s in [-1,1]:
 for k in range(65):
  z=-8.5+k*.5
  box(wall,s*2.996,.027,z,.57,.061,.493)
  box(slate,s*2.653,.004,z,.117,.009,.494)
  if k%5==0:
   for j in range(9):box(metal,s*2.653,.011,z-.208+j*.051,.114,.011,.016)
for z in [13.17,21.47]:
 rod(black,.39,0,z,.381,.008,40)
 for k in range(6):pipe(metal,[(.39+(.33-.048*k)*sin(j*pi/16),.009,z+(.33-.048*k)*cos(j*pi/16)) for j in range(32)],.005,5,True)
# The 203 interior is loaded separately with its playable furniture.
assembly('FacadeRails')
rails=collection
assembly('Drying')
drying=collection
assembly('Asanagi')
apartments=collection
for floor in range(2):
 y=floor*2.5
 for j,z in enumerate([4.4,-.6,-5.6]):
  i=floor*3+j
  def room(m,x,h,t,w,b,d,r=0):box(m,x,y+h,z+t,w,b,d,r)
  room(wall,4.43,-.08,0,6.39,.16,5)
  room(teal,1.236,-.085,0,.084,.165,5)
  room(wall,2.999,1.24,2.381,.32,2.48,.19)
  if i!=5:
   # Window glass is tinted and made transparent in the glTF loader.
   if i==0: pane=mat('ThinGlass','98c5fa',.14,.17)
   room(pane,3.006,1.352,-.96,.007,1.339,2.098)
   room(wall,5.33,1.287,2.479,4.72,2.56,.103)
   room(wall,7.64,1.287,0,.123,2.56,5)
   room(cedar,5.36,.013,0,4.56,.027,4.95)
   room(enamel,3.055,1.28,1.308,.143,2.56,2.33)
   room(tiles,3.055,1.29,-2.255,.15,2.58,.46)
   room(wall,3.054,2.266,-.936,.146,.509,2.22)
   room(teal if i%2 else slate,2.946,1.064,1.393,.091,2.126,.933,.009)
   for t in [.89,1.896]:room(metal,2.91,1.08,t,.145,2.166,.053)
   room(metal,2.872,1.024,1.069,.061,.211,.064)
   room(gold,2.801,1.035,1.117,.105,.037,.16)
   room(black,2.887,1.544,1.382,.042,.036,.036)
   room(rust,2.863,.724,1.421,.086,.118,.395)
   room(black,2.818,.744,1.421,.012,.031,.337)
   for t in [-2.024,-.969,.104]:room(metal,2.953,1.056,t,.122,2.12,.057)
   for h in [.07,.686,2.036]:room(metal,2.941,h,-.966,.153,.057,2.18)
   room(cedar,3.094,.309,-.961,.202,.583,2.18)
   room(cedar,5.25,2.43,-.94,4.49,.11,2.21)
   for q in [-1,1]:
    w=[.44,.24,.92,.25,.39][i]
    fabric(3.168,y+2.066,z-.953+q*(1.041-w*.5),w,1.532,cloth[[6,1,5,4,0][i]])
   # Five different silhouettes inside the lit windows.
   room(shoji,7.52,1.42,-1.16,.043,1.65,1.74)
   rod(black,4.35,y+1.91,z-.89,.013,.49)
   rod(cloth[i],4.35,y+1.857,z-.89,.282,.17,22)
   rod(butter if i!=2 else blue,4.35,y+1.79,z-.89,.119,.081)
   if i==0: # low family dining table
    room(cedar,4.16,.78,-.89,1.36,.098,1.67)
    for t in [-1.43,-.69]:
     rod(ivory,3.81,y+.831,z+t,.144,.074,16)
     rod(teal,4.17,y+.831,z+t,.055,.146)
    rod(rust,4,y+.831,z-1.07,.082,.261);plant(4,y+.832,z-.32,.067,.33)
   elif i==1: # books and a blue television
    room(cedar,4.3,.566,-1.1,.634,1.112,1.77)
    room(black,4.28,1.433,-1.09,.114,.724,1.214)
    room(blue,4.217,1.433,-1.09,.015,.668,1.155)
    for k in range(5):room(cloth[k],3.979,.844,-1.61+.069*k,.246,.39,.06)
   elif i==2: # unmade bed behind drawn curtains
    for k,m in enumerate([cedar,ivory,cloth[4]]):room(m,4.34,.343+k*.222,-.98,1.47,.24,2.07,.06)
    room(cloth[1],4.42,.957,-1.65,.784,.17,.48,.055)
   elif i==3: # study
    room(cedar,4.14,.79,-1.04,1.048,.083,1.81)
    pipe(teal,[(4.32,y+.82,z-1.47),(4.32,y+1.39,z-1.48),(4.08,y+1.54,z-1.23)],.021)
    rod(green[0],4.08,y+1.45,z-1.23,.142,.141);rod(butter,4.08,y+1.421,z-1.23,.106,.031)
    for k in range(13):room(random.choice(cloth),4.391,.981,-.963+.041*k,.202,.272+random.random()*.121,.037)
    for k in range(4):room(cloth[k],3.911,.858+k*.052,-.82,.231,.048,.336)
   else:
    room(cedar,4.09,.81,-.942,1.21,.127,1.965)
    for k in range(5):plant(3.78,y+.881,z-1.82+k*.411,.099,.51+random.random()*.39)
   # water meters, bell and rain shelter
   room(metal,2.864,1.416,.513,.182,.26,.152,.016)
   room(black,2.766,1.457,.513,.02,.086,.088)
   room(butter,2.753,1.36,.513,.01,.023,.023)
   room(black,2.897,2.234,1.42,.222,.115,.496)
   room(ice if i%2 else butter,2.769,2.227,1.42,.049,.09,.388)
   room(cedar,2.598,.021,1.397,.535,.027,.88)
   for t in [.41,.576]:
    room(black,2.625,.04,t,.293,.029,.132,.014)
    room(cloth[i],2.688,.086,t,.174,.075,.131,.034)
   for h in [.248,1.061,1.874]:
    rod(metal,2.884,y+h,z+1.864,.017,.118)
    room(metal,2.896,h+.055,1.834,.02,.082,.065)
   # Escutcheon, cylinder, letter slot hood and viewer.
   for h,r,m in [(1.544,.029,gold),(1.544,.017,night),(.922,.032,metal)]:
    pipe(m,[(2.89,y+h,z+(1.382 if h>1 else 1.07)),(2.851 if m!=night else 2.846,y+h,z+(1.382 if h>1 else 1.07))],r,16)
   room(black,2.848,.919,1.07,.009,.032,.006)
   room(metal,2.801,.78,1.421,.049,.011,.393)
   for k in range(5):room(black,2.767,1.394-k*.009,.513,.018,.004,.066)
   for sign in [-1,1]:
    room(metal,2.816,.722,1.421+sign*.181,.016,.015,.01)
   for k in range(19):room(slate,2.598,.036,1.001+k*.044,.509,.003,.011)
   number(i,2.944,y+1.74,z+.555)
  else:
   for t in [-.326,1.63]:room(metal,2.944,.838,t,.113,1.676,.062)
   room(metal,2.942,1.653,.65,.14,.084,2.02)
   room(butter,2.906,1.741,.65,.086,.061,1.12)
   number(i,2.89,y+1.26,z+1.931)
   room(black,2.865,.771,1.931,.089,.354,.169)
   room(butter,2.813,.803,1.931,.026,.073,.078)
  if floor:
   for k in range(10):
    room(slate,1.426,.003,-2.25+.5*k,.126,.006,.492)
    for r in range(5):room(metal,1.426,.008,-2.45+.5*k+.099*r,.118,.006,.017)
   for k in range(4):
    room(metal,2.911,.059,-1.875+k*1.25,.067,.108,1.244)
    room(black,2.103,.0015,-1.25+k*1.25,1.19,.003,.004)
   collection=rails
   for k in range(20):room(teal,1.28,.511,-2.39+k*.25,.028,1.027,.028)
   for h in [.086,.923,1.039]:room(teal,1.28,h,0,.078,.057,5)
   room(gold,1.28,1.076,0,.085,.026,5)
   collection=apartments
   if j==0:
    line(1.557,4.48,z,3.89)
    for t in [-1.74,1.74]:pipe(teal,[(1.29,3.4,z+t),(1.29,4.481,z+t),(1.574,4.481,z+t)],.024)
    for k in range(5):
     t=z-1.39+k*.571
     collection=drying
     fabric(1.545,4.489,t,.502,.69+(k%3)*.165,cloth[[1,2,4,0,5][k]])
     collection=apartments
     for s in [-1,1]:
      for q in [-1,1]:box(cloth[k],1.557+.022*q,4.495,t+s*.161,.013,.108,.023)
      line(1.557,4.518,t+s*.161,.037,metal,.011)
   if j==1:
    for k in range(4):plant(1.568,2.51,z-.45+k*.479,.132,.48+k*.112)
  else:
   for t in [-2.24,2.21]:room(teal,1.314,1.202,t,.083,2.41,.088)
   if j==0:
    for k in range(3):bike(1.67+k*.474,z-1.21,cloth[k+2])
    plate(1.253,1.66,z-2.23,.71,.298,(0,800,512,224))
   elif j==1:
    room(enamel,1.76,.611,-.22,.794,1.189,.792,.019)
    room(black,1.345,.925,-.21,.059,.141,.633)
    for k in range(3):plant(1.502,.037,z+.62+k*.46,.17,.545)
   else:
    for k in range(3):room(teal,1.69,.28,1.52-.697*k,.724,.54,.602,.021)
  # Weatherproof electricity meter, conduits, outlet and cable clips
  room(enamel,2.831,1.78,2.201,.188,.37,.28,.017)
  room(black,2.724,1.804,2.201,.032,.104,.194)
  label(2.703,y+1.804,z+2.201,.178,.094,(i*336,768,336,256),-1)
  for h in [1.631,1.929]:
   for t in [2.096,2.306]:room(metal,2.734,h,t,.02,.014,.014)
  for t in [2.117,2.231]:rod(metal,2.816,y+1.566,z+t,.023,.083)
  room(teal,2.701,1.661,2.25,.009,.031,.067)
  for k in range(2):
   t=z+2.117+.114*k
   pipe(black,[(2.816,y+1.64,t),(2.816,y+1.467,t),(2.842,y+1.413,t-.087),(2.857,y+1.397,t-.156),(2.863,y+1.491,t-.265),(2.874,y+2.293,t-.266)],.014,7)
  rod(metal,2.826,y,z+2.337,.052,2.53)
  for h in [.37,1.88]:rod(teal,2.826,y+h,z+2.337,.065,.047)
# Airy, painted-steel stair with anti-slip nosings. Rise 125mm, run 245mm.
assembly('Stair')
for k in range(20):
 h=(k+1)*.125;z=11.8-(k+.5)*.245
 box(teal,2.095,h-.071,z,1.665,.097,.245)
 box(slate,2.095,h-.015,z,1.654,.03,.242)
 box(ivory,2.095,h-.013,z+.097,1.652,.032,.028)
 for j in range(3):box(metal,2.095,h-.002,z+.056-j*.029,1.66,.006,.009)
 for x in [1.294,2.891]:
  rod(teal,x,h-.08,z,.022,1.083)
  rod(metal,x,h+.939,z,.035,.043)
  box(metal,x,h+.008,z,.115,.016,.134,.004)
  for q in [-1,1]:rod(gold,x+q*.039,h+.016,z+.042,.01,.009,6)
 for x in [1.405,2.784]:
  for q in [-1,1]:rod(black,x,h+.002,z+q*.062,.009,.003,10)
 box(black,2.095,h-.08,z+.123,1.334,.012,.004)
for x in [1.294,2.891]:
 for h,m,r in [(-.106,teal,.084),(.51,teal,.019),(.979,teal,.044),(1.012,gold,.026)]:
  pipe(m,[(x,h+.055,11.8),(x,h+2.555,6.9)],r)
 for t in [7,8.96,11.77]:
  box(teal,x,.054,t,.225,.073,.219,.006)
  for a in [-1,1]:
   for b in [-1,1]:rod(metal,x+.083*a,.09,t+.079*b,.017,.019,6)
 pipe(teal,[(x,.135,7),(x,.763,8.96)],.029)
 pipe(teal,[(x,.135,8.96),(x,1.78,7)],.029)
 rod(teal,x,.024,11.77,.063,1.101)
 rod(ice,x,1.02,11.77,.066,.135)
 for z in [7,8.96]:rod(teal,x,.01,z,.063,(11.8-z)*.51)
box(teal,2.092,4.679,7.036,1.972,.671,.146,.024)
plate(2.092,4.689,7.114,1.887,.544,(0,0,1024,256),0,lightbox)
box(ice,2.103,4.331,7.036,1.614,.042,.078)
for x in [1.29,2.9]:rod(teal,x,2.51,7,.033,2.33)
# Entrance wall, tiled service core, post boxes and bulletin board.
box(tiles,5.274,2.622,6.991,4.59,5.244,.179)
box(wall,4.472,2.261,8.032,2.843,4.522,2.02)
box(slate,4.479,4.544,8.023,3.181,.145,2.596)
for i in range(6):
 x=3.982+i%3*.599;y=1.022+i//3*.371
 box(teal,x,y,11.245,.585,.36,.214,.012)
 box(metal,x,y+.04,11.36,.572,.046,.029)
 box(black,x,y+.085,11.357,.482,.04,.016)
 plate(x-.127,y-.065,11.357,.187,.079,(i%3*340,256+i//3*160,340,160),0)
 for depth,r,m in [(.373,.041,metal),(.384,.034,black),(.397,.025,gold)]:
  pipe(m,[(x+.187,y-.069,11+depth-.022),(x+.187,y-.069,11+depth)],r,20)
 box(black,x+.187,y-.062,11.398,.006,.021,.003)
 box(slate,x,y-.151,11.353,.544,.006,.012)
box(cedar,4.56,2.086,11.22,2.071,1.06,.087)
for h in [1.589,2.588]:box(metal,4.56,h,11.272,2.084,.043,.047)
for i in range(3):
 x=3.944+i*.615
 plate(x,2.315,11.268,.578,.4,((i%2)*512,576+224*(i//2),512,224),0)
 label(x,1.868,11.269,.57,.419,(i*672,0,672,512))
 for q in [-1,1]:
  for h in [2.49,2.052]:
   pipe(rust,[(x+q*.255,h,11.265),(x+q*.255,h,11.285)],.012,8)
for z in [9.286,10.069,10.831]:plant(3.31,.036,z,.19,.768)
box(tiles,4.576,2.103,10.088,2.111,4.2,2.16)
for j in range(3):plant(3.82+j*.553,.038,11.603,.18,.46+j*.116)
box(teal,4.586,3.019,11.211,2.114,.724,.112)
plate(4.586,3.019,11.271,2.05,.666,(0,0,1024,256),0,lightbox)
box(butter,4.586,3.531,11.341,1.88,.065,.117)
# Low service partition and roof.
assembly('Porch')
box(teal,2.722,2.526,-3.64,.337,.038,.644)
for z in [-3.479,-3.758]:
 box(cloth[6],2.713,2.568,z,.31,.049,.149,.019)
 box(cloth[3],2.771,2.612,z,.177,.086,.148,.034)
rod(teal,1.563,2.503,-3.626,.128,.239,18)
pipe(teal,[(1.561,2.614,-3.671),(1.561,2.799,-3.951),(1.561,2.841,-3.988)],.029)
ring(gold,1.561,2.78,-3.616,.115,.014,16)
for h in [2.536,2.715]:
 pipe(metal,[(1.563+.128*cos(a*pi/12),h,-3.626+.128*sin(a*pi/12)) for a in range(24)],.004,5,True)
rod(black,1.563,2.742,-3.626,.076,.004,24)
pipe(gold,[(1.561,2.83,-3.975),(1.561,2.858,-4.014)],.046,16)
# Exterior service run with aged copper collars and a wall box.
for j in range(3):
 x=1.25+j*.117
 line(x,5.331,-.598,14.89,metal if j else teal,.033)
 for k in range(14):line(x,5.331,-7.28+k*1.014,.048,black,.041)
line(2.775,4.937,-.083,13.75,metal,.019)
for j in range(5):
 box(teal,2.885,4.868,6.252-j*2.505,.22,.248,.147)
assembly('Partition')
box(teal,2.104,2.789,-3.101,1.646,.577,.082)
box(ivory,2.104,3.083,-3.101,1.65,.031,.099)
for k in range(10):box(slate,1.39+k*.155,2.82,-3.054,.063,.245,.014)
assembly('Roofscape')
# Shared skylight well above the tallest bookcase in 203.
for l,r,b,f in [(0.907,5.54,-8.475,7.255),(7.21,7.897,-8.475,7.255),(5.54,7.21,-8.475,-7.96),(5.54,7.21,-6.58,7.255)]:
 box(slate,(l+r)/2,5.512,(b+f)/2,r-l,0.181,f-b)
for x in [5.5,7.25]:box(metal,x,5.62,-7.27,.082,.09,1.54,.009)
for z in [-8,-6.54]:box(metal,6.375,5.62,z,1.72,.09,.082,.009)
box(metal,1.034,5.393,-.61,.136,.155,15.743)
for z in [5.41,.58,-4.69]:
 box(teal,2.102,5.332,z,1.181,.108,.241)
 box(ice,2.102,5.268,z,1.123,.041,.21)
# Street-facing wall washes and low retaining walls by the stair.
for z in [12.52,15.56,21.86]:
 box(black,-2.923,1.42,z,.161,.46,.18)
 box(butter,-2.828,1.42,z,.039,.37,.14)
emit()
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Asanagi.blend'))
bpy.ops.export_scene.gltf(filepath=str(here/'Asanagi.glb'),export_format='GLB',export_apply=True)
