"""Tsukimi Yokocho. Blender source in metres. Camera travels from +Z to -Z."""
from pathlib import Path
exec((Path(__file__).resolve().parents[1]/'primitives.py').read_text())
tar=None
tiles=material('Indigo tiles',rough=.34,tex='tile.jpg',bump='tile_n.jpg')
wall=material('Storm concrete',tex='cement.jpg',bump='cement_n.jpg')
wood=material('Smoked oak',tex='timber.jpg',bump='timber_n.jpg')
sign=material('Lightboxes',light=1.55,tex='market.png')
steel=material('Anodised','8d969b',.66,.31)
dark=material('Gunmetal','292638',.33,.36)
black=material('Enamel','100f1b',.1,.46)
glass=material('Blue glass','1b334b',.48,.14)
red=material('Crimson linen','991d1a')
blue=material('Indigo linen','182f4b')
green=material('Teal linen','125557')
brass=material('Aged brass','c58239',.45,.28)
ceramic=material('Porcelain','ffe0a5',.03,.24)
paper=material('Kraft paper','ba854d')
warm=material('Tungsten','ffb055',light=3.3)
cool=material('Ice','48daff',light=3)
ruby=material('Red lantern','ff3921',light=2.45)
pink=material('Rose neon','ff3078',light=3)
jade=material('Mint','58f9cd',light=2.4)
soft=material('Shoji','ffa457',light=.74)
amber=material('Bottle','633621',.17,.19)
sake=material('Sake','184733',.11,.21)
leaf=material('Leaves','447337')
def cyl(m,x,y,z,r,h,n=12):pipe(m,[(x,y-h/2,z),(x,y+h/2,z)],r,n)
def lantern(x,y,z,m,r=.157):
 # ribbed paper between two lacquered caps
 for j in range(-4,5):
  cyl(m,x,y+j*r*.32,z,r*(1-.018*j*j),r*.304,12)
 for h in [-1.47,1.47]:cyl(black,x,y+h*r,z,r*.62,.045)
 cyl(dark,x,y+r*1.49+.098,z,.009,.2,6)
def crate(x,z):
 box(paper,x,.294,z,.89,.588,.74,.008)
 box(wood,x,.296,z,.137,.594,.747)
 box(ceramic,x-.196,.33,z+.372,.211,.122,.004)
 for j in range(14):box(black,x-.257+j*.009,.33,z+.375,.002+(j%3)*.001,.086,.003)
exec((here/'shopfront.py').read_text())

