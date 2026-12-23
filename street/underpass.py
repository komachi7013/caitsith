"""Tsukimi, 03:00. Shared +Y up coordinates, street level at y=0."""
from pathlib import Path
exec((Path(__file__).resolve().parents[1]/'primitives.py').read_text())
tar=None
tiles=material('Crazed tile',tex='tile.jpg',bump='tile_n.jpg')
wall=material('Runoff concrete',tex='soot.jpg',bump='cement_n.jpg',rough=.68,strength=.83)
beam=material('Weathered steel',tex='patina.jpg',bump='patina_n.jpg',metal=.38,rough=.38)
timber=material('Packing pine',tex='timber.jpg',bump='timber_n.jpg')
road=material('Bitumen',tex='tar.jpg',rough=.64)
sign=material('Road enamel',tex='viaduct.jpg',light=.32)
lit=material('Old neon',tex='viaduct.jpg',light=3.4)
iron=material('Drain iron','272f39',.44,.41)
zinc=material('Zinc','899396',.62,.34)
rust=material('Tarnished copper','884731',.37,.47)
seam=material('Pitch','10151d')
oil=material('Blue black','192330',.19,.31)
saffron=material('Ochre','dca244')
ivory=material('Markings','cdc3a1')
gold=material('Sodium vapor','ffac50',light=5)
fluor=material('Striplight','b0e7ff',light=4)
hot=material('Stop','ff3c1f',light=4)
def post(m,x,y,z,r,h,n=10):pipe(m,[(x,y,z),(x,y+h,z)],r,n)
def plate(m,x,y,z,w,h,i,s=0):
 rect=(0,i*512,1024,512) if i<4 else (1024+256*(i-4),0,256,2048) if i<6 else (1536,0,512,512)
 box(iron,x,y,z,.037 if s else w+.02,h+.02,w+.02 if s else .037)
 decal(m,x+s*.021,y,z if s else z+.021,w,h,rect,s)
def bolt(x,y,z,s=1,r=.027):
 pipe(zinc,[(x,y,z),(x,y,z+.029*s)],r,6)
def girder(x,y,z,w,h,d):
 box(beam,x,y,z,w,h,.058)
 for v in [-1,1]:box(beam,x,y+v*h*.5,z,w,.052,d)
assembly('Viaduct')
box(wall,0,4.32,2.75,22,.32,3.66)
for j in range(19):
 x=j*1.2-10.8
 box(beam,x,3.931,2.75,.075,.45,3.24)
 box(beam,x,3.73,2.75,.19,.05,3.24)
 for a,b in [(1.26,2.75),(2.75,4.24)]:
  for s in [-1,1]:
   pipe(beam,[(x,3.69,a if s>0 else b),(x+1.2,3.69,b if s>0 else a)],.045,5)
for z,s in [(4.28,1),(1.22,-1)]:
 girder(0,3.69,z,22,.94,.39)
 for j in range(-12,13):
  x=j*.88
  box(beam,x,3.69,z,.051,.91,.31)
  if j%3:continue
  box(beam,x,3.69,z+s*.045,.51,.85,.033)
  for k in [-2,-1,1,2]:
   for v in range(6):bolt(x+k*.096,3.35+v*.133,z+s*.061,s)
 for v in range(3):box(iron,0,4.58+v*.335,z,22,.045,.044)
 for j in range(-9,10):box(beam,j*1.2,4.89,z,.054,.89,.057)
 for X in [-8.1,-2.155,2.155,8.1]:
  box(wall,X,1.49,z,.58,2.98,.65,.038)
  box(wall,X,.206,z,.68,.412,.764,.035)
  box(wall,X,2.92,z,.87,.32,.794,.048)
  box(iron,X,3.136,z,.54,.138,.49)
  for j in range(5):
   for u in [-.178,.178]:
    bolt(X+u,.57+j*.49,z+s*.323,s,.019)
  for h in [.45,1.59,2.58]:box(iron,X,h,z,.59,.014,.664)
  if s>0:
   plate(sign,X,.92,z+.345,.541,.33,6)
   plate(sign,X,1.94,z+.345,.54,.21,1 if X<0 else 2)
  for v in [-1,1]:
   pipe(beam,[(X,2.36,z),(X+v*.88,3.23,z)],.092,4)
   box(beam,X+v*.278,2.401,z,.086,.314,.306)
 for x in [-2.53,2.53]:
  pipe(rust,[(x,4.42,z+s*.23),(x,4.29,z+s*.41),(x,4.14,z+s*.48),(x,.42,z+s*.48),(x,.17,z+s*.57),(x,.11,z+s*.76)],.083,14)
  for j in range(6):post(zinc,x,.48+j*.69,z+s*.48,.094,.063)
