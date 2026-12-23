"""Static fittings, in game metres. Included by dawn.py before mesh batching."""
# Wiring, handrail saddles and shoes are fixed to the bridge rather than
# the moving shutter leaves. Keep the two central pressure plates clear.
for s in (-1,1):
 x=1.47*s
 for i in range(9):
  z=-13.02-i*1.245
  for h in [.382,.729,1.042]:
   pipe(iron,[(x,h,z),(1.394*s,h,z)],.024,8)
   pipe(teal,[(1.394*s,h,z-.041),(1.394*s,h,z+.041)],.022,8)
  box(teal,x,.081,z,.224,.058,.253)
  for q in [-1,1]:post(zinc,s*1.391,.11,z+q*.092,.014,.017,6)
  if i%2==0:
   for h in [1.636,1.786]:post(brass,x,h,z,.066,.013,12)
  if i==8:continue
  # Lap plates and paired bolt heads along the sloped member.
  for t in [.27,.5,.73]:
   y=.17+1.22*(t if i%2 else 1-t)
   pipe(iron,[(s*1.415,y,z-t*1.245),(s*1.364,y,z-t*1.245)],.024,8)
   pipe(zinc,[(s*1.37,y,z-t*1.245),(s*1.353,y,z-t*1.245)],.016,6)
 for z in [-13,-23]:
  for y in [.654,2.387,3.301]:
   box(teal,x,y,z+.124,.207,.198,.018)
   for q in [-1,1]:
    for v in [-1,1]:
     pipe(zinc,[(x+q*.07,y+v*.07,z+.13),(x+q*.07,y+v*.07,z+.148)],.015,6)
  for i in range(6):box(iron,x,2.232+i*.075,z+.3,.154,.012,.026)
  for q in [-1,1]:box(iron,x+q*.072,2.42,z+.289,.012,.456,.049)
for i in range(11):
 z=-14.1-.78*i
 box(steel,0,.012,z,.136,.024,.154)
 for q in [-1,1]:post(zinc,.048*q,.023,z+.053*q,.011,.012,6)
for x,z in [(.7,-16.76),(-.7,-19.34)]:
 box(iron,x,2.515,z,1.356,.092,.175)
 for q in [-1,1]:
  u=x+q*.642
  box(steel,u,.086,z,.098,.17,.147)
  for h in [.11,1.36,2.36]:
   pipe(zinc,[(u,h,z+.058),(u,h,z+.079)],.017,6)
  pipe(iron,[(u,2.493,z),(u,2.632,z),(u-q*.15,2.632,z),(u-q*.15,2.538,z)],.016)
# Anchor the ladders to the retaining wall, with tidal staining and
# outfall aprons alternating along the river.
for z,s in [(-12.89,1),(-23.11,-1)]:
 for x in [-4.13,-15.04,8.2,21.36]:
  for q in [-.245,.245]:
   for y in [-2.02,-1.08,-.247]:
    pipe(iron,[(x+q,y,z+s*.056),(x+q,y,z-s*.221)],.028,8)
    box(steel,x+q,y,z+s*.001,.135,.166,.055)
   pipe(zinc,[(x+q,.458,z-s*.21),(x+q,.521,z-s*.147),(x+q,.521,z+s*.072),(x+q,.168,z+s*.11)],.031)
 for x in [-18.36,-10.88,-5.44,10.88,16.32]:
  pipe(iron,[(x,-1.626,z+s*.046),(x,-1.626,z-s*.136)],.268,24)
  ring(steel,x,-1.626,z-s*.14,.267,.033,24)
  for j in range(-3,4):
   h=(.263**2-(j*.067)**2)**.5
   post(zinc,x+j*.067,-1.626-h,z-s*.147,.011,h*2,6)
# Rail clips share the sleeper spacing and contact wire height in outskirts.js.
for i in range(36):
 z=5-i*1.06
 for x in [3.94,5.4]:
  box(iron,x,-.018,z,.314,.03,.241)
  for q in [-1,1]:
   box(steel,x+q*.076,.002,z,.067,.047,.119)
   post(zinc,x+q*.105,.003,z,.019,.034,6)
for i in range(6):
 z=5-7*i
 pipe(iron,[(6.2,4.578,z),(5.33,5.318,z)],.033)
 for k in range(4):post(porcelain,4.67,5.046+k*.057,z,.071,.026,10)
 post(iron,4.67,4.736,z,.018,.56)
 for j in range(1,4):
  zz=z-1.75*j
  if zz < -33:continue
  post(iron,4.67,4.736,zz,.008,5.35-.32*sin(j*pi/4)-4.736,5)
# Canopy fixings, enamel signs, suspended clock, station joinery.
for x in [-.91,.91]:
 pipe(iron,[(x,2.927,-23.502),(x,3.077,-23.502),(x,3.077,-23.78)],.018)
pipe(iron,[(-1.86,3.096,-23.514),(-1.86,3.096,-23.78)],.044)
for z in [-23.78,-26.6,-29.4,-32.22]:
 for s in [-1,1]:
  x=s*2.703
  for h in [.26,2.42,2.89]:
   for q in [-1,1]:
    pipe(zinc,[(x+q*.061,h,z+.096),(x+q*.061,h,z+.124)],.016,6)
  pipe(teal,[(s*3.086,3.014,z),(x,2.887,z)],.036)
  box(iron,x,.031,z,.293,.062,.298)
for z in [-24.55,-27.48,-30.429]:
 for q in [-1,1]:
  box(iron,q*.876,2.836,z,.052,.104,.265)
  post(teal,q*.811,3.55,z,.062,.107)
for j in range(8):
 z=-25.236-j*.729
 if j not in [3,4]:
  box(cedar,-1.706,1.66,z,.063,1.394,.028)
  for h in [1.17,2.238]:box(cedar,-1.699,h,z,.054,.023,.716)
  for k in range(5):box(cedar,-1.639,.491,z-.29+k*.145,.024,.901,.018)
for z in [-26.62,-25.38]:
 brace(iron,(-1.632,.726,z),(-1.489,.985,z),.024)
# A recessed brass ticket tray and speaker grille.
box(brass,-1.557,1.071,-26,.146,.024,.512)
for j in range(9):box(iron,-1.662,1.932+j*.023,-25.964,.035,.012,.247)
for z in [-26.41,-29.14]:
 box(cedar,-4.33,.222,z,.412,.446,.112)
 box(iron,-4.33,.036,z,.492,.05,.152)
box(cedar,-4.678,1.881,-27.8,.095,1.352,3.436)
box(teal,-4.621,1.881,-27.8,.036,1.241,3.327)
plaque(-4.546,1.874,-27.8,1.092,1.092,8,1)
for q in [-1,1]:
 z=-27.8+q*1.113
 plaque(-4.546,2.146,z,.934,.235,2 if q<0 else 0,1)
 for j in range(3):
  box(porcelain,-4.589,1.72,z-.302+j*.303,.044,.465,.268)
  for k in range(9):box(ochre if k==0 else slate,-4.563,1.902-k*.043,z-.302+j*.303,.01,.014,.194 if k%3 else .131)
