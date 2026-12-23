"""Moonriver footbridge, Komorebi halt and Asahigaoka valley. Metres, game Y up."""
from pathlib import Path
exec((Path(__file__).resolve().parents[1]/'primitives.py').read_text())
tar=None
def street(name):return '../../street/maps/'+name+'.jpg'
tiles=material('Platform tile',tex=street('tile'),bump=street('tile_n'))
wall=material('Abutment',tex=street('cement'),bump=street('cement_n'))
cedar=material('Cedar',tex=street('timber'),bump=street('timber_n'),rough=.46)
steel=material('Riveted steel',tex=street('patina'),bump=street('patina_n'),metal=.32,rough=.37)
iron=material('Cast iron','202636',.47,.46)
teal=material('Bridge enamel','28616a',.32,.33)
slate=material('Slate','344457',.2,.48)
brass=material('Brass','bd8738',.48,.36)
zinc=material('Galvanized','abb6b7',.54,.3)
porcelain=material('Limewash','f0e0b7')
orange=material('Safety strip','efa931')
ochre=material('Lacquer','a33a1e')
bench=material('Blue seat','2165a4',.11,.37)
glass=material('Pane','436274',.14,.24)
warm=material('Station lamp','ffbc73',light=4.3)
white=material('Neon','e2f7ff',light=3.4)
indoor=material('Waiting hall','ffbb72',light=.92)
letters=material('Enamel',tex='komorebi.jpg',light=.47)
board=material('Backlit',tex='komorebi.jpg',light=1.61)
def post(m,x,y,z,r,h,n=10):pipe(m,[(x,y,z),(x,y+h,z)],r,n)
def plaque(x,y,z,w,h,k,s=0,m=letters):
 box(iron,x,y,z,.069 if s else w+.054,h+.054,w+.054 if s else .069)
 decal(m,x+s*.036,y,z if s else z+.036,w,h,(0,k*256,1024,256) if k<8 else (1024,0,1024,1024),s)
def brace(m,a,b,r):pipe(m,[a,b],r,5)
assembly('Tsukimi')
# Each plank has end joints and countersunk fasteners.
for i in range(50):
 z=-13.1-i*.2
 box(cedar,0,-.051,z,2.991,.102,.197,.003)
 for x in [-1.221,1.221]:post(iron,x,-.002,z,.013,.006,7)
for s in [-1,1]:
 x=s*1.47
 box(steel,x,-.297,-18,.14,.59,10.15)
 for y in [-.58,-.04,.129,1.483]:
  box(teal,x,y,-18,.202,.061,10.12)
 box(steel,x,1.39,-18,.076,.174,10.08)
 for y in [.382,.729,1.042]:
  pipe(zinc,[(s*1.394,y,-13),(s*1.394,y,-23)],.013,6)
 for j in range(9):
  z=-13.02-j*1.245
  box(steel,x,.732,z,.112,1.47,.104)
  if j<8:
   for dx in [-.032,.032]:
    brace(steel,(x+dx,.17 if j%2 else 1.39,z),(x+dx,1.39 if j%2 else .17,z-1.245),.058)
  for y in [.197,1.32]:
   box(steel,x-s*.066,y,z,.029,.243,.291)
   for u in [-.072,.072]:
    for v in [-.086,.086]:
     pipe(zinc,[(x-s*.08,y+u,z+v),(x-s*.102,y+u,z+v)],.021,6)
  if j%2==0:
   post(iron,x,1.49,z,.073,.11)
   post(warm,x,1.6,z,.059,.224)
   post(iron,x,1.827,z,.086,.046)
   for u in [-.058,.058]:post(iron,x+u,1.594,z,.008,.24,5)
 for z in [-13,-23]:
  box(steel,x,1.69,z,.209,3.44,.238)
  box(wall,x,.31,z,.317,.65,.358)
  for y in [.54,2.91,3.39]:box(zinc,x,y,z,.255,.062,.286)
  brace(teal,(x,2.49,z),(s*.719,3.34,z),.068)
  box(iron,x,2.42,z+.156,.164,.517,.218)
  box(warm,x,2.42,z+.274,.121,.41,.039)
