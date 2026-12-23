"""Room 203. Game metres, Y up. Floor level 2.50."""
from pathlib import Path
exec((Path(__file__).resolve().parents[1]/'primitives.py').read_text())
tiles=tar=None
steel=material("Chrome","bbbaba",.7,.24)
def fabric(name,rough=.74):return material(name,rough=rough,tex=name+'.jpg',bump=name+'_n.jpg')
wall=fabric('plaster')
oak=fabric('oak',.4)
cloth=fabric('loom')
linen=fabric('linen')
rug=material('Kilim',tex='rug.jpg',bump='loom_n.jpg')
paper=material('Letterpress',tex='paper.png')
printwork=material('Room stationery',tex='living.png',rough=.61)
brocade=material('Jacquard linen',tex='living.png',rough=.87)
pages=material('Ivory pages','dfcca6',rough=.94)
def artwork(x,y,w,h):return (x,y*2,w,h*2)
dark=material('Smoked walnut','472a21',rough=.45)
ink=material('Graphite','191b20',rough=.42)
gold=material('Aged brass','c28c4e',.68,.32)
white=material('Porcelain','f7e6cd',rough=.2)
jade=material('Celadon','6ca593',rough=.18)
rust=material('Clay','ab5136')
leaf=material('Leaves','305938',rough=.37)
tip=material('New growth','74944b')
trim=material('Welting','183a38')
silk=material('Washi','ffcc86',light=2.6)
led=material('Tuning','ff881e',light=4)
books=[material('Jacket',c) for c in '924434 dbad5b 297077 dcd2b5 6b7862 30374d 814451'.split()]
def lathe(m,x,y,z,profile,n=40):
 vs=[];fs=[]
 for k,(h,r) in enumerate(profile):
  for i in range(n):
   a=2*pi*i/n;vs.append((x+r*cos(a),y+h,z+r*sin(a)))
   u=k*n+i;v=k*n+(i+1)%n
   if k:fs.append((u-n,u,v,v-n))
 geom(m,vs,fs,smooth=True)
def arc(x,y,z,a,b,n=48):
 return [(x+a*cos(i*2*pi/n),y,z+b*sin(i*2*pi/n)) for i in range(n)]
def pot(m,x,y,z,r,h):
 lathe(m,x,y,z,[(0,0),(0,.72*r),(.02*h,.79*r),(.95*h,r),(h,r),(h,.93*r),(.92*h,.9*r),(.9*h,0)])
def plant(x,y,z,r):
 pot(white,x,y,z,r,r*1.5)
 pot(dark,x,y+1.41*r,z,r*.88,.01)
 # The game uses instanced Poly Haven foliage fitted to this soil level.
assembly('203 • shell')
box(dark,5.29,2.46,-5.6,4.45,.06,4.65)
for i in range(29):
 x=3.07
 while x<7.51:
  w=min(random.uniform(.85,1.85),7.515-x)
  box(oak,x+w/2,2.49,-3.361-i*.161,w-.001,.02,.16,.001)
  x+=w
for z in [-7.999,-3.22]:
 box(wall,5.25,3.91,z,4.5,2.86,.13)
 box(dark,5.29,2.55,z+(.075 if z<-5 else -.075),4.45,.1,.026,.004)
for x in [3.078,7.5]:
 box(dark,x,2.55,-6.92,.03,.1,2.01)
 box(dark,x,2.55,-3.65,.03,.1,.73)
box(wall,7.59,3.91,-5.62,.15,2.86,4.8)
for z,d in [(-3.63,.81),(-6.94,2.1)]:box(wall,3,3.91,z,.13,2.86,d)
box(wall,3,4.75,-4.96,.14,1.17,2)
# Shared skylight well above the tallest bookcase in 203.
for l,r,b,f in [(3,5.54,-8.1,-3.1),(7.21,7.5,-8.1,-3.1),(5.54,7.21,-8.1,-7.96),(5.54,7.21,-6.58,-3.1)]:
 box(wall,(l+r)/2,5.4,(b+f)/2,r-l,0.13,f-b)
for x in [5.51,7.24]:box(oak,x,5.309,-7.27,.068,.054,1.53,.006)
for z in [-7.994,-6.546]:box(oak,6.375,5.309,z,1.7,.054,.068,.006)
for x in [5.68,7.07]:
 box(gold,x,5.27,-6.546,.123,.036,.077,.006)
