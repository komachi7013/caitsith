"""Chapter IV. Run skyline_print.py once, then build with Blender -b -P street/skyline.py."""
from pathlib import Path
import json
exec((Path(__file__).resolve().parents[1]/'primitives.py').read_text())
roofs=json.loads((here/'roofs.json').read_text())
tar=None
tiles=material('Terrazzo',tex='tile.jpg',bump='tile_n.jpg',rough=.46)
wall=material('Membrane',tex='cement.jpg',bump='cement_n.jpg',rough=.44,strength=.49)
paint=material('Weathered enamel',tex='enamel.jpg',bump='enamel_n.jpg',rough=.43,metal=.18)
glass=material('Lit offices',tex='skyline.jpg',light=1.38)
sign=material('Lightboxes',tex='skyline.jpg',light=3.2)
ink=material('Safety label',tex='skyline.jpg',light=.22)
metal=material('Zinc','94a6b3',.55,.31)
blue=material('Petrol','226575',.28,.35)
dark=material('Charcoal','192437',.29,.36)
steel=material('Marine steel','47556b',.38,.45)
red=material('Vermilion','bd4530',.18,.39,.32)
yellow=material('Caution','ffb032',.1,.49,.48)
amber=material('Sodium','ffa241',light=4)
ice=material('Fluorescent','8adeff',light=3)
ruby=material('Air traffic','ff1832',light=7)
white=material('Porcelain','f3ebe1',light=.28)
def rod(m,x,y,z,r,h,n=10):pipe(m,[(x,y,z),(x,y+h,z)],r,n)
def hoop(m,x,y,z,r,t,n=32):
 pipe(m,[(x+r*cos(i*2*pi/n),y,z+r*sin(i*2*pi/n)) for i in range(n)],t,6,True)