for z in [-13,-23]:
 box(teal,0,3.37,z,3.26,.174,.283)
 for x in [-.83,.83]:box(iron,x,3.216,z,.041,.259,.041)
plaque(0,2.923,-12.951,1.971,.492,0)
for z in [-14,-16,-18,-20,-22]:
 box(steel,0,-.321,z,3.21,.273,.143)
 for x in [-1.3,1.3]:brace(steel,(x,-.53,z),(0,-.11,z),.07)
for z in [-13.4,-22.6]:
 box(wall,0,-2.318,z,3.28,4.12,.84)
 box(wall,4.67,-2.436,z,3.74,3.91,.97)
for z in [-17.86,-20.37]:
 box(steel,4.67,-.98,z,3.82,.39,.33)
for x in [2.81,6.53]:
 box(steel,x,-.71,-18,.21,.87,10.1)
 box(iron,x,-.26,-18,.24,.094,10.12)
 for i in range(11):
  box(zinc,x,-.678,-13-i,.247,.875,.066)
  post(iron,x,-.19,-13-i,.024,1.02)
 for y in [.27,.79]:box(iron,x,y,-18,.034,.036,10.17)
# Flood walls, coping stones, service steps and bollards
assembly('Riverbank')
for z,s in [(-12.89,1),(-23.11,-1)]:
 for j in range(-19,20):
  x=j*2.72
  box(wall,x,-2.12,z+s*1.11,2.7,4.08,2.18)
  box(steel,x,-.415,z,2.693,.138,.173)
  if -2<x<7:continue
  box(wall,x,.061,z+s*.12,2.69,.284,.403)
  post(iron,x,.18,z,.039,.847)
  for y in [.49,.98]:box(iron,x,y,z,2.72,.041,.041)
  if j%3==0:
   post(teal,x,.16,z+s*.31,.061,2.74)
   post(warm,x,2.91,z+s*.31,.133,.303)
   post(iron,x,3.211,z+s*.31,.189,.07)
 for x in [-4.13,-15.04,8.2,21.36]:
  for u in [-.245,.245]:post(zinc,x+u,-2.61,z-s*.21,.032,3.12)
  for i in range(11):box(zinc,x,.38-i*.266,z-s*.21,.51,.037,.036)
# A distant parallel crossing and riparian lights
for x in [-29,34]:
 box(slate,x,.22,-18,3.22,.73,16)
 for z in [-13,-18,-23]:box(wall,x,-1.9,z,2.76,3.99,.773)
 for j in range(8):
  box(warm,x,.64,-11-j*2,.145,.148,.145)
# Service road along the city bank. Set the tree line back from the first train.
box(slate,0,-.23,-7.61,103,.334,10.49)
for x in [-32,-21,-9,11,25,37]:
 for j in range(4):
  box(wall,x,0,-12.22+j*.29,2.31,.21+j*.17,.29)
 for k in range(12):
  post(iron,x-1.21+k*.21,.06,-11.061,.019,.93)
 box(teal,x,.99,-11.06,2.44,.057,.067)
for z in [-16.92,-19.08]:
 box(steel,-29,1.477,z,.073,2.39,.146)
 box(warm,-29,2.756,z,.167,.247,.167)
for j in range(36):
 x=-46+2.6*j
 if abs(x)<7:continue
 for k in range(3):
  X=x+k*.45
  box(iron,X,-1.78,-23.028,.144,.467,.13)
  box(zinc,X,-1.571,-23.031,.165,.065,.144)
assembly('Komorebi')
box(wall,0,-.451,-28,6,.84,10)
for i in range(10):
 for j in range(6):box(tiles,j-2.5,-.019,-23.5-i,.996,.038,.996)
 box(orange,2.461,.007,-23.5-i,.342,.014,.992)
 box(porcelain,2.827,.006,-23.5-i,.06,.012,.992)
 for k in range(9):
  for u in [-.101,0,.101]:post(orange,2.461+u,.014,-23.55-i-k*.112,.023,.009,6)