box(dark,7.5,2.55,-4.96,.03,.1,2)
box(oak,7.481,3.51,-3.889,.048,2.02,.91,.009)
for z in [-3.422,-4.36]:box(dark,7.445,3.52,z,.065,2.08,.052,.005)
box(dark,7.445,4.56,-3.89,.065,.055,1)
box(gold,7.448,3.42,-4.23,.028,.193,.069,.008)
pipe(gold,[(7.44,3.44,-4.23),(7.39,3.44,-4.23),(7.39,3.44,-4.08)],.015)
for z in [-6.05,-3.89]:
 for j in range(9):
  a=z+(j-4)*.044
  pipe(books[4],[(3.167,4.56,a),(3.16+.028*sin(j*2),3.47,a),(3.19,2.56,a)],.036,12)
pipe(gold,[(3.17,4.59,-6.34),(3.17,4.59,-3.59)],.015)
for i,z in enumerate([-5.18,-6.24]):
 box(dark,7.48,4.06,z,.06,1.24,.91,.009)
 decal(paper,7.446,4.06,z,.859,1.19,(1024*i,0,1024,1430),-1)
box(white,4,4,-7.92,.645,.39,.02)
decal(paper,4,4,-7.906,.64,.39,(0,1430,1024,618))
assembly('Night desk • wall clock')
pipe(oak,[(4.37,4.365,-3.3),(4.37,4.365,-3.418)],.269,64)
pipe(books[3],[(4.37,4.365,-3.417),(4.37,4.365,-3.42)],.246,64)
ring(gold,4.37,4.365,-3.426,.25,.007)
for i in range(60):
 a=i*pi/30
 pipe(ink,[(4.37-r*sin(a),4.365+r*cos(a),-3.425) for r in [.227,.219 if i%5 else .19]],.002 if i%5 else .006,5)
pipe(gold,[(4.37,4.365,-3.423),(4.37,4.365,-3.46)],.019,16)
# Local pivots. The runtime drives both hands from the saved chapter hour.
for name,r,w in [('HourHand',.136,.012),('MinuteHand',.192,.007)]:
 assembly(name)
 pipe(ink,[(0,-.028,0),(0,r,0)],w,8)
assembly('Mantel')
box(oak,5.805,4.027,-3.449,1.31,.038,.31,.007)
for x in [5.336,6.242]:
 box(dark,x,3.948,-3.325,.047,.163,.065)
 pipe(gold,[(x,3.88,-3.327),(x,4.017,-3.547)],.008)
for i in range(4):box(books[i],5.831+.027*sin(i*3),4.068+.044*i,-3.44,.342,.044,.213,.004)
plant(6.274,4.046,-3.477,.074)
lathe(jade,5.404,4.046,-3.476,[(0,.054),(.013,.072),(.102,.108),(.16,.097),(.23,.044),(.28,.038),(.299,.052),(.307,.038),(.289,.033)])
for i in range(5):
 u=5.401+.088*sin(i*3.7)
 h=4.45+i*.036
 pipe(tip,[(5.402,4.32,-3.475),(u,h,-3.475)],.002)
 for j in range(6):
  pipe(books[1],[(u,h,-3.472),(u+.023*cos(j*pi/3),h+.023*sin(j*pi/3),-3.49)],.011)
box(white,6.924,3.773,-3.318,.21,.303,.059,.01)
box(ink,6.924,3.808,-3.35,.166,.123,.009)
for i in range(5):box(steel,6.856+i*.034,3.69,-3.35,.025,.018,.01)
# Slippers by the door
for x in [6.809,7.044]:
 potbase=arc(x,2.52,-3.737,.09,.178)
 geom(dark,potbase,[tuple(range(47,-1,-1))])
 pipe(oak,potbase,.012,6,True)
 vs=[];fs=[]
 for j in range(10):
  for i in range(19):
   a=i*pi/18
   vs.append((x+.087*cos(a)*(1-.002*j*j),2.521+.079*sin(a)*(1-.008*j*j),-3.735+.016*j))
   u=19*j+i
   if i and j:fs.append((u-20,u-19,u,u-1))
 geom(linen,vs,fs,smooth=True)
