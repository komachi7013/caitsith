"""Close street fittings. Executed from underpass.py in game metres."""
assembly('BridgeWorks')
oxide=material('Oxide iron','622e20',metal=.28,rough=.72)
rubber=material('Bearing pads','111621',rough=.89)
galv=material('Galvanized steel','7e898a',metal=.63,rough=.32)
canvas=[material('Canopy linen',c,rough=.73) for c in ['a4392a','efc291']]

def rivet(x,y,z,s,r=.019):
 pipe(iron,[(x,y,z),(x,y,z+s*.007)],r*1.28,9)
 pipe(zinc,[(x,y,z+s*.006),(x,y,z+s*.022)],r,6)

for side,z in [(1,4.28),(-1,1.22)]:
 # Cover plates on the lower transverse beams and gussets where the
 # diagonal bracing joins the two horizontal chords.
 for j,x in enumerate([-1.98,-.66,.66,1.98]):
  for h in [4.076,5.47]:
   q=1 if h<5 else -1
   face=z+side*.124
   pts=[(x+a,h+b*q,face) for a,b in [(-.225,-.025),(.225,-.025),(.19,.098),(.082,.202),(-.082,.202),(-.19,.098)]]
   geom(beam,pts,[(0,1,2,3,4,5),(5,4,3,2,1,0)])
   box(iron,x,h,face-side*.054,.436,.063,.112)
   for u in [-.137,-.054,.054,.137]:rivet(x+u,h+.044*q,face,side)
   for u in [-.054,.054]:rivet(x+u,h+.133*q,face,side)
 for x in [-1.66,-.701,.701,1.66]:
  box(beam,x,3.687,z+side*.055,.271,.648,.051)
  for a in [-.091,.091]:
   for j in range(6):rivet(x+a,3.427+j*.103,z+side*.081,side)
 for x in [-1.565,-.992,-.47,0,.47,.992,1.565]:
  box(iron,x,3.308,z,.055,.077,.333)
  for q in [-1,1]:
   post(zinc,x,3.24,z+q*.112,.022,.035,6)
 # Catch water at the actual roof edge. Scuppers align with the drop shader.
 lip=2.75+side*1.895
 box(beam,0,6.54,lip,5.092,.135,.152)
 for x in range(20):
  post(rust,-1.9+.2*x,6.438,2.75+side*1.895,.026,.089)
 for s in [-1,1]:
  x=s*2.155
  for h,m,w in [(5.363,galv,.709),(5.411,rubber,.581),(5.459,beam,.723)]:
   box(m,x,h,z,w,.048,.687)
  for q in [-1,1]:
   for u in [-1,1]:
    post(zinc,x+q*.294,5.357,z+u*.282,.026,.175,6)
    post(iron,x+q*.294,5.48,z+u*.282,.045,.03,6)
  for h in [.48,1.6,2.5,3.22,4.08]:
   box(rust,x,h,z+side*.335,.542,.022,.019)
   for q in [-1,1]:rivet(x+q*.216,h,z+side*.342,side)
  for h in [.441,1.06,1.87,2.65,3.36,4.1,4.78,5.6,6.105]:
   X=2.53*s;Z=z+side*.48
   post(iron,X,h,Z,.102,.032,16)
   pipe(galv,[(X,h+.016,Z),(x+s*.214,h+.016,z+side*.285)],.023)
  # Mechanical anchor shoes for the cable runs at the inside of each pier.
  for h in [.38,1.03,2.008]:
   box(galv,x-s*.313,h,z-.122,.064,.051,.279)
   for q in [-1,1]:pipe(iron,[(x-.341*s,h,z-.122+q*.107),(x-.362*s,h,z-.122+q*.107)],.017,6)
 # Guarded inspection lamp under the girder.
 for x in [-1.724,1.724]:
  t=z-side*.58
  box(beam,x,3.651,t,.274,.132,.26)
  post(iron,x,3.188,t,.027,.45)
  pipe(iron,[(x,3.25,t),(x,3.17,t),(x+math.copysign(.16,x),3.128,t)],.026)
  for h in [2.546,3.116]:
   box(iron,math.copysign(1.884,x),h,t,.161,.07,.181)
  for q in [-1,1]:
   post(galv,math.copysign(1.793,x),2.546,t+q*.052,.008,.576)
  for k in range(6):
   box(iron,math.copysign(1.79,x),2.583+k*.099,t,.016,.014,.143)
# Cable tray and drain conduit on the underside of the deck.
for x in [-1.19,0,1.19]:
 for k in range(4):
  pipe(iron,[(x-.133+k*.088,5.795,1.22),(x-.133+k*.088,5.795,4.28)],.034,8)
 for t in [1.59,2.33,3.14,3.91]:
  box(galv,x,5.749,t,.427,.03,.062)
  for q in [-1,1]:post(iron,x+.192*q,5.746,t,.012,.712)
 for z in [1.22,4.28]:
  box(beam,x,5.719,z,.424,.473,.062)
  for q in [-1,1]:rivet(x+q*.148,5.619,z+.031,1)
for x in [-.63,.63]:
 box(beam,x,6.017,2.67,.226,.192,.207)
 box(iron,x,3.213,2.67,.161,.067,.161)
 post(zinc,x,3.245,2.67,.035,.098)