exec((here/'roof-detail.py').read_text())
def facade(x,z,w,d,h,k,near=False):
 bottom=-14
 box(dark,x,(h+bottom)/2,z,w,h-bottom,d)
 for s in [-1,1]:
  for back in [False,True]:
   width=w if back else d
   for j in range(math.ceil((h-bottom)/14)):
    top=h-14*j-.16;dh=min(13.91,top-bottom)
    if dh<=0:continue
    a=k%4*512;b=(k//4+j)%3*512
    rect=(a,b,min(512,64*round(width/1.13)),min(512,max(36,64*round(dh/1.75))))
    if back:
     vs=[(x+s*i*width/2,top-dh/2+v*dh/2,z+s*(d/2+.013)) for i,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
     geom(glass,vs,[(0,1,2,3)],[uvrect(rect)])
    else:decal(glass,x+s*(w/2+.013),top-dh/2,z,width,dh,rect,s)
  if near:
   for u in [-1,1]:
    box(steel,x+s*w/2,(h+bottom)/2,z+u*d/2,.14,h-bottom,.14)
   for j in range(1,math.floor((h-bottom)/1.75)):
    box(steel,x,h-j*1.75,z+s*d/2,w,.085,.18)
    box(steel,x+s*w/2,h-j*1.75,z,.18,.085,d)
 box(steel,x,h-.1,z,w+.09,.19,d+.09)
assembly('City')
for s in [-1,1]:
 for row in range(5):
  for col in range(8):
   x=s*(15+row*9+random.uniform(-.65,.65))
   z=57-col*8.8+random.uniform(-.65,.65)
   w=random.uniform(5,7.4);d=random.uniform(5,7.3)
   h=random.uniform(-4,11) if row==0 else random.uniform(3,28)
   if z<6 and row==0:h=random.uniform(0,10)
   facade(x,z,w,d,h,random.randrange(12),row==0 and z>4)
   box(steel,x,h+.67,z,w*.48,1.34,d*.52)
   if row<2:
    for q in [-1,1]:
     for j in range(4):
      box(iron,x+q*(w*.24+.006),h+.396+j*.19,z,.044,.059,d*.393)
     box(iron,x+q*.295*w,h+.068,z,.094,.136,d*.614)
   crowns(x,z,w,d,h,row,col)
   if random.random()<.56:
    box(random.choice([amber,ice]),x,h-.34,z+d/2+.036,w,.06,.05)
    rod(steel,x,h+1,z,.06,2.8)
    rod(ruby,x,h+3.8,z,.1,.17)
   if row==0:
    X=x-s*(w/2+.13)
    box(steel,X,h-3.64,z,.22,6,1.56)
    decal(sign,X-s*.12,h-3.64,z,1.54,5.97,(random.randrange(8)*128,1536,128,512),-s)
    for m in range(3):
     box(metal,x+1.7,h+.395,z+m-1,1,.79,.8)
     rod(dark,x+1.7,h+.789,z+m-1,.32,.03,12)
 # streetlights and painted junctions below
 X=s*8.6
 box(dark,X,-14.09,29,6,.18,68)
 for j in range(33):
  z=59-j*2
  box(yellow,X,-13.98,z,.071,.02,.94)
  if j%6==0:
   for k in range(8):box(white,X-2.1+k*.6,-13.98,z,.28,.018,1.36)
   rod(steel,X+s*2.22,-14,z,.045,3.2)
   box(amber,X+s*2.22,-10.8,z,.17,.13,.47)
 for a in [-2.05,2.05]:box(white,X+a,-13.98,29,.044,.02,68)
box(dark,0,-14.3,5,122,.3,122)
# Red and white lattice transmission tower, twin observation decks
assembly('Relay')
for j in range(14):
 def joint(k,a,b):
  r=.17+3.2*(1-k/14)**2
  return (-9.2+a*r,-4+k*2.01,-8+b*r)
 m=red if j<7 or (j//2)%2 else white
 for a in [-1,1]:
  for b in [-1,1]:
   p=joint(j,a,b)
   pipe(m,[p,joint(j+1,a,b)],.094,6)
   pipe(m,[p,joint(j+1,-a,b)],.039,5)
   pipe(m,[p,joint(j+1,a,-b)],.039,5)
   pipe(amber,[p,joint(j+1,a,b)],.102,5) if j<7 else None
   if j in [6,11] and a==b==1:
    box(dark,-9.2,p[1],-8,3.1 if j==6 else 1.76,.78,3.1 if j==6 else 1.76)
    box(ice if j==11 else amber,-9.2,p[1]+.23,-8,3.17 if j==6 else 1.8,.12,3.17 if j==6 else 1.8)
for i in range(7):rod(red if i%2 else white,-9.2,24.1+i*.63,-8,.145-i*.015,.64)
rod(ruby,-9.2,28.52,-8,.12,.22)
assembly('Decks')
for i,f in enumerate(roofs):
 x,y,w=f['x'],f['y'],f['w']
 a,b=f['front'],f['edge'];z=(a+b)/2;d=a-b
 facade(x,z,w,d,y-.09,i,True)
 box(wall,x,y-.055,z,w,.11,d)
 for j in range(1,round(w/1.4)):box(steel,x-w/2+j*1.4,y+.002,z,.009,.004,d)
 for j in range(1,round(d/1.3)):box(steel,x,y+.002,a-j*1.3,w,.004,.009)
 for s in [-1,1]:
  X=x+s*(w/2-.092)
  box(wall,X,y+.13,z,.18,.26,d)
  box(metal,X,y+.28,z,.203,.045,d)
  for u in range(3):
   rod(dark,X-s*.22,y,z+u*.176,.063,.15)
   rod(metal,X-s*.22,y+.15,z+u*.176,.086,.036)
  if i:
   box(steel,s*1.59,y+.037,a-.31,.21,.074,.44)
   box(ice,s*1.59,y+.079,a-.31,.128,.014,.327)
   box(ice,s*1.59,y-.181,a+.064,.48,.072,.054)
  if i<6:
   # Leave a clear take-off lane, with safety rails on the outer spans.
   run=abs(X)-2.54
   for h in [.35,.72]:
    box(blue if i==0 else metal,s*(2.54+run/2),y+h,b+.102,run,.046,.053)
   for j in range(math.ceil(run/.95)+1):
    rod(steel,s*(2.54+run*j/math.ceil(run/.95)),y,b+.102,.029,.72)
   box(dark,s*2.47,y+.142,b+.128,.14,.284,.15)
   box(amber,s*2.47,y+.301,b+.128,.106,.05,.122)
   for j in range(4):box(yellow,s*(2.22-.19*j),y+.009,b+.21,.102,.014,.27)
 if i<6:box(yellow,0,y+.008,b+.127,4.86,.011,.069)
 if i==4:
  # Keep the sign clear of the cistern's feet and its ladder.
  z+=1.12
  box(steel,-3.44,y+.69,z,3.55,1.38,.21)
  for q in [-1,1]:
   box(iron,-3.44,y+.69+q*.55,z+.114,3.58,.041,.089)
   box(iron,-3.44+q*1.76,y+.69,z+.114,.041,1.38,.089)
  decal(sign,-3.44,y+.79,z+.109,3.47,.87,(1024,1536,1024,256))
assembly('FireEscape')
stair_flight(roofs[-1])
assembly('Conditioners')
def condenser(x,y,z):
 compressor(x,y,z)
 for s in [-1,1]:
  box(wall,x+s*.47,y+.069,z,.19,.138,.85)
  box(dark,x+s*.47,y+.16,z,.108,.055,.68)
 box(paint,x,y+.666,z,1.44,.98,.61,.025)
 box(metal,x,y+1.175,z,1.469,.05,.647,.012)
 for j in range(13):
  box(steel,x+.49,y+.315+j*.039,z+.311,.302,.015,.021)
  for s in [-1,1]:box(steel,x+s*.724,y+.344+j*.053,z,.012,.023,.468)
 decal(ink,x+.49,y+.984,z+.312,.346,.088,(1024,1792,1024,256))
 X=x-.184;Y=y+.669;Z=z+.317
 pipe(dark,[(X,Y,Z-.015),(X,Y,Z)],.443,48)
 # Deep shroud with captive grille and recessed swept blades.
 for j in range(3):
  vs=[];faces=[]
  for i in range(17):
   for k in range(7):
    u=k/6;t=i/16
    a=j*2*pi/3+.66*t*t+(.49+.5*t)*u
    r=.05+t*(.37-.025*(2*u-1)**4)
    vs.append((X+r*cos(a),Y+r*sin(a),Z+.016+.012*(1-2*u)*t))
    q=i*7+k
    if k*i:faces.append((q-8,q-1,q,q-7))
  geom(steel,vs,faces,smooth=True)
 for k in range(4):ring(paint,X,Y,Z+.012*k,.446,.009,64)
 pipe(metal,[(X,Y,Z),(X,Y,Z+.06)],.079,24)
 for j in range(13):ring(metal,X,Y,Z+.047,.083+j*.03,.004 if j<12 else .012,56)
 for j in range(6):
  t=pi*j/6
  pipe(metal,[(X+s*.443*cos(t),Y+s*.443*sin(t),Z+.053) for s in [-1,1]],.006,6)
 for u in [-1,1]:
  for v in [-1,1]:
   a=x+u*.681;b=y+.666+v*.449
   pipe(steel,[(a,b,z+.3),(a,b,z+.323)],.014,6)
   box(dark,a,b,z+.323,.014,.003,.002)
   pipe(metal,[(x+u*.47,y+.135,z+v*.366),(x+u*.47,y+.177,z+v*.366)],.026,6)
 for j in range(2):
  a=x+.51-j*.15
  pipe(blue,[(a,y+.52,z-.31),(a,y+.52,z-.48),(a,y+.43,z-.58),(a,y+.06,z-.58),(a,y+.06,z-1.18),(a,y-.01,z-1.22)],.033)
for i,X in [(1,-2.94),(1,-4.52),(3,2.71),(5,2.69)]:
 f=roofs[i];condenser(X,f['y'],(f['front']+f['edge'])/2)
assembly('Cisterns')
def cistern(x,y,z):
 for s in [-1,1]:
  for v in [-1,1]:
   a=x+s*.73;b=z+v*.73
   box(wall,a,y+.114,b,.39,.228,.39)
   box(steel,a,y+.85,b,.131,1.33,.131)
   pipe(steel,[(a,y+.27,b),(x-s*.73,y+1.46,b)],.033)
   pipe(steel,[(a,y+.27,b),(a,y+1.46,z-v*.73)],.033)
  box(steel,x,y+1.52,z+s*.73,2.22,.15,.18)
 tank_fittings(x,y,z)
 rod(tankskin,x,y+1.59,z,1.14,2.36,64)
 for j in range(7):hoop(metal,x,y+1.61+j*.386,z,1.144,.031,48)
 for j in range(12):
  a=j*pi/6
  rod(metal,x+1.143*cos(a),y+1.61,z+1.143*sin(a),.012,2.32,6)
 rod(metal,x,y+3.94,z,1.19,.081,56)
 rod(steel,x,y+4.02,z,.41,.135,24)
 rod(ruby,x,y+4.15,z,.076,.165)
 for s in [-1,1]:
  pipe(metal,[(x+s*.239,y+.1,z+1.29),(x+s*.239,y+4.39,z+1.29),(x+s*.239,y+4.49,z+1.19),(x+s*.239,y+4.49,z+.95),(x+s*.239,y+4,z+.95)],.026)
 for j in range(15):box(metal,x,y+.21+j*.281,z+1.29,.48,.036,.046)
 for j in range(5):
  pipe(yellow,[(x+.39*cos(a*pi/18),y+2+j*.52,z+1.22+.43*sin(a*pi/18)) for a in range(19)],.018,6)
 for j in [-1,0,1]:rod(yellow,x+j*.262,y+2,z+1.22+.43*math.sqrt(1-(j*.67)**2),.012,2.08)
 for s in [-1,1]:
  a=x+s*1.386
  pipe(blue,[(x+s*.97,y+2.12,z),(a-s*.109,y+2.12,z),(a,y+2.011,z),(a,y+.288,z),(a,y+.142,z-.16),(a,y+.142,z-1.94),(a,y,z-2.04)],.071)
  for j in range(4):rod(metal,a,y+.5+j*.429,z,.091,.064)
  ring(red,a,y+.84,z+.17,.15,.018,20)
  pipe(steel,[(a,y+.84,z),(a,y+.84,z+.18)],.025)
  box(red,a,y+.84,z+.17,.29,.022,.022)
cistern(3.41,5.66,39.05)
cistern(-3.51,5.71,23.87)
assembly('Aerials')
for i,x in [(1,2.81),(3,-2.86),(4,2.46)]:
 f=roofs[i];y=f['y'];z=(f['front']+f['edge'])/2
 antenna_base(x,y,z)
 box(wall,x,y+.145,z,.76,.29,.76)
 rod(metal,x,y+.29,z,.046,4.73)
 for s in [-1,1]:
  pipe(steel,[(x,y+3,z),(x+s*.8,y+.03,z+s*1.41)],.011,5)
  if s==1:pipe(dark,[(x+.076,y+.28,z),(x+.076,y+3.42,z),(x+.14,y+3.55,z)],.016)
 for h in [3.53,4.55]:
  pipe(metal,[(x-.6,y+h,z+.48),(x+.6,y+h,z-.48)],.021)
  for j in range(10):
   w=.51-.029*j
   pipe(metal,[(x-.6+j*.13+s*w*.8,y+h,z+.48-j*.104+s*w) for s in [-1,1]],.014,6)
 rod(ruby,x,y+5,z,.052,.113)
 # Dished reflector with a three-strut feed horn
 def point(r,t):return (x+r*cos(t),y+1.7+r*sin(t),z+.16+.53*r*r-.39*r*sin(t))
 for j in range(4):
  for k in range(32):
   vs=[point(.138*r,2*pi*t/32) for r,t in [(j,k),(j+1,k),(j+1,k+1),(j,k+1)]]
   geom(paint,vs,[(0,1,2,3)] if j else [(0,1,2)],smooth=True)
 pipe(metal,[point(.552,k*pi/16) for k in range(32)],.017,6,True)
 for t in range(3):pipe(steel,[point(.55,2*pi*t/3),(x,y+1.91,z+.75)],.013)
 box(white,x,y+1.91,z+.75,.111,.113,.181)
for j in range(3):
 x=-2.35-j*.286
 pipe(blue,[(x,5.115,17.2),(x,5.37,17.2),(x,5.52,17.36),(x,5.52,20.62),(x,5.37,20.78),(x,5.115,20.78)],.098,16)
 for z in [17.47,18.42,19.4,20.45]:
  pipe(metal,[(x,5.52,z),(x,5.52,z+.083)],.119,16)
  for s in [-1,1]:
   rod(iron,x+s*.117,5.207,z+.041,.012,.324,6)
   anchor(x+s*.117,5.513,z+.041)
  box(iron,x,5.388,z+.041,.263,.035,.113)
for z in [17.511,18.461,19.441,20.491]:
 box(wall,-2.636,5.168,z,.997,.076,.211)
box(steel,-2.232,5.509,18.954,.031,.168,.592)
placard(-2.214,5.509,18.954,.58,.149,3,1)
emit()
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Skyline.blend'))
bpy.ops.export_scene.gltf(filepath=str(here/'Skyline.glb'),export_format='GLB',export_apply=True)