assembly('Handwoven rug')
geom(rug,[(4,2.506,-4.37),(6.79,2.506,-4.37),(6.79,2.506,-6.94),(4,2.506,-6.94)],[(0,1,2,3)],[uvrect((0,0,2048,2048))])
for j in range(160):
 z=-6.93+j*.016
 pipe(books[3],[(4,2.505,z),(3.925+random.random()*.02,2.504,z+.006*sin(j))],.0027,4)
assembly('Modular bookcase')
for i,x in enumerate([3.89,5.14,6.39]):
 h=.61+i*.59
 box(dark,x,2.5+h/2,-7.87,1.24,h,.059)
 for side in [-1,1]:box(oak,x+side*.599,2.5+h/2,-7.51,.042,h,.8,.005)
 for j in range(i+2):
  y=2.5+j*.59
  box(oak,x,y,-7.51,1.21,.04,.8,.006)
  if j>i:continue
  box(oak,x,y+.29,-7.51,.03,.56,.77,.003)
  for s in [-1,1]:
   if j==0 and (s==1 or i==1):
    box(oak,x+s*.298,y+.294,-7.16,.546,.524,.066,.008)
    box(gold,x+s*.298,y+.36,-7.104,.16,.014,.049,.003)
   else:
    u=x+s*.298-.259
    while u<x+s*.298+.19:
     m=random.choice(books);w=random.uniform(.022,.073);b=random.uniform(.264,.432)
     z=-7.218-random.random()*.043
     box(m,u+w/2,y+.02+b/2,z-.13,w,b,.26,.004)
     for t in [.05,.063,b-.018]:box(gold,u+w/2,y+t,z+.001,w*.92,.004,.002)
     title=int((u*107+b*127))%16
     decal(printwork,u+w/2,y+.02+b*.5,z+.002,w*.91,b*.89,artwork(title*128,0,128,512))
     box(pages,u+w/2,y+.02+b,z-.138,w*.85,.003,.23)
     if w>.04:
      for dx in [-1,1]:box(m,u+w/2+dx*w*.46,y+.02+b,z-.13,.003,.006,.249)
     u+=w+.003
# Hifi receiver and turntable on a separate end cabinet
box(oak,7.247,2.897,-7.48,.45,.794,.74,.01)
box(ink,7.24,3.38,-7.4,.406,.159,.54,.009)
box(gold,7.24,3.38,-7.124,.4,.143,.018,.005)
box(ink,7.18,3.4,-7.111,.23,.051,.008)
for i in range(16):box(led,7.08+i*.013,3.4,-7.103,.003,.022 if i%3 else .038,.003)
for x in [7.34,7.403]:pipe(steel,[(x,3.38,-7.12),(x,3.38,-7.08)],.026,24)
for j in range(6):box(ink,7.062+j*.014,3.46,-7.37,.006,.003,.315)
for j in range(5):box(steel,7.102+j*.034,3.335,-7.107,.021,.013,.019,.002)
for x in [7.068,7.415]:
 for y in [3.326,3.435]:pipe(steel,[(x,y,-7.112),(x,y,-7.108)],.004,6)
plant(7.237,3.46,-7.4,.091)
# Slotted album rack on the rear half of the receiver.
box(dark,7.234,3.472,-7.606,.351,.025,.131)
for j in range(5):
 box(books[j],7.228+.013*sin(j),3.642,-7.649+j*.024,.298,.317,.022,.003)
decal(printwork,7.218,3.64,-7.54,.283,.296,artwork(1696,512,352,512))
assembly('Sofa • moss')
def cushion(m,x,y,z,w,h,d,lean=0,ex=.34):
 def sp(a):return math.copysign(abs(a)**ex,a)
 def point(a,b):
  t=sp(sin(b))
  u=sp(cos(a))*sp(cos(b));v=sp(sin(a))*sp(cos(b))
  # Shallow compression at the supported centre, tighter creases near seams.
  fold=sin(13*v+3*u+z)*.004+sin(21*u+v)*.002
  sink=(.018*(1-u*u)*(1-v*v)-fold)*max(t,0) if h<.2 else 0
  tuck=0
  if h>.5 and w<.3:
   tuck=.024*sum(math.exp(-((v-q)**2+t*t)*27) for q in [-.47,.47])
  if ex>.5:tuck+=.013*sin(15*v+t*4)*abs(t)**4+.006*sin(19*t+v)*v**4
  return (x+w*.5*u+lean*t+tuck*max(-u,0),y+t*h*.5-sink,z+d*.5*v)
 vs=[];fs=[]
 for j in range(21):
  for i in range(48):
   vs.append(point(i*pi/24,(j-10)*pi/20))
   u=j*48+i;v=j*48+(i+1)%48
   if j:fs.append((u-48,u,v,v-48))
 if ex>.5:
  start=672 if m==books[0] else 1184
  uv=[((start+256+246*(p[2]-z)*2/d)/2048,.25+.477*(p[1]-y)/h) for p in vs]
  geom(brocade,vs,fs,[[uv[n] for n in f] for f in fs],smooth=True)
 else:geom(m,vs,fs,smooth=True)
 for b in [-.78,.78]:
  pipe(trim if m==cloth else books[1],[point(i*pi/32,b) for i in range(64)],.004,6,True)