def shop(i,s,z):
 # local depth measured from the open counter towards the kitchen
 def b(m,x,y,t,w,h,d,r=0):box(m,s*(4.86+x),y,z+t,w,h,d,r)
 cloth=[red,blue,blue,green,red,blue,green,black][i]
 neon=[ruby,cool,warm,pink,ruby,warm,jade,pink][i]
 H=[12,8,17,11,9,15,11,16][i]
 b(wall if i%2 else tiles,1.69,H/2+1.65,0,3.6,H-3.3,5.48)
 b(tiles,2.25,1.58,0,.15,3.2,5.5)
 b(wood,1,.069,0,2.48,.135,5.49)
 for q in (-1,1):
  b(wood,1,1.65,q*2.685,2.48,3.3,.12)
  b(brass,-.245,1.35,q*2.58,.063,2.7,.047)
  b(wood,-.04,1.38,q*1.58,.136,2.75,.134)
  for k in range(8):b(wood,-.082,1.31,q*(1.68+k*.119),.063,2.54,.047)
  b(soft,.025,1.32,q*2.09,.03,2.54,.91)
  for y in [.3,1.2,2.1]:b(wood,-.11,y,q*2.06,.063,.05,.97)
 b(wood,.42,.51,0,.6,.94,3.17)
 b(brass,.4,.88,0,.69,.04,3.22)
 b(wood,.34,1.04,0,.99,.105,3.26,.016)
 b(steel,1.85,.59,0,.61,1,4.35)
 for y in [1.29,1.75,2.21]:
  kitchen=i in [0,1,4]
  shelf=not kitchen or y==1.29
  if shelf:
   b(wood,2,y,0,.42,.067,4.27)
   b(warm,1.98,y-.05,0,.024,.022,4.1)
  for k in range(16):
   x=s*6.78;t=z-1.96+.26*k;h=random.uniform(.17,.26);m=random.choice([sake,amber,ceramic])
   if not shelf or (kitchen and 1<k<14) or (i in [3,6] and y!=1.29) or (i in [2,5] and y==1.29):continue
   cyl(m,x,y+.036+h/2,t,.054,h,7);cyl(m,x,y+.064+h,t,.022,.072,7)
   cyl(ceramic if k%3 else red,x,y+.117,t,.055,.079,7)
   decal(printstock,x-s*.056,y+.117,t,.071,.076,((k+i)%8*256,1536,256,256),-s)
   cyl(brass,x,y+.099+h,t,.023,.02,7)
 for j in ([] if i in [1,4] else range(-1,2)):
  t=z+j*.93; x=s*4.48
  cyl(steel,x,.35,t,.033,.65);cyl(black,x,.16,t,.17,.052)
  cyl(cloth,x,.707,t,.211,.081,20)
  if i not in [0,5]:cyl(ceramic,s*5.045,1.126,t,.127,.069)
  if i==2:
   for u in [-.016,.016]:b(brass,.22,1.274,j*.93+u,.364,.008,.008)
  cyl(black,s*5.25,2.52,t,.008,.6)
  cyl(brass,s*5.25,2.24,t,.18,.128);cyl(warm,s*5.25,2.17,t,.149,.027)
 b(wood,-.12,2.64,0,.23,.12,5.31)
 b(cloth,-.43,2.74,0,1.16,.112,5.36)
 b(cloth,-.98,2.68,0,.084,.259,5.4)
 b(neon,-1.029,2.738,0,.026,.022,5.37)
 for j in ([-2.14,2.14] if i%2 else [-2.21,-1.65,1.65,2.21]):
  lampion(i,s,s*4.08,2.106,z+j,.143 if i in [3,6] else .18)
 b(dark,-.29,3.32,0,.59,1.02,4.46,.023)
 decal(sign,4.265*s,3.32,z,4.36,.95,(i%2*1024,i//2*256,1024,256),-s)
 # Fascia extrusions, fixings and enamel seams.
 for q in [-1,1]:
  b(brass,-.602,3.32+.482*q,0,.035,.026,4.42)
  b(steel,-.6,3.32,2.194*q,.031,.962,.031)
  for h in [2.9,3.74]:
   pipe(steel,[(4.244*s,h,z+2.14*q),(4.27*s,h,z+2.14*q)],.022,8)
 # projecting light boxes with steel hanging brackets
 y=3.63+i%3*.38
 b(black,-1.39,y,2.28,.979,2.48,.225,.029)
 for h in [y-1.14,y+1.14]:b(steel,-.86,h,2.28,1.84,.069,.07)
 b(neon,-1.39,y,2.28,.945,2.42,.231)
 decal(sign,3.47*s,y,z+2.398,.88,2.36,(i*256,1024,256,640))
 for side in (-1,1):b(neon,-1.39+side*.49,y,2.28,.014,2.42,.122)
 # Shop-specific street furniture and kitchen frontage.
 if i in [0,1,4,5]:
  b(wood,-1.14,.66,1.56,.64,1.23,.16,.014)
  decal(sign,3.72*s,.69,z+1.645,.567,1.05,(i*256,1664,256,384))
  for k in [-1,1]:b(wood,-1.14+k*.23,.175,1.56,.045,.35,.39)
 else:
  # potted bamboo and a recessed brass menu frame
  b(brass,-.194,1.44,2.018,.1,1.18,.69)
  decal(sign,4.61*s,1.44,z+2.018,.62,1.11,(i*256,1664,256,384),-s)
  for j in range(2):
   x=s*(3.74+j*.27);zz=z+1.56-j*.36
   cyl(wood,x,.272,zz,.176,.398,14);cyl(brass,x,.452,zz,.19,.048,14)
   for k in range(8):
    A=random.random()*6.28;h=random.uniform(.75,1.44)
    X=x+cos(A)*.22;Z=zz+sin(A)*.22
    pipe(leaf,[(x,.46,zz),(X,h,Z)],.01,5)
    for n in range(5):
     a=A+n*2.38;Y=h-.095*n
     vs=[(X,Y,Z),(X+.144*cos(a)-.057*sin(a),Y+.084,Z+.144*sin(a)+.057*cos(a)),(X+.335*cos(a),Y+.02,Z+.335*sin(a)),(X+.144*cos(a)+.057*sin(a),Y+.084,Z+.144*sin(a)-.057*cos(a))]
     geom(leaf,vs,[(0,1,2,3),(3,2,1,0)])
 if i in [3,6,7]:
  # brass window mullions, half-height cafe fronts and striped valances
  b(wood,-.12,.502,0,.11,.94,3.23)
  for j in range(-3,4):b(brass,-.16,1.72,j*.51,.04,1.69,.043)
  for h in [.99,1.68,2.34]:b(brass,-.16,h,0,.043,.041,3.14)
  for j in range(17):b(ceramic,-1.029,2.598,-2.55+j*.318,.028,.131,.124)
  for j in range(-1,2):
   cyl(ceramic,s*4.91,1.166,z+j*.86,.055,.145)
   cyl(black,s*4.91,1.24,z+j*.86,.048,.005)
 else:
  curtains(i,s,z,b)
  # open charcoal grill / stockpot with stacked bowls
  if i in [1,4]:
   b(steel,-.76,.56,-.56,.66,.93,1.76,.018)
   b(black,-.76,1.04,-.56,.71,.08,1.81)
   grille(i,s,z,b)
   cyl(steel,s*4.1,1.272,z+.055,.257,.4,24);cyl(dark,s*4.1,1.471,z+.055,.226,.018,24)
   for j in range(5):b(dark,-1.098,.35+.049*j,-.83,.015,.017,.69)
  else:
   for q in [-1,1]:
    for j in range(7):cyl(ceramic,s*4.979,1.129+j*.042,z+q*1.265,.14,.033)
 counter(i,s,z,b)
 backbar(i,s,z,b)
 for floor in range(int((H-3.8)/2.7)):
  h=4.98+floor*2.7
  b(dark,-.19,h,0,.18,1.76,4.75)
  for k in range(6):
   t=-1.94+k*.776
   b(random.choice([glass,glass,glass,soft]),-.292,h,t,.042,1.55,.72)
   b(steel,-.357,h-.29,t,.055,.054,.76)
  b(wall,-.316,h-.894,0,.5,.123,5.5)
  if floor%2==0:
   b(steel,-.6,h-.31,0,.036,.042,5.47)
   for j in range(24):b(dark,-.6,h-.62,-2.64+j*.23,.026,.65,.022)
 cyl(steel,s*4.47,H/2+.2,z-2.61,.053,H)
assembly('Yokocho')
for s in [-1,1]:
 for j in range(4):shop(j+(4 if s==1 else 0),s,29.25-5.5*j)
 for j in range(44):
  z=10.25+j*.5
  box(wall,s*4.32,.038,z,1.28,.076,.496)
  box(dark,s*3.6,.003,z,.145,.006,.49)
  for k in range(6):box(steel,s*3.6,.007,z-.2+.08*k,.146,.009,.018)
 for z in [10.15,31.86]:
  cyl(dark,s*2.78,2.43,z,.11,4.86)
  cyl(brass,s*2.78,.28,z,.18,.56)
  cyl(cool,s*2.78,2.52,z,.113,3.46)
  box(tiles,s*4.5,4.5,z,3.1,9,.31)
  for k in range(13):box(wood,s*(3.09+k*.222),1.46,z,.076,2.88,.379)
  box(warm,s*3.81,3.13,z,.96,.068,.395)
 if s==1:continue
 for z in [13.9,20.9,27.9]:
  pts=[(j*.41,4.03+.011*j*j,z) for j in range(-11,12)]
  pipe(black,pts,.016,6)
  for j in range(-5,6):lantern(j*.76,3.63+.037*j*j,z,ruby if j%3 else warm,.114)
for z in [10.15,31.86]:
 box(dark,0,4.33,z,5.99,.49,.36)
 for y in [4.08,4.58]:box(pink,0,y,z,6,.044,.41)
 box(blue,0,4.35,z,3.89,1.09,.51,.041)
 for y in [3.81,4.89]:box(cool,0,y,z,3.86,.022,.53)
crate(1.99,27.86);crate(2.12,13.25)
# service lane and box yard
assembly('ServiceCourt')
box(wall,0,5,43.19,6,10,.4)
for s in [-1,1]:
 box(tiles if s<0 else wall,s*3.9,5.45,37.54,3,10.9,11.15)
 box(wood,s*2.37,.34,37.56,.102,.68,11.13)
 for i in range(4):
  z=33.21+i*2.69
  box(dark,s*2.325,1.98,z,.102,1.87,2.05)
  box(soft if (i+s)%3==0 else glass,s*2.261,2.06,z,.042,1.48,1.78)
  for j in range(12):box(steel,s*2.199,2.06,z-.87+j*.158,.041,1.64,.027)
  box(steel,s*2.136,3.07,z,.65,.067,2.32)
  cyl(steel,s*2.225,4.5,z+1.19,.063,9)
  for k in range(4):cyl(dark,s*2.225,.4+k*1.5,z+1.19,.083,.065)
  for y in [4.4,7.26]:box(glass,s*2.36,y,z,.115,1.58,1.94)
 for i in range(22):box(wall,s*2.19,.042,32.26+i*.5,.441,.084,.491)
 for j in range(5):
  pipe(dark,[(s*2.09,3.67+j*.11,z) for z in [32,36,40,43]],.023)
# Service court deliveries are linked in Details.glb.
for k in range(6):pipe(dark,[(x*.24,5+.029*x*x+k*.08,36+k*.25+.07*x) for x in range(-10,11)],.015)
emit()
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Yokocho.blend'))
bpy.ops.export_scene.gltf(filepath=str(here/'Yokocho.glb'),export_format='GLB',export_apply=True)
