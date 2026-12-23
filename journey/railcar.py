"""One reversible commuter car, metres, long axis along game Z."""
from pathlib import Path
exec((Path(__file__).resolve().parents[1]/'primitives.py').read_text())
tiles=tar=wall=None
body=material('Satin aluminium','bfcbc6',.44,.34)
trim=material('Extruded edging','9fa9ae',.68,.29)
teal=material('Seaglass','0a696e',.28,.33)
gold=material('Pinstripe','e8ad54',.32,.29)
gasket=material('Gasket','151f28',0,.75)
truck=material('Bogies','30393d',.4,.48)
glass=material('Cab glazing','102634',.18,.16)
cabin=material('Saloon lamps','ffdfaa',0,.36,1.14)
tint=material('Night glass','90a2a1',.16,.19,.33)
seat=material('Upholstery','36555c',0,.62,.08)
bulb=material('Headlight','ffedcf',.15,.1,5)
red=material('Tail light','ff3421',.1,.22,2.6)
led=material('Destination',tex='komorebi.jpg',light=2.7)
assembly("Moonriver")
# Crown, rounded corners, recessed skirt and cab mask.
box(body,0,1.98,0,2.54,2.65,9.12,.15)
box(trim,0,3.23,0,2.37,.32,8.98,.15)
box(truck,0,.66,0,2.32,.22,8.99,.07)
for x in [-.95,.95]:
 pipe(trim,[(x,3.28,-4.4),(x,3.38,-4.23),(x,3.38,4.23),(x,3.28,4.4)],.034)
for z in [-2.32,1.05]:
 box(trim,0,3.48,z,1.55,.24,2.31,.065)
 for i in range(12):box(truck,0,3.603,z-.91+i*.165,1.13,.014,.081)
for x in [-.54,.54]:
 pipe(truck,[(x,3.4,3.87),(x,4.03,2.94),(x,4.7,3.69)],.039)
 for j in range(3):
  pipe(trim,[(x,3.38+j*.061,3.87),(x,3.415+j*.061,3.87)],.088,12)
box(truck,0,4.7,3.69,1.82,.08,.16)
for z in [3.642,3.738]:
 pipe(trim,[(-1.068,4.55,z),(-.902,4.718,z),(.902,4.718,z),(1.068,4.55,z)],.018)
# One wheelset with a pivot on its axle. Link the same geometry at
# all four stations, independent of the suspension and bearing housings.
shell=collection
assembly("Axle")
axles=collection
steel=material('Machined tread','868b8c',.79,.31)
pipe(truck,[(-1.17,0,0),(1.17,0,0)],.084,20)
for s in [-1,1]:
 def disc(m,a,b,r,n=48):
  pipe(m,[(s*a,0,0),(s*b,0,0)],r,n)
 disc(steel,.63,.83,.337)
 disc(gasket,.622,.838,.301)
 disc(trim,.61,.85,.23)
 disc(truck,.604,.856,.144)
 disc(trim,1.19,1.216,.081,28)
 for j in range(6):
  y=.052*sin(j*pi/3);u=.052*cos(j*pi/3)
  pipe(truck,[(s*1.215,y,u),(s*1.229,y,u)],.012,6)
 # Witness marks on the hub and wheel face make rolling readable.
 for x,y,r in [(1.217,.064,.011),(.84,.267,.024)]:
  box(gold,x*s,y,0,.004,r,.009)
assembly("Suspension")
for z in [-2.96,2.96]:
 box(truck,0,.531,z,1.226,.26,2.24,.035)
 for s in [-1,1]:
  for k in [-.62,.62]:
   box(truck,s*1.12,.445,z+k,.16,.24,.308,.031)
  box(truck,1.12*s,.52,z,.13,.14,1.72)
  for j in range(5):pipe(trim,[(s*1.17,.34+j*.044,z-.15),(s*1.17,.34+j*.044,z+.15)],.014)
collection=shell
for j in range(4):
 box(truck,0,.43,-1.26+j*.84,2.05,.38,.76,.043)
 for s in [-1,1]:
  for k in range(4):box(gasket,1.029*s,.34+.052*k,-1.26+j*.84,.02,.014,.54)