for q in [-1,1]:
 for j in range(8):
  x=-.724+.207*j
  box(galv,x,3.066,2.67+q*.133,.014,.096,.015)
# End plates and drain slots at road level.
assembly('Gutter')
for x,z in [(-.52,5.16),(.326,-1.053),(-.42,-6.37),(.74,-11.71)]:
 for j in range(24):
  a=j*pi/12
  pipe(iron,[(x+r*cos(a),.017,z+r*sin(a)) for r in [.118,.262]],.009,5)
  if not j%3:post(rust,x+.302*cos(a),.013,z+.302*sin(a),.011,.006,6)
 for r in [.122,.202,.264]:
  pipe(iron,[(x+r*cos(a*pi/22),.02,z+r*sin(a*pi/22)) for a in range(44)],.006,5,True)
for x in [-1.923,1.944,-1.958]:
 z={-1.923:5.65,1.944:-6.42,-1.958:-11.825}[x]
 box(iron,x,.019,z,.266,.038,.266)
 for q in [-1,1]:
  for t in [-1,1]:post(galv,x+q*.11,.037,z+t*.11,.018,.023,6)
 s=math.copysign(1,x)
 pipe(iron,[(x,3.081,z),(x-s*.42,3.652,z)],.019)
 for i in range(6):box(zinc,x-s*.727+.096*(i-2.5),3.527,z,.009,.009,.203)
# Punched and bolted frame around the interactive drain.
for s in [-1,1]:
 box(iron,-.68+s*.433,.016,-2.19,.03,.032,.559)
 box(iron,-.68,.016,-2.19+s*.262,.879,.032,.026)
 for q in [-1,1]:post(galv,-.68+s*.432,.031,-2.19+q*.225,.012,.004,6)
for j in range(4):box(iron,-.68,.017,-2.37+.119*j,.838,.012,.011)
assembly('Warehouse')
for z in [-1.01,-4.03,-7.97,-11.12]:
 x=-1.454 if z>-5 else -2.296
 for s in [-1,1]:
  box(zinc,x+.157,1.344,z+s*1.352,.011,2.407,.022)
  for h in [.33,.92,1.74,2.355]:
   pipe(iron,[(x+.152,h,z+s*1.35),(x+.17,h,z+s*1.35)],.017,6)
  for q in [-1,1]:
   box(iron,x+.105,.82,z+s*.34+q*.115,.093,.04,.034)
  box(oxide,x+.095,1.596,z+s*.508,.032,.074,.023)
 box(iron,x+.218,2.567,z,.124,.052,2.778)
 box(rubber,x+.09,.027,z,.048,.043,2.676)
 box(galv,x+.071,3.04,z,.275,.22,.277)
 # Cable from the meter to the roller motor.
 pipe(iron,[(x+.119,3.02,z),(x+.119,2.906,z),(x+.119,2.8,z+.167),(x+.119,2.77,z+.295)],.021)
for z in [-.39,-1.91,-5.37,-8.64,-10.616]:
 x=1.337 if z>-4 else 2.268
 for s in [-1,1]:
  box(iron,x-.164,1.458,z+s*.455,.042,1.271,.049)
  for h in [.86,1.22,1.703,2.03]:
   pipe(galv,[(x-.185,h,z+s*.455),(x-.197,h,z+s*.455)],.014,6)
# The fabric falls towards the street and bellies between its battens.
assembly('RainShelter')
for j in range(10):
 x0=-.24+j*.238
 def point(u,v):
  x=x0+.238*u
  return (x,1.553+.066*(x+.24)-.027*sin(pi*u)*sin(pi*v)-.019*sin(pi*v),-6.845-2.23*v)
 for a in range(6):
  u=a/6;w=(a+1)/6
  for k in range(8):
   v=k/8;b=(k+1)/8
   geom(canvas[j%2],[point(u,v),point(w,v),point(w,b),point(u,b)],[(0,1,2,3),(3,2,1,0)])
  for v in [0,1]:
   def hem(t):
    x,y,z=point(t,v)
    return (x,y-.117-.053*sin(t*pi),z)
   geom(canvas[j%2],[point(u,v),point(w,v),hem(w),hem(u)],[(0,1,2,3),(3,2,1,0)])
 pipe(iron,[point(0,k/8) for k in range(9)],.007,5)
for z in [-6.865,-9.055]:
 pipe(iron,[(-.24,1.526,z),(2.163,1.683,z)],.026)
 box(iron,2.222,2.132,z,.386,1.17,.142)
 pipe(galv,[(-.198,1.529,z),(2.14,2.654,z)],.017)
 for h in [1.675,2.616]:
  pipe(zinc,[(2.143,h,z),(2.01,h,z)],.043,8)
for x in [-.208,2.11]:
 pipe(iron,[(x,1.527+.066*(x+.24),-6.868),(x,1.527+.066*(x+.24),-9.05)],.026)

assembly('MainCaps')
for x in [.526,.894]:
 for z,s in [(-2.24,1),(-6.1,-1)]:
  for r,offset in [(.175,.009),(.121,.015),(.041,.033)]:
   pipe(galv if r!=.121 else beam,[(x,.34,z-s*.002),(x,.34,z+s*offset)],r,32 if r>.05 else 6)
  for j in range(10):
   a=j*pi/5
   rivet(x+.149*cos(a),.34+.149*sin(a),z+.009*s,s,.012)