for x in (6.65,7.35):
 for z in (-4.71,-6.65):
  pipe(dark,[(x,2.5,z),(x,2.72,z)],.042)
box(cloth,6.99,2.708,-5.68,.97,.226,2.28,.052)
box(cloth,7.383,3.056,-5.68,.194,.819,2.242,.066)
for z in [-4.64,-6.72]:cushion(cloth,6.989,2.949,z,.96,.53,.205)
for z in [-5.215,-6.145]:
 cushion(cloth,6.89,2.912,z,.81,.194,.924)
 cushion(cloth,7.235,3.256,z,.253,.61,.92,.066)
 for a in [-.216,.216]:
  pipe(trim,[(7.129,3.256,z+a),(7.159,3.256,z+a)],.017,16)
cushion(linen,6.99,3.228,-6.316,.268,.481,.473,.091,.6)
cushion(books[0],6.988,3.219,-5.011,.267,.46,.451,.073,.58)
# Throw draped over arm, with individual tassels
for i in range(42):
 x=6.61+i*.012
 path=[(x,3.017,-4.899),(x,3.078,-4.769),(x,3.194,-4.733),(x,3.23,-4.662),(x,3.222,-4.56),(x,3.186,-4.51),(x,2.771+.022*sin(i*.2),-4.49)]
 path=[(u,v+.006*sin(i*.63),w+.012*cos(i*.61)) for u,v,w in path]
 pipe(books[3] if i%16<3 else linen,path,.009,6)
 if i%2:pipe(books[3],[path[-1],(x,2.677+.012*cos(i),-4.48)],.003)
assembly('Tea table')
for x in [4.657,5.882]:
 for z in [-3.65,-4.55]:
  pipe(dark,[(x,2.5,z),(x,2.825,z)],.041,12)
box(oak,5.27,2.827,-4.1,1.48,.066,1.13,.028)
for i in range(3):
 x=5.69+.019*sin(i*3)
 box(books[i+3],x,2.876+i*.032,-3.89,.38,.032,.284,.005)
 box(books[3],x,2.876+i*.032,-3.89,.384,.024,.275)
# Up-facing cover, oriented to a reader seated on the rug.
geom(printwork,[(5.855,2.957,-4.025),(5.495,2.957,-4.025),(5.495,2.957,-3.75),(5.855,2.957,-3.75)],[(0,1,2,3)],[uvrect(artwork(0,512,672,512))])
for j in range(3):
 for k in range(5):
  box(pages if k%2 else books[3],5.69+.019*sin(j*3),2.866+j*.032+.004*k,-4.028,.374,.002,.002)
# A small remote beside the magazines, within the table footprint.
box(ink,5.804,2.875,-4.317,.087,.029,.251,.01)
for j in range(5):
 for k in range(3):
  pot(rust if j==0 and k==0 else pages if j==2 else books[4],5.778+k*.026,2.889,-4.415+j*.032,.009,.005)
pipe(gold,arc(5.804,2.892,-4.247,.026,.026),.003,5,True)
pot(books[4],5.804,2.889,-4.247,.018,.005)
plant(4.782,2.86,-3.813,.094)
for x in [5.612,5.723]:
 pipe(ink,arc(x,2.960,-3.91,.05,.036),.003,7,True)
 pipe(gold,[(x+.047,2.960,-3.91),(x-.042,2.960,-3.824)],.003)
pipe(gold,[(5.65,2.961,-3.91),(5.69,2.961,-3.91)],.004)
pot(dark,5.12,2.86,-4.578,.085,.007)
for r in [.069,.08]:
 pipe(gold,arc(5.12,2.867,-4.578,r,r),.0009,5,True)