for z in [1.76,2.27,3.26,3.74]:girder(0,3.97,z,22,.36,.22)
for j in range(4):
 y=3.43-.067*j
 pipe(rust if j==0 else iron,[(-10,y,1.46+j*.07),(10,y,1.46+j*.07)],.047)
# Keep clearance above the crossing train and its overhead contact wire.
# Support piers have a continuous vertical shaft below the reinforced cap.
lift=2.28
for (group,mat,r),(verts,faces,uv,flags) in parts.items():
 if group.name=='Viaduct':
  for idx,(x,z,y) in enumerate(verts):
   if y>2.08:verts[idx]=(x,z,y+lift)
for X in [-8.1,-2.155,2.155,8.1]:
 for z in [1.22,4.28]:
  for y in [2.48,3.21,4.07]:
   box(iron,X,y,z,.59,.014,.665)
   for u in [-.17,.17]:bolt(X+u,y+.22,z+.32)
  for y in [2.63,3.37,4.11]:post(zinc,X+(.375 if X>0 else -.375),y,z+(.48 if z>2 else -.48),.094,.063)
for z in [1.22,4.28]:
 girder(0,3.694,z,4.31,.73,.316)
 for x in [-1.88,-1.39,-.94,-.45,0,.45,.94,1.39,1.88]:
  box(beam,x,3.694,z,.043,.709,.29)
  for y in [3.45,3.69,3.93]:bolt(x+.112,y,z+.028)
 for x in [-1.98,-.66,.66,1.98]:
  box(beam,x,4.795,z,.098,1.45,.178)
 for j in range(3):
  for v in [-1,1]:
   pipe(beam,[(-1.98+j*1.32,4.77+v*.694,z+v*.044),(-.66+j*1.32,4.77-v*.694,z+v*.044)],.067,4)
for x in [-1.72,1.72]:
 box(beam,x,3.618,2.75,.111,.145,3.16)
 for j in range(3):pipe(zinc,[(x+j*.075,3.446,1.22),(x+j*.075,3.446,4.28)],.028)
for x in [0]:
 for s in [-1,1]:post(iron,x+s*.63,3.067,2.67,.022,2.94)
 box(iron,x,3.12,2.67,1.74,.136,.279,.023)
 for z in [2.61,2.73]:pipe(gold,[(x-.785,3.036,z),(x+.785,3.036,z)],.035)
 for k in range(11):box(iron,x-.762+k*.152,3.002,2.67,.012,.016,.284)
plate(sign,0,3.694,4.46,2.39,.56,0)
box(iron,0,4.042,4.56,2.44,.066,.26)
box(fluor,0,4.001,4.599,2.21,.025,.066)
for x in [-1.6,1.6]:plate(sign,x,3.696,4.46,.544,.544,6)
# Raised carriageway and crash barriers
box(road,0,4.51+lift,2.75,22,.064,3.38)
for x in range(-10,11,2):box(ivory,x,4.545+lift,2.75,1.05,.007,.067)
assembly('Embankment')
box(wall,-7.6,-1.591,-.84,10.29,3.16,24.26)
box(wall,1.41,-1.667,-.84,2.16,3.1,24.26)
box(wall,-3.46,1.08,5.56,1.9,2.2,11.14)
for j in range(12):
 z=j*.947+.45
 box(wall,-2.495,1.09,z,.041,2.16,.927)
 box(iron,-2.47,1.03,z,.051,.013,.927)
 for h in [.37,1.52]:
  for a in [-.23,.23]:pipe(iron,[(-2.484,h,z+a),(-2.461,h,z+a)],.017,8)