for z in [-23.78,-26.6,-29.4,-32.22]:
 for s in [-1,1]:
  x=s*2.703
  box(cedar,x,1.55,z,.167,3.1,.167)
  box(iron,x,.182,z,.211,.361,.211)
  for y in [.26,2.42,2.89]:box(teal,x,y,z,.206,.095,.201)
  brace(cedar,(x,2.252,z),(s*1.91,3.081,z),.089)
  brace(cedar,(s*2.811,3.07,z),(0,3.932,z),.11)
 box(cedar,0,3.082,z,5.91,.162,.197)
 box(cedar,0,3.525,z,.123,.84,.16)
 for x in [-1.34,1.34]:brace(cedar,(x,3.17,z),(0,3.87,z),.062)
for s in [-1,1]:
 def slope(x):return 4.01-.308*x
 for i in range(18):
  u=(i+.5)*.175
  box(slate,s*u,slope(u),-28,.185,.101,9.731)
  box(cedar,s*u,slope(u)-.091,-28,.179,.089,9.72)
 for i in range(39):
  z=-23.19-i*.253
  pipe(iron,[(0,4.079,z),(s*3.15,3.102,z)],.029,6)
 for z in [-23.1,-32.9]:
  pipe(teal,[(0,4.057,z),(s*3.19,3.066,z)],.087,6)
 pipe(iron,[(s*3.09,3.035,-23.21),(s*3.09,3.035,-32.87)],.07)
for z in [-24.55,-27.48,-30.429]:
 for x in [-.811,.811]:post(iron,x,2.881,z,.019,.76)
 box(iron,0,2.911,z,1.89,.119,.299)
 for k in [-.075,.075]:pipe(white,[(-.866,2.826,z+k),(.866,2.826,z+k)],.035)
plaque(0,2.66,-23.502,2.26,.563,1,0,board)
plaque(.36,2.58,-29.29,2.212,.548,6,0,board)
for x in [-.52,1.2]:post(iron,x,2.862,-29.29,.016,.68)
# Timber waiting room opens onto the platform
box(cedar,-3.23,-.066,-27.8,3.12,.155,5.8)
for z in [-24.96,-30.64]:
 box(porcelain,-3.25,1.38,z,3.12,2.76,.139)
 for j in range(14):box(cedar,-4.68+j*.218,.45,z+.076,.21,.884,.042)
box(cedar,-3.223,2.893,-27.8,3.393,.185,6.026)
box(slate,-3.223,3.05,-27.8,3.542,.198,6.143)
box(porcelain,-4.76,1.41,-27.8,.131,2.82,5.78)
for x in [-4.671,-3.21,-1.751]:
 box(cedar,x,1.427,-24.883,.115,2.854,.171)
for j in range(8):
 z=-25.236-j*.729
 box(cedar,-1.712,1.384,z+.337,.122,2.78,.079)
 if j in [3,4]:continue
 box(cedar,-1.732,.478,z,.134,.952,.72)
 box(glass,-1.742,1.641,z,.015,1.335,.695)
 for h in [.961,1.756,2.344,2.712]:box(cedar,-1.705,h,z,.147,.062,.744)
 box(porcelain,-1.763,2.528,z,.133,.338,.731)
box(warm,-3.193,2.649,-27.754,.3,.219,.301)
for j in range(6):
 box(cedar,-4.57+j*.111,.466,-27.73,.103,.066,3.647)