assembly('Mug')
lathe(white,0,0,0,[(-.065,0),(-.065,.052),(-.058,.059),(.06,.068),(.065,.066),(.065,.062),(.06,.061),(-.048,.054),(-.051,0)])
pipe(white,[(.057+.052*sin(i*pi/20),.043*cos(i*pi/20),0) for i in range(21)],.009,12)
for y in [-.045,-.034]:pipe(jade,arc(0,y,0,.061,.061),.0027,8,True)
# The rim and inner tea stain ride the same movable pivot as the mug.
pipe(gold,arc(0,.064,0,.064,.064),.0012,6,True)
pipe(rust,arc(0,-.031,0,.055,.055),.0009,6,True)
assembly('Lamps')
for x,y,z,r in [(5.21,4.8,-5.55,.322),(3.454,3.642,-6.502,.184)]:
 if x<4:
  pot(ink,x,2.5,z,.167,.034)
  pipe(gold,[(x,2.53,z),(x,y,z)],.017)
  pipe(ink,[(x,2.51,z),(3.28,2.509,-6.607),(3.156,2.51,-6.813),(3.092,2.73,-6.89)],.006)
  box(white,3.081,2.74,-6.89,.032,.143,.089,.004)
 else:pipe(ink,[(x,5.335,z),(x,y,z)],.009)
 profile=[]
 for j in range(33):
  a=(j-16)*.079;h=r*sin(a);w=r*cos(a)
  profile.append((h,w))
  if j%2==0:pipe(books[1],arc(x,y+h,z,w,w),.002,5,True)
 lathe(silk,x,y,z,profile,64)
 pipe(gold,[(x,y+r*.904,z),(x,y+r*1.061,z)],r*.165,24)
emit()
for name,z,angle in [('HourHand',-3.435,11*pi/6),('MinuteHand',-3.447,0)]:
 hand=bpy.data.collections[name].objects[0]
 hand.name=name
 hand.location=xyz((4.37,4.365,z))
 hand.rotation_euler.y=-angle
pivot=bpy.data.objects.new('TeaCup',None)
scene.collection.objects.link(pivot);pivot.location=xyz((5.12,2.9313,-4.578))
for obj in bpy.data.collections['Mug'].objects:obj.parent=pivot
bpy.ops.export_scene.gltf(filepath=str(here/'Apartment.glb'),export_format='GLB',export_apply=True,export_animations=False,export_yup=True)
scene.world=bpy.data.worlds.new('After midnight')
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value=(.022,.042,.107,1)
bg.inputs['Strength'].default_value=.69
scene.render.engine='CYCLES'
scene.cycles.samples=14
scene.cycles.use_denoising=True
scene.cycles.max_bounces=5
scene.render.resolution_x=1440;scene.render.resolution_y=900
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
def aim(o,p):
 o.rotation_euler=(Vector(xyz(p))-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,p,target,co,power,radius):
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.color=color(co);data.shape='DISK';data.size=radius
 o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);o.location=xyz(p);aim(o,target)
light('Window',(2.76,3.672,-4.96),(6,3,-5.4),'75bfff',145,2.1)
light('Paper lantern',(5.21,4.464,-5.55),(5.4,2.5,-5.6),'ffd19b',55,1.31)
light('Reading lamp',(3.565,3.63,-6.33),(4,3.4,-7.6),'ffb45a',23,.53)
light('Neon',(2.93,3.13,-4.47),(5,2.8,-3.7),'fd598c',38,1)
for name,p,target,lens in [('Living',(3.22,3.55,-4.255),(5.83,3.518,-5.98),19),('Shelf',(5.84,3.349,-4.81),(4.869,3.49,-7.59),25),('Tea',(4.64,3.124,-5.08),(5.222,2.97,-4.534),41)]:
 cam=bpy.data.objects.new(name,bpy.data.cameras.new(name));scene.collection.objects.link(cam)
 cam.location=xyz(p);aim(cam,target);cam.data.lens=lens;cam.data.clip_start=.018
 if name=='Living':scene.camera=cam
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  space=area.spaces.active;space.region_3d.view_perspective='CAMERA';space.overlay.show_overlays=False;space.shading.color_type='TEXTURE'
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Apartment.blend'))