for z in [1.86,2.984,5.41,6.9,8.2,9.73]:
 box(beam,-2.421,1.56,z,.115,3.16,.118)
box(iron,-2.428,2.19,5.58,.122,.082,11.16)
for j in range(3):
 pipe(iron,[(-2.43,2.4+j*.273,.34),(-2.43,2.4+j*.273,11.11)],.016)
for z,d in [(3.71,5.88),(-8.49,9.22)]:
 box(wall,2.441,.347,z,.201,.708,d)
 for j in range(1+int(d*5)):
  post(iron,2.439,.666,z-d/2+j*.2,.017,1.02,6)
 for h in [.78,1.58,1.697]:box(beam,2.44,h,z,.066,.049,d)
for x in [-1.884,1.884]:
 for z in [1.78,3.72]:
  box(iron,x,2.83,z,.108,.567,.142)
  box(fluor,x+(.062 if x<0 else -.062),2.83,z,.026,.47,.108)
assembly('ServiceLane')
box(road,0,-.085,-3,5,.17,20)
for s in [-1,1]:
 for j in range(20):
  z=6.5-j
  box(wall,s*2.35,.067,z,.21,.134,.991,.011)
  box(iron,s*2.127,.004,z,.209,.008,.98)
  for k in range(10):box(seam,s*2.127,.01,z-.45+k*.1,.16,.008,.048)
 for z in [5.53,-.12,-5.47,-11.54]:
  x=s*1.08
  box(iron,x,.005,z,.32,.011,.614,.004)
  for j in range(11):box(seam,x,.013,z-.25+j*.05,.26,.008,.027)
for X,Z in [(-.52,5.16),(.326,-1.053),(-.42,-6.37),(.74,-11.71)]:
 post(iron,X,0,Z,.339,.012,48)
 for r in [.316,.281,.107]:hoop=[(X+r*cos(a*pi/22),.012,Z+r*sin(a*pi/22)) for a in range(44)];pipe(zinc,hoop,.005,5,True)
 for j in range(24):
  a=j*pi/12
  pipe(seam,[(X+r*cos(a),.015,Z+r*sin(a)) for r in [.144,.246]],.008,4)
for z in [5.24,2.42,-.89,-3.74,-6.32,-10.85]:
 for s in [-1,1]:
  for j in range(5):box(ivory,s*.94,.003,z+j*.108,.045,.006,.093)
# Abandoned loading dock, corrugated shutters and inspection doors
assembly('Freight')
for s,x,z,d,h in [(1,-1.54,-2.475,6.67,7.8),(-1,1.46,-1.53,4.68,3.94),(1,-2.38,-9.47,7.32,6.15),(-1,2.39,-8.48,9.22,3.2)]:
 box(wall,x-s*.335,h/2,z,.67,h,d)
 box(tiles,x+s*.028,.29,z,.082,.58,d)
 for j in range(int(d/1.42)):
  Z=z-d/2+.71+j*1.42
  box(iron,x+s*.032,h-.9,Z,.086,1.24,1.32)
  for k in [-1,0,1]:
   box(gold if random.random()<.12 else oil,x+s*.085,h-.89,Z+k*.424,.026,1.11,.394)
  box(zinc,x+s*.113,h-1.53,Z,.27,.072,1.42)
 for z0 in [z-d*.428,z+d*.428]:
  post(rust,x+s*.115,.06,z0,.059,h-.23)
  for j in range(6):post(zinc,x+s*.115,.32+.54*j,z0,.071,.049)
 for y in [.59,2.62]:box(iron,x+s*.029,y,z,.076,.052,d)
for z in [-1.01,-4.03,-7.97,-11.12]:
 x=-1.454 if z>-5 else -2.296
 box(oil,x,1.31,z,.07,2.62,2.79)
 for j in range(34):box(beam,x+.042,.055+j*.074,z,.055,.053,2.68)
 for a in [-1,1]:
  box(iron,x+.09,1.29,z+a*1.354,.122,2.59,.068)
  box(zinc,x+.15,.82,z+a*.34,.041,.052,.27)
 box(beam,x+.09,2.67,z,.446,.275,2.89,.023)
 plate(sign,x+.086,1.6,z,1.12,.301,3,1)