box(cedar,-4.49,.829,-27.75,.073,.721,3.65)
plaque(-2.419,2.28,-24.78,1.36,.335,5)
plaque(-1.61,2.484,-27.81,1.316,.311,5,1)
plaque(-1.593,1.674,-29.668,1.081,1.081,8,1)
plaque(-1.61,2.483,-25.961,1.273,.321,7,1)
box(cedar,-1.573,1.015,-26,.216,.088,1.35)
# Platform clock
pipe(iron,[(-1.86,2.483,-23.56),(-1.86,2.483,-23.412)],.346,48)
vs=[(-1.86,2.483,-23.406)]+[(-1.86+.321*cos(i*pi/24),2.483+.321*sin(i*pi/24),-23.406) for i in range(48)]
geom(letters,vs,[(0,j+1,(j+1)%48+1) for j in range(48)],[[(.75+(vs[i][0]+1.86)*.246,.25+(vs[i][1]-2.483)*.246) for i in [0,j+1,(j+1)%48+1]] for j in range(48)])
ring(brass,-1.86,2.483,-23.397,.33,.017)
post(iron,-1.86,2.793,-23.514,.026,.34)
for j in range(6):
 box(bench,1.31,.47,-31.001-j*.109,2.133,.076,.103,.014)
 box(bench,1.31,.61+.092*j,-31.551-.02*j,2.133,.082,.075,.016)
for x in [.438,1.31,2.182]:
 for u in [-31.055,-31.504]:
  post(iron,x,.003,u,.044,.476)
  post(zinc,x,.009,u,.077,.038)
 pipe(iron,[(x,.407,-30.96),(x,.407,-31.573),(x,1.09,-31.697)],.042)
 for j in range(5):post(zinc,x,.506,-31.005-j*.112,.011,.008,6)
for s in [-1,1]:
 x=s*2.961
 for a,b in ([(23,33)] if s>0 else [(23,24.96),(30.64,33)]):
  box(teal,x,.878,-(a+b)/2,.059,.064,b-a)
  for j in range(math.ceil(a),int(b)+1):post(teal,x,0,-j,.033,.89)
 if s==1:continue
 for j in range(5):
  box(cedar,-1.829,.603,-32.427+j*.057,.21,1.207,.051)
plaque(-1.812,1.343,-32.265,1.721,.426,3)
exec((here/'crossing.py').read_text())
assembly('Grove')
bark=material('Bark',tex='japanese_cedar_bark_diff.jpg',bump='japanese_cedar_bark_nor_gl.jpg',strength=.69)
earth=material('Trail',tex='forest_ground_04_diff.jpg',bump='forest_ground_04_nor_gl.jpg',rough=.86)
for filename in ['forest_ground_04_nor_gl.jpg','japanese_cedar_bark_nor_gl.jpg']:image(filename).colorspace_settings.name='Non-Color'
foliage=material('Leaf spray',tex='canopy.png')
nodes=foliage.node_tree.nodes
foliage.node_tree.links.new(next(n for n in nodes if n.type=='TEX_IMAGE').outputs['Alpha'],nodes.get('Principled BSDF').inputs['Alpha'])
foliage.surface_render_method='DITHERED'
moss=material('Moss','68743b')
grass=material('Grass','92a040')
meadow=material('Pasture','98a657',tex='forest_ground_04_diff.jpg')
petal=material('Daisy','fff3d2',light=.24)
seed=material('Awn','d2b574',light=.18)
def branch(x,y,z,a,w,h,tilt):
 u=Vector((cos(a),0,sin(a)))*w/2;v=Vector((-sin(a)*sin(tilt),cos(tilt),cos(a)*sin(tilt)))*h
 p=Vector((x,y,z))
 geom(foliage,[p-u,p+u,p+u+v,p-u+v],[(0,1,2,3)],[[(0,0),(1,0),(1,1),(0,1)]])
def limb(points,radii,n=8):
 # Transport the cross section through each bend. The ridges stay in
 # register along the branch, including where it flares into the trunk.
 pts=[];faces=[];side=None
 path=list(map(Vector,points))
 for i,p in enumerate(path):
  axis=(path[min(i+1,len(path)-1)]-path[max(0,i-1)]).normalized()
  if side is None:side=axis.orthogonal()
  side=(side-axis*side.dot(axis)).normalized()
  up=axis.cross(side)
  for j in range(n):
   a=2*pi*j/n
   radius=radii[i]*(1+.074*sin(3*a+i*.36)+.037*cos(5*a))
   pts.append(p+radius*(side*cos(a)+up*sin(a)))
   if i:
    l=i*n;k=l-n
    faces.append((k+j,k+(j+1)%n,l+(j+1)%n,l+j))
 faces.extend([tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))])
 geom(bark,pts,faces,smooth=True)