for s in [-1,1]:
 def side(m,x,y,z,h,d,r=0,w=.016):box(m,s*x,y,z,w,h,d,r)
 for h in [1.553,2.831]:
  side(trim,1.278,h,0,.021,8.82)
 for z in [-4.27,4.27,-1.839,1.839]:
  side(trim,1.28,1.816,z,2.14,.024)
  for j in range(12):
   h=.861+j*.173
   pipe(truck,[(s*1.286,h,z),(s*1.294,h,z)],.009,6)
 side(teal,1.271,1.34,0,.23,8.86)
 side(gold,1.273,1.505,0,.036,8.86)
 side(teal,1.271,2.972,0,.069,8.86)
 for h in [.81,.87,.93,1,1.067,1.13,2.87,3.065]:
  side(trim,1.274,h,0,.023,8.87)
 for z in [-2.63,2.63]:
  side(gasket,1.28,1.824,z,2.185,1.425,.025,.058)
  for k in [-1,1]:
   c=z+k*.346
   side(body,1.314,1.826,c,2.12,.666,.014,.026)
   side(teal,1.334,1.34,c,.23,.661)
   side(gold,1.334,1.505,c,.036,.661)
   side(gasket,1.335,2.158,c,1.1,.55,.029,.066)
   side(tint,1.366,2.158,c,1.02,.466,.025,.051)
   side(cabin,1.394,2.54,c,.058,.4)
   side(truck,1.336,1.74,c,.057,.34)
   for h in [.853,2.798]:side(trim,1.34,h,c,.039,.59)
   side(gasket,1.35,1.11,c-k*.305,.415,.029)
   side(trim,1.371,1.11,c-k*.305,.346,.021)
   side(gold,1.4,1.865,c,.027,.401)
   for j in range(4):side(truck,1.36,.913+j*.05,c,.014,.248)
  for k in [-1,1]:side(trim,1.325,1.838,z+k*.721,2.14,.035,.006,.079)
  side(trim,1.353,.734,z,.064,1.52,.012,.116)
  side(red,1.299,2.978,z,.042,.124)
 for z,d in [(-3.855,.78),(-1.34,.99),(0,1.46),(1.34,.99),(3.855,.78)]:
  side(gasket,1.282,2.214,z,1.162,d,.04,.085)
  side(tint,1.32,2.214,z,1.067,d-.09,.034,.07)
  side(cabin,1.357,2.279,z,.79,d-.13)
  side(seat,1.368,1.887,z,.212,d-.14)
  side(trim,1.367,2.48,z,.039,d-.1)
  side(gasket,1.374,2.19,z,1.071,.035)
  for k in [-1,1]:
   c=z+k*d*.26
   side(truck,1.37,2.55,c,.23,.012)
   pipe(truck,[(s*1.375,2.455,c-.038),(s*1.375,2.405,c),(s*1.375,2.455,c+.038)],.009)
   if random.random()>.44:
    side(seat,1.378,2.015,c,.27,.18,.051,.125)
    side(seat,1.38,2.18,c,.153,.137,.057,.127)
 # Flush cab glass, wipers, lamps, grab bars and coupler.
 def end(m,x,y,z,w,h,d=.045,r=0):box(m,x,y,z*s,w,h,d,r)
 end(gasket,0,2.28,4.553,2.39,1.73,.11,.054)
 end(glass,0,2.267,4.606,2.24,1.52,.064,.03)
 end(teal,0,1.32,4.579,2.42,.244)
 end(gold,0,1.471,4.583,2.4,.039)
 end(truck,0,.656,4.542,2.29,.37,.146,.062)
 end(truck,0,.48,4.618,.51,.19,.114,.026)
 end(gasket,0,2.895,4.649,1.11,.232)
 if s==1:
  decal(led,0,2.895,4.678,1.09,.219,(0,1024,1024,256))
  for k in [-1,1]:
   ring(trim,k*.925,1.014,4.644,.132,.015,24)
   end(trim,k*.854,2.68,4.647,.512,.019)
   end(trim,k*.85,1.715,4.647,.49,.021)
 for k in [-1,1]:
  end(trim,k*.98,.63,4.624,.048,.344)
  for j in range(5):end(trim,k*(.321+j*.111),.604,4.623,.055,.142)
  side(gasket,1.318,2.973,k*1.74,.139,.581)
  decal(led,s*1.33,2.973,k*1.74,.58,.139,(0,1024,1024,256),s)
 for k in [-1,1]:
  end(trim,k*.43,2.166,4.685,.019,1.342)
  end(gasket,k*.722,1.765,4.65,.53,.107)
  end(trim,k*.711,1.603,4.668,.338,.052)
  pipe(trim,[(k*.982,1.585,s*4.674),(k*.691,2.058,s*4.674)],.011)
  end(truck,k*.401,.589,4.691,.14,.145,.087)
  pipe(gasket,[(k*.401,.59,s*4.707),(k*.452,.326,s*4.707),(k*.62,.333,s*4.694),(k*.653,.55,s*4.6)],.028)
  for i in range(7):end(gasket,k*(.53+.073*i),.856,4.569,.038,.05)
  end(truck,k*.421,2.23,4.65,.061,1.54)
  end(gasket,k*.86,1.015,4.574,.47,.26,.082,.038)
  end(bulb if s==1 else glass,k*.925,1.013,4.619,.206,.155,.04,.017)
  end(red if s==-1 else glass,k*.703,1.013,4.619,.119,.12,.04,.016)
  pipe(truck,[(k*.99,1.58,s*4.666),(k*.684,2.054,s*4.666),(k*.684,2.514,s*4.666)],.017)
  pipe(trim,[(k*.353,.98,s*4.618),(k*.353,2.61,s*4.618)],.019)
emit()
for part in list(axles.objects):
 for i,z in enumerate([-3.58,-2.34,2.34,3.58]):
  obj=part if not i else part.copy()
  if i:axles.objects.link(obj)
  obj.location=xyz((0,.422,z))
bpy.ops.export_scene.gltf(filepath=str(here/'Railcar.glb'),export_format='GLB',export_apply=True)
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Railcar.blend'))