for z in [-.39,-1.91,-5.37,-8.64,-10.616]:
 x=1.337 if z>-4 else 2.268
 box(beam,x,1.386,z,.188,1.794,1.11,.026)
 box(iron,x-.096,1.473,z,.027,1.33,.933)
 for j in range(15):box(zinc,x-.124,.899+j*.081,z,.078,.041,.877)
 plate(sign,x-.104,.696,z,.58,.151,1,-1)
for j in range(4):
 x=-1.156-j*.065
 pipe(iron,[(x,3.19,.63),(x,2.939,-1.14),(x,3.37,-4.62),(x-.75,3.18,-6.12),(x-.75,3.45,-11.6)],.019)
for z in [-.14,-4.96,-8.72]:
 for j in range(3):
  pipe(iron,[(-2,4.02+j*.08,z),(0,3.64+j*.052,z-.4),(2.45,4.11+j*.07,z)],.012,6)
plate(lit,1.052,2.367,-3.138,.462,1.65,4)
plate(lit,-1.843,2.77,-7.14,.421,1.581,5)
for s,x,z in [(1,1.052,-3.138),(-1,-1.843,-7.14)]:
 for y in [1.95,3.04]:box(iron,x+s*.28,y,z-.067,.601,.051,.085)
box(iron,-1.344,2.24,.43,.324,.064,.212)
plate(sign,-1.23,2.189,.523,.584,.234,1)
for x,z in [(-1.923,5.65),(1.944,-6.42),(-1.958,-11.825)]:
 s=1 if x>0 else -1
 post(beam,x,0,z,.072,3.66,14)
 post(iron,x,0,z,.125,.548)
 for j in range(3):post(saffron,x,.14+j*.132,z,.13,.047)
 pipe(zinc,[(x,3.47,z),(x-s*.174,3.652,z),(x-s*.717,3.652,z)],.045)
 box(iron,x-s*.727,3.618,z,.631,.111,.234,.034)
 box(gold,x-s*.727,3.552,z,.54,.045,.184,.015)
# Water-darkened freight crates aligned with the two playable steps.
assembly('Cargo')
for z,h in [(-7.84,.58),(-9.35,1.19)]:
 x=-1.05
 box(iron,x,h/2,z,1.36,h-.038,1.29)
 for j in range(7):
  X=x-.59+j*.197
  box(timber,X,h-.021,z,.192,.042,1.315,.004)
  for s in [-1,1]:
   box(timber,X,h*.5,z+s*.655,.193,h-.02,.027)
   box(timber,x+s*.691,h*.5,z+j*.185-.555,.027,h-.02,.181)
   post(iron,X,h-.002,z+s*.584,.009,.005,6)
 for y in [.065,h-.065]:
  box(timber,x,y,z+.676,1.397,.109,.024)
  for j in range(6):bolt(x-.59+j*.235,y,z+.685,1,.009)
 for s in [-1,1]:
  box(iron,x+s*.519,h/2,z+.693,.047,h,.012)
  box(iron,x+s*.519,h,z,.047,.007,1.34)
 plate(sign,x,h*.55,z+.681,.49,.136,3)
box(beam,-1.06,1.05,-10.35,.48,2.1,.32,.032)
ring(zinc,-1.06,1.51,-10.168,.146,.024,36)
box(iron,-1.06,2.13,-10.29,.64,.063,.546)
assembly('Kerb')
for k in range(158):
 z=random.uniform(-12.7,6.2)
 x=random.choice([-1,1])*random.uniform(1.05,2.1)
 r=random.uniform(.016,.067)
 a=random.random()*pi*2
 pts=[(x+r*(u*cos(a)-v*sin(a)),y,z+r*(u*sin(a)+v*cos(a))) for u,v,y in [(-1,0,0),(0,.43,.006),(1,0,.014),(0,-.48,.001),(0,0,.011)]]
 geom(random.choice([rust,saffron,iron]),pts,[(i,(i+1)%4,4) for i in range(4)])
exec((here/'viaduct.py').read_text())
emit()
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Underpass.blend'))
bpy.ops.export_scene.gltf(filepath=str(here/'Underpass.glb'),export_format='GLB',export_apply=True)