def tree(x,z,h,r):
 t=random.random()*pi*2
 def at(u):return (x+cos(t)*u*.51,h*u,z+sin(t)*u*.51)
 limb([(x,-.13,z),at(.046),at(.14),at(.43),at(.7),at(.925)],[r*1.83,r*1.17,r,r*.76,r*.48,r*.11],12)
 for j in range(6):
  a=j*1.047+t
  limb([(x,.54,z),(x+.33*cos(a),.131,z+.33*sin(a)),(x+.87*cos(a),-.062,z+.87*sin(a))],[r*.85,r*.56,r*.09],7)
  u=.32+j*.093
  p=Vector(at(u));d=Vector((cos(a),0,sin(a)))
  q=p+d*(1.07+random.random()*.56)+Vector((0,h*.174,0))
  limb([p,p.lerp(q,.52)-Vector((0,.31,0)),q],[r*.44,r*.29,r*.137])
  for k in [-1,1]:
   v=q+Vector((cos(a+k*.89),.6+random.random()*.69,sin(a+k*.89)))
   limb([q,v],[r*.146,r*.024],6)
   for l in range(3):branch(*q.lerp(v,.33),a+l*2.1,2.66,2.43,.71+l*.41)
 for j in range(5):branch(*at(.814),j*1.256+t,3.25,2.98,.69)
for s in [-1,1]:
 for j in range(6):
  tree(s*(4.09+random.random()*.53),-34.52-j*2.51,random.uniform(6.41,9.55),random.uniform(.172,.309))
 for j in range(16):
  tree(s*random.uniform(7.15,14),-24.4-j*1.79,random.uniform(6.71,12.33),random.uniform(.157,.294))
 for j in range(5):
  tree(s*random.uniform(12,24),-26-j*4.2,random.uniform(7,13),.26)
 for j in range(56):
  x=s*random.uniform(1.74,5.8);z=random.uniform(-48,-33)
  for k in range(4):branch(x,-.04,z,k*1.57+random.random(),.82,random.uniform(.45,1.16),random.uniform(.34,1.34))
# Lower storey, overhanging boughs and saplings in the forest corridor.
for s in [-1,1]:
 for j in range(7):
  z=-33.95-1.97*j
  x=s*random.uniform(3.94,4.91)
  h=random.uniform(2.05,3.84)
  limb([(x,-.09,z),(x-s*.27,1.36,z-.14),(x-s*1.46,h,z-.54),(x-s*2.18,h+.21,z+.12)],[.136,.086,.049,.014],7)
  for k in range(6):
   branch(x-s*(.96+.267*k),h-.33,z+random.uniform(-.48,.48),k*.98,2.14,1.96,1.21)
  for k in range(7):
   branch(s*random.uniform(2.42,3.49),.036,z+random.uniform(-.43,.51),k*1.68,1.81,1.34,.76)
 for j in range(10):
  tree(s*(8.72+j*3.42),-24.8-random.random()*1.92,random.uniform(4.13,8.31),.15)
 for j in range(6):
  tree(s*(12+j*3.83),-48-j*.91,random.uniform(5.01,7.89),.18)
for j in range(270):
 x=random.uniform(-36,36)
 if abs(x)<7:continue
 branch(x,-.19,-23.8-random.random()*.67,j*2.29,1.51,1.52,.62)
# Uneven bark, root flares and broken stubs clear of the jump lane
pipe(bark,[(-3.82,.181,-45.27),(-1.86,.223,-45.32),(0,.241,-45.3),(1.99,.223,-45.29),(3.67,.201,-45.3)],.337,28)
for j in range(38):
 x=random.choice([-1,1])*random.uniform(1.24,3.48)
 branch(x,.471,-45.32+random.random()*.122,j*1.4,.31,.284,.97)
for j in range(14):
 a=pi*j/14
 pipe(bark,[(u,.226+.333*sin(a)+.013*sin(u*2+j),-45.30+.329*cos(a)+.025*cos(j+u)) for u in [-3.52,-2,-.72,.43,2.1,3.44]],.016,5)
for s in [-1,1]:
 limb([(s*2.69,.23,-45.27),(s*3.14,.62,-45.11),(s*3.32,.83,-45.37)],[.174,.086,.037])
# Curled leaf litter, moss colonies and fallen twigs. Use a separate seed
# so variation here never repositions the surrounding mountain ridges.
litter=random.Random(346)
for i in range(416):
 x=litter.uniform(-3.31,3.31);z=litter.uniform(-48,-35.8)
 if abs(x)<.76 and i%4:continue
 a=litter.random()*pi*2
 r=litter.uniform(.032,.09)
 def leaf(u,v,h):return (x+r*(u*cos(a)-v*sin(a)),.004+r*h,z+r*(u*sin(a)+v*cos(a)))
 pts=[leaf(u,v,h) for u,v,h in [(-1,0,.09),(-.33,.43,.18),(.41,.35,.26),(1,0,.1),(.41,-.35,.16),(-.33,-.43,.25),(0,0,0)]]
 geom(litter.choice([moss,cedar,grass]),pts,[(k,(k+1)%6,6) for k in range(6)])
 if i%7==0:
  limb([leaf(-1,0,.1),leaf(-2,.5,.08),leaf(-4,.2,.09)],[.009,.007,.002],5)
# Match the two high sections of first-light.js. Branches grow outward
# from the saddle and root inside the main trunk, even at oblique angles.
for x,w,sign in [(-2.61,1.78,-1),(1.54,3.82,1)]:
 def onLog(t):
  return Vector((x+sign*w*(t-.5),.38+.36*sin(t*pi*.93)+.053*sin(t*14),-45.30+.091*cos(t*9)))
 limb([onLog(j/12) for j in range(13)],[.186-.064*j/12 for j in range(13)],12)
 for j in range(round(w*2.8)):
  t=.093+.85*j/round(w*2.8)
  a=onLog(t)
  dx=sign*litter.uniform(.19,.43)
  h=litter.uniform(.31,.68)
  knee=a+Vector((dx*.31,h*.61,.13*sin(j*4)))
  tip=a+Vector((dx,h,.18*cos(j*3)))
  limb([a,knee,tip],[.078,.049,.021],7)
  limb([knee,knee+Vector((-.026*sign,.114,.078)),knee+Vector((-.126*sign,.192,.103))],[.033,.019,.006],6)
  # Small sprays of leaves grow from some live side shoots.
  if j%3:
   for k in range(3):branch(*tip,j+k*2.08,.48,.358,.92)
for j in range(112):
 x=litter.uniform(-3.3,3.3)
 a=.57+.74*sin(x*3)+litter.uniform(-.24,.24)
 if abs(x)<.85 or a<.17:continue
 p=Vector((x,.222+.337*cos(a),-45.3+.337*sin(a)))
 w=litter.uniform(.022,.073)
 pts=[p+Vector((w*cos(k*pi/3),-.6*w*sin(k*pi/3)*sin(a),.6*w*sin(k*pi/3)*cos(a))) for k in range(6)]
 pts.append(p+Vector((0,.034*cos(a),.034*sin(a))))
 geom(moss,pts,[(k,6,(k+1)%6) for k in range(6)],smooth=True)
for h in [.46,.581,.704]:box(ochre,-2.15,h,-39,.188,.066,.217)
box(cedar,-2.15,.817,-39,.171,1.634,.183)
plaque(-2.15,1.331,-38.885,1.906,.456,2)
assembly('Valley')
def height(x,z):
 return -.013+min(1,max(0,(abs(x)-3.51)/6,(-z-59)/7))*(.39+.46*sin(x*.36+z*.17)+.49*cos(z*.39)+.34*sin(x*.57-z*.18))
box(earth,0,-.31,-46,7,.62,26)
def grid(m,pts,w):
 fs=[(i,i+1,i+w+1,i+w) for i in range(len(pts)-w) if i%w!=w-1]
 geom(m,pts,fs,smooth=True)
grid(meadow,[(x,min(-.47,height(x,-z)) if z<=33 and 2<=x<=7 else height(x,-z),-z) for z in range(23,101) for x in range(-48,49)],97)
for j,col in enumerate(['687a68','697d87','798892']):
 ridge=material('Ridge'+str(j),col)
 pts=[]
 for v in range(7):
  for x in range(-71,72):
   h=(1.68+j*1.42+1.63*sin(x*.128+j*4)+1.27*cos(x*.243+j*3)+.42*sin(x*.58)+random.random()*.47)
   pts.append((x*1.29,-1.4+v/6*(h+1.75),-73-j*11-v*1.58))
 grid(ridge,pts,143)
for s in [-1,1]:
 for j in range(7):
  x=s*(2.52+j*1.391);z=-58.33-j*.39
  base=height(x,z)
  box(cedar,x,base+.365,z,.108,.926,.113)
  box(iron,x,base+.827,z,.121,.025,.129)
  if j==6:continue
  end=height(x+s*1.391,z-.39)
  for y in [.36,.667]:
   pipe(cedar,[(x,base+y,z),(x+s*1.391,end+y,z-.39)],.041,8)
   pipe(zinc,[(x,base+y,z+.05),(x,base+y,z+.069)],.019,6)
# Prototypes are instanced at runtime for the large field.
assembly('Wildflower')
pipe(grass,[(0,0,0),(.03,.24,.024),(.071,.437,.043)],.0045,5)
post(orange,.071,.434,.043,.024,.016,12)
for j in range(12):
 a=j*pi/6
 geom(petal,[(.071+r*cos(a)-w*sin(a),y,.043+r*sin(a)+w*cos(a)) for r,w,y in [(.015,0,.448),(.047,-.012,.44),(.064,-.008,.434),(.066,.008,.434),(.043,.011,.447)]],[(0,1,2,3,4)])
assembly('Foxtail')
# A curved rachis with overlapping, tapered spikelets and fine awns.
def stem(t):return Vector((.084+.042*t+.016*t*t,.48+.137*t-.021*t*t,.013*t))
pipe(grass,[(0,0,0),(.013,.25,0),(.045,.38,0),stem(0),stem(.5),stem(1)],.0023,5)
for j in range(29):
 t=j/29;a=j*2.4
 base=stem(t)
 axis=Vector((cos(a),-.36*cos(a),sin(a)))
 width=Vector((-sin(a),0,cos(a)))*(.0036+.002*sin(pi*t))
 mid=base+axis*(.008+.004*sin(pi*t))+Vector((.004,.01,0))
 tip=mid+Vector((.006,.013,0))+axis*.003
 geom(seed,[base,mid-width,mid+axis*.003,mid+width,tip,tip+axis*.008+Vector((.009,.022,0))],[(0,1,2),(0,2,3),(1,4,2),(2,4,3),(2,5,4)],smooth=True)
assembly('Fern')
for j in range(8):
 a=j*.785
 def spot(u,w):
  return (u*.441*cos(a)-w*sin(a),.39*sin(u*2.21),u*.441*sin(a)+w*cos(a))
 pipe(moss,[spot(k*.2,0) for k in range(6)],.003,4)
 for k in range(9):
  t=.15+k*.093
  for s in [-1,1]:
   geom(grass,[spot(t,0),spot(t+.053,s*.035),spot(t+.131,s*(1-t)*.107),spot(t+.093,0)],[(0,1,2,3)])
emit()
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Dawn.blend'))
bpy.ops.export_scene.gltf(filepath=str(here/'Dawn.glb'),export_format='GLB',export_apply=True)
