"""Create the editable night alley and its GLB. Coordinates in metres, Y up, facing -Z."""
from pathlib import Path
exec((Path(__file__).resolve().parents[1]/'primitives.py').read_text())
steel=material('Brushed steel','87939d',.65,.31)
dark=material('Blued steel','343844',.42,.43)
edge=material('Aluminium','cbd4db',.68,.29)
black=material('Rubber','101421',0,.83)
bronze=material('Oxidized copper','804e34',.58,.57)
red=material('Vermilion enamel','ba1527',.29,.19)
blue=material('Petrol','164868',.24,.33)
cream=material('Service enamel',metal=.15,rough=.39,tex='enamel.jpg',bump='enamel_n.jpg')
wall=material('Cast concrete',tex='cement.jpg',bump='cement_n.jpg',strength=1.15)
tiles=material('Porcelain tile',rough=.32,tex='tile.jpg',bump='tile_n.jpg')
wood=material('Charred cedar',tex='timber.jpg',bump='timber_n.jpg')
paper=material('Print',rough=.65,tex='print.png')
labels=material('Beverage wraps',rough=.31,light=.54,tex='print.png')
sign=material('Electric signs',rough=.4,light=3.7,tex='print.png')
cool=material('Daylight tubes','b9edff',light=4)
diffuser=material('Vending diffuser','a6dcec',light=1.6)
hot=material('Incandescent','ffad52',light=3)
verm=material('Aka chochin','ff461a',light=2.85)
aqua=material('Ion blue','36ceff',light=3.35)
green=material('Status','52ffa5',light=3.4)
window=material('Dark glass','192639',.52,.18)
tar=material('Rain pavement',tex='tar.jpg',bump='chips.jpg',strength=.49)
nodes=tar.node_tree.nodes;link=tar.node_tree.links.new
uv=nodes.new('ShaderNodeUVMap');uv.uv_map='Basin';uv.location=(-1090,-500)
basins=nodes.new('ShaderNodeTexImage');basins.image=image('basins.jpg');basins.location=(-810,-510)
sep=nodes.new('ShaderNodeSeparateColor');sep.location=(-415,-440)
link(uv.outputs[0],basins.inputs[0]);link(basins.outputs[0],sep.inputs[0]);link(sep.outputs[1],nodes.get('Principled BSDF').inputs['Roughness'])
mats=[black,red,blue,steel,edge,bronze]
sleeve=material('Drink labels',rough=.28,light=.34,tex='machines.jpg')
equipment=material('Equipment print',rough=.58,tex='machines.jpg')
shield=material('Showcase glazing','9ec2df',rough=.14)
shield.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.095
shield.surface_render_method='BLENDED'
def vend(z,redCabinet):
 assembly('Coffee' if redCabinet else 'Spring')
 shell=red if redCabinet else cream
 box(shell,-2.62,1.056,z,.695,1.958,1.298,.026)
 for s in [-1,1]:
  box(black,-2.56,.049,z+.521*s,.62,.092,.113,.009)
  box(steel,-2.56,.036,z+.521*s,.712,.062,.158,.006)
  box(shell,-2.202,1.073,z+.62*s,.144,1.92,.06,.01)
  box(dark,-2.134,1.421,z+.584*s,.023,1.071,.013)
 box(shell,-2.19,.495,z,.15,.806,1.248,.015)
 box(shell,-2.193,1.997,z,.146,.069,1.24,.012)
 box(diffuser,-2.267,1.42,z,.025,1.068,1.177)
 for j in range(3):
  y=.906+j*.352
  box(steel,-2.188,y+.054,z,.133,.102,1.18,.004)
  box(black,-2.121,y+.063,z,.013,.067,1.18)
  box(cool,-2.213,y+.331,z,.045,.014,1.155)
  box(cool,-2.114,y+.105,z,.013,.007,1.17)
  for i in range(10):
   zz=z+.519-.115*i
   # Different assortments per cabinet, with a heated coffee shelf.
   k=(([1,0,0,7,8,14,14,1,15,2],[4,4,5,3,9,10,6,11,13,2],[15,12,2,4,13,11,9,6,5,8]) if redCabinet else
      ([3,6,4,4,12,9,10,0,8,1],[5,5,11,3,4,2,12,15,9,13],[4,4,9,9,2,12,15,3,10,6]))[j][i]
   X=-2.195;Y=y+.105
   bottle=k in [2,4,5,6,9,10,11,12,13,15]
   h=.131 if bottle else (.094 if k in [0,7,14] else .127)
   r=.033 if bottle else .036
   # Joined rings, including the rolled base, shoulder and recessed lid.
   def turn(m,profile):
    steps=16
    vs=[(X+radius*cos(a*pi/8),Y+height,zz+radius*sin(a*pi/8)) for height,radius in profile for a in range(16)]
    fs=[]
    for q in range(len(profile)-1):
     for a in range(steps):
      u=q*steps+a;v=q*steps+(a+1)%steps
      fs.append((u,u+steps,v+steps,v))
    geom(m,vs,fs,smooth=True)
   turn(edge,[(0,.027),(.004,r),(.009,r),(.011,r-.001)])
   turn(mats[k%5],[(.009,r-.001),(h+.009,r-.001)])
   if bottle:
    turn(window if k in [2,12,15] else edge,[(h+.008,r),(h+.019,r),(h+.029,r-.004),(h+.046,.016),(h+.054,.016)])
    turn([blue,red,steel,cream][k%4],[(h+.052,.018),(h+.069,.018),(h+.07,0)])
   else:
    turn(edge,[(h+.008,r),(h+.016,.031),(h+.019,.032),(h+.022,.032),(h+.022,.029),(h+.019,.028),(h+.019,0)])
   for l in range(12):
    vs=[];UV=[]
    for a,b in [(l,0),(l+1,0),(l+1,1),(l,1)]:
     u=a/12;ang=(.5-u)*pi*1.32
     vs.append((X+(r+.0004)*cos(ang),Y+.009+b*h,zz+(r+.0004)*sin(ang)))
     UV.append(((k%8*256+3+250*u)/2048,1-(k//8*384+381-378*b)/2048))
    geom(sleeve,vs,[(0,1,2,3)],[UV])
   heated=not j and (redCabinet or i>=7)
   decal(sleeve,-2.112,y+.073,zz,.083,.042,((k%4+4*heated)*256,768,256,128),1)
   box(black,-2.11,y+.026,zz,.025,.031,.09)
   box(steel,-2.097,y+.026,zz,.009,.023,.076)
   box(verm if heated else aqua,-2.091,y+.026,zz,.007,.011,.057)
   if (i,j)==(7,1):decal(sleeve,-2.087,y+.027,zz,.056,.022,(1024,896,256,128),1)
 # Recessed channels and the dark seals of the backlit display case.
 for side in (-1,1):
  box(black,-2.125,1.445,z+side*.585,.012,1.056,.015)
  box(edge,-2.118,1.445,z+side*.573,.009,1.05,.007)
 # Separate panes leave selection buttons reachable.
 for j in range(3):
  y=.906+j*.352
  geom(shield,[(-2.139,y+h,z+t) for h,t in [(.109,.57),(.109,-.57),(.344,-.57),(.344,.57)]],[(0,1,2,3)])
  for h in [.109,.341]:box(steel,-2.139,y+h,z,.008,.006,1.144)
 # Payment surround, card reader, lever and denomination plates.
 box(steel,-2.11,.686,z-.354,.023,.396,.441,.009)
 box(black,-2.098,.682,z-.354,.012,.36,.408,.005)
 box(blue,-2.095,.722,z-.038,.044,.175,.124,.008)
 decal(sleeve,-2.071,.699,z-.038,.115,.053,(1280,896,256,128),1)
 for j in range(3):
  pipe(aqua,[(-2.070,.746+.013*j,z-.078),(-2.070,.746+.013*j,z-.007)],.0019,6)
 decal(equipment,-2.112,.547,z+.346,.189,.12,(1024,1024,512,320),1)
 decal(equipment,-2.112,.547,z+.13,.189,.12,(1536,1024,512,320),1)
 decal(equipment,-2.112,.594,z-.038,.099,.063,(512,896,256,128),1)
 pipe(steel,[(-2.119,.525,z-.044),(-2.063,.525,z-.044)],.026,12)
 box(bronze,-2.06,.524,z-.016,.018,.022,.084,.005)
 for j in range(2):
  box(dark,-2.115,.155,z+(.49 if j else -.49),.008,.074,.048)
 decal(sleeve,-2.021,.357,z+.143,.187,.045,(1536,896,256,128),1)
 # Coin changer, bill slot, reader, LED, dispensing flap, return cup and condenser.
 decal(equipment,-2.112,.74,z+.304,.537,.192,(0 if redCabinet else 1024,1344,1024,320),1)
 decal(sleeve,-2.042,.76,z-.331,.174,.078,(0,896,256,128),1)
 decal(equipment,-2.062,.692,z-.438,.133,.028,(768,896,256,128),1)
 decal(equipment,-2.062,.658,z-.284,.128,.032,(256,896,256,128),1)
 box(dark,-2.097,.675,z-.371,.06,.341,.375,.014)
 box(black,-2.064,.756,z-.341,.023,.125,.258,.004)
 box(green,-2.049,.76,z-.331,.011,.025,.132)
 pipe(edge,[(-2.067,.635,z-.439),(-2.033,.635,z-.439)],.051,28)
 box(black,-2.031,.635,z-.439,.009,.01,.075)
 box(edge,-2.044,.621,z-.284,.047,.032,.115,.006)
 box(black,-2.019,.619,z-.284,.009,.014,.106)
 box(steel,-2.088,.348,z+.143,.052,.246,.838,.018)
 box(black,-2.056,.348,z+.143,.029,.204,.785,.012)
 box(window,-2.038,.361,z+.143,.015,.157,.756,.009)
 box(edge,-2.029,.433,z+.143,.017,.011,.758)
 box(dark,-2.081,.352,z-.415,.07,.185,.215,.011)
 decal(paper,-2.044,.403,z-.415,.19,.04,(1536,416,512,96),1)
 box(black,-2.041,.329,z-.415,.03,.063,.168,.009)
 for i in range(72):box(black,-2.112,.155,z-.552+i*.0155,.012,.061,.006)
 for i in range(5):box(steel,-2.13,.29+i*.359,z+.651,.023,.061,.019,.004)
 decal(paper,-2.516,1.326,z+.651,.62,.157,(768 if redCabinet else 0,320,768,192))
 for h in [.253,.275,.297,.319,.341,.363]:box(dark,-2.626,h,z+.652,.412,.009,.006)
 # Side inspection label and lower cooling grille.
 decal(equipment,-2.653,.566,z+.651,.26,.162,(1536,1024,512,320))
 for x in [-2.91,-2.344]:
  for y in [.166,.847,1.882]:pipe(steel,[(x,y,z+.647),(x,y,z+.656)],.009,8)
 # Recessed coin return, circular bezel, keyed service latch and rubber lip.
 for h in [.566,.8]:
  pipe(steel,[(-2.102,h,z-.129),(-2.083,h,z-.129)],.016,20)
  box(black,-2.082,h,z-.129,.002,.016,.003)
 for j in range(2):
  pipe(edge,[(-2.027,.635+(.052+.006*j)*cos(a*pi/18),z-.439+(.052+.006*j)*sin(a*pi/18)) for a in range(36)],.002,6,True)
 box(edge,-2.034,.293,z-.415,.035,.009,.17,.003)
 for j in range(3):
  zz=z-.14+.284*j
  pipe(steel,[(-2.024,.435,zz-.044),(-2.024,.435,zz+.044)],.009,12)
  for dz in [-.048,.048]:
   pipe(black,[(-2.024,.435,zz+dz-.003),(-2.024,.435,zz+dz+.003)],.01)
 box(black,-2.032,.282,z+.143,.023,.011,.768,.003)
vend(4.48,True);vend(5.84,False)
# One split-system condenser, repeated as linked mesh data with an independent pivot.
assembly('Condenser_01')
box(cream,-.032,-.32,-.065,1.415,.631,1.11,.022)
box(cream,-.032,-.016,-.001,1.431,.032,1.219,.012)
box(dark,-.032,-.039,-.005,1.414,.009,1.211)
box(cream,-.032,-.606,.003,1.425,.053,1.218,.01)
box(black,-.217,-.32,.497,.643,.542,.028)
# Explicit annular opening between the square frame and fan duct.
cx=-.217
for i in range(96):
 def circle(j,r,z):
  a=j*pi/48
  return cx+cos(a)*r,-.32+sin(a)*r,z
 def corner(j):
  a=j*pi/48
  return circle(j,.28/max(abs(cos(a)),abs(sin(a))),.589)
 geom(cream,[circle(i,.258,.589),corner(i),corner(i+1),circle(i+1,.258,.589)],[(0,1,2,3)])
 geom(dark,[circle(i,.258,.589),circle(i+1,.258,.589),circle(i+1,.258,.51),circle(i,.258,.51)],[(0,1,2,3)])
for x,w in [(-.616,.238),(.367,.608)]:
 box(cream,x,-.32,.54,w,.56,.106,.007)
# Pressed steel inlet, motor mount and inner fins recessed behind the rotor.
for r,z in [(.259,.589),(.264,.592),(.275,.594)]:ring(cream,cx,-.32,z,r,.003,80)
for j in range(-19,20):
 h=math.sqrt(.255**2-(j*.013)**2)
 box(dark,cx+.013*j,-.32,.513,.004,2*h,.006)
for i in range(18):ring(cream,cx,-.32,.605,.045+i*.0126,.0031,64)
ring(steel,cx,-.32,.598,.268,.0078)
for i in range(16):
 a=i*pi/8
 pipe(steel,[(cx,-.32,.611),(cx+.271*cos(a),-.32+.271*sin(a),.611)],.003,6)
pipe(steel,[(cx,-.32,.581),(cx,-.32,.617)],.043,32)
ring(edge,cx,-.32,.617,.037,.002,36)
pipe(dark,[(cx,-.32,.616),(cx,-.32,.622)],.014,6)
for j in range(4):
 a=pi/4+j*pi/2
 x=cx+.267*cos(a); y=-.32+.267*sin(a)
 pipe(cream,[(x,y,.588),(x,y,.612)],.012,12)
 pipe(steel,[(x,y,.611),(x,y,.616)],.007,6)
 box(black,x,y,.616,.002,.009,.001)
for x in [-.697,.114,.635]:
 for y in [-.067,-.573]:
  pipe(steel,[(x,y,.592),(x,y,.603)],.009,8)
  box(black,x,y,.604,.012,.002,.002)
decal(paper,.394,-.13,.596,.308,.078,(0,1152,640,152))
decal(paper,.302,-.484,.596,.259,.062,(640,1152,704,152))
decal(paper,.302,-.543,.596,.259,.049,(1344,1152,704,152))
box(dark,.548,-.318,.596,.003,.514,.005)
# The return flange folds into the side wall instead of ending at the front.
for signX in [-1,1]:
 x=-.032+.71*signX
 box(cream,x,-.319,.544,.021,.544,.116,.004)
 for y in [-.105,-.536]:
  pipe(steel,[(x,y,.563),(x+signX*.016,y,.563)],.008,8)
for z in [-.521,.316]:
 box(dark,-.753,-.314,z,.009,.499,.011)
for j in range(5):
 box(cream,-.753,-.32,-.496+.18*j,.012,.505,.014)
# Lift handle on the access panel.
box(dark,.594,-.32,.594,.058,.119,.005,.002)
box(cream,.594,-.304,.603,.062,.083,.015,.006)
for i in range(6):
 box(black,.336,-.229-i*.035,.595,.269,.012,.004)
 box(cream,.336,-.219-i*.035,.601,.285,.012,.017,.004)
box(black,-.743,-.314,-.097,.008,.492,.909)
for j in range(44):
 box(steel,-.748,-.314,-.54+.0205*j,.006,.496,.007)
for k in range(6):box(cream,-.749,-.542+.092*k,-.094,.007,.014,.909)
decal(paper,-.748,-.188,.424,.153,.044,(0,1152,640,152),-1)
for s in [-1,1]:
 box(steel,.087,-.661,s*.445,1.587,.065,.059,.005)
 box(steel,.853,-.843,s*.445,.056,.455,.059)
 pipe(steel,[(-.175,-.685,s*.445),(.842,-1.044,s*.445)],.024)
 box(black,-.517,-.637,s*.445,.271,.018,.089)
 pipe(bronze,[(.64,-.158,s*.258),(.74,-.158,s*.258),(.815,-.225,s*.258),(.946,-.225,s*.258)],.021)
# Locknuts, folded rails, vibration isolators and insulated service valves.
for s in [-1,1]:
 for x in [-.59,.47]:
  box(black,x,-.637,s*.445,.118,.023,.079,.004)
  pipe(steel,[(x,-.709,s*.445),(x,-.616,s*.445)],.009)
  for yy in [-.702,-.632]:
   pipe(dark,[(x,yy-.007,s*.445),(x,yy+.007,s*.445)],.018,6)
 for a,b,r,m in [(.672,.69,.048,black),(.69,.735,.039,bronze),(.735,.756,.033,steel)]:
  pipe(m,[(a,-.158,s*.258),(b,-.158,s*.258)],r,6 if m==bronze else 16)
 pipe(cream,[(.81,-.225,s*.258),(.95,-.225,s*.258)],.031,14)
 for i in range(6):
  x=.818+i*.022
  pipe(dark,[(x,-.225,s*.258),(x+.003,-.225,s*.258)],.032,10)
# Lipped inspection cover, serial plate and fasteners seated in recesses.
decal(equipment,.593,-.196,.598,.09,.067,(512,1024,512,320))
decal(equipment,.335,-.414,.598,.157,.072,(0,1024,512,320))
for x in [-.704,.087,.557,.647]:
 for y in [-.076,-.56]:
  ring(dark,x,y,.596,.009,.0019,12)
  pipe(steel,[(x,y,.591),(x,y,.6)],.006,8)
  for a,b in [(.004,0),(0,.004)]:pipe(black,[(x-a,y-b,.601),(x+a,y+b,.601)],.0009,4)
# Paired insulated lines and the smaller ribbed drain rise inside the wall gap.
for i in range(2):
 y=-.46+.093*i;z=.405-.072*i
 route=[(.666,y,z),(.732,y,z),(.77,y+.015,z-.032),(.792,y+.051,z-.106),(.793,y+.076,z-.20),(.813,y+.085,z-.238),(.91,y+.085,z-.238)]
 pipe(cream,route,.028,12)
 for k in range(6):
  t=k/6
  pipe(edge,[(.793,y+.051+.025*t,z-.106-.094*t),(.793,y+.052+.025*t,z-.11-.094*t)],.0286,9)
 pipe(bronze,[(.663,y,z),(.72,y,z)],.04,6)
pipe(dark,[(.676,-.517,.32),(.774,-.517,.32),(.807,-.545,.24),(.83,-.555,-.295),(.918,-.555,-.295)],.015)
for z in [-.2,.12]:
 box(steel,.814,-.551,z,.063,.054,.016)
# Folded rim with a dark seal and slots for rainwater.
for i in range(8):
 box(dark,-.655+i*.082,-.604,.613,.048,.006,.003)
for x in [-.677,.611]:
 for z in [-.52,.513]:
  pipe(steel,[(x,-.003,z),(x,.002,z)],.011,8)
  box(black,x,.0025,z,.012,.001,.002)
for i in range(7):box(cream,-.46+.14*i,.001,-.061,.026,.006,.852,.002)
emit()
assembly('Rotor_01')
# Three swept blades behind the rolled inlet. Their swept volume is
# invariant under rotation about local Z, including all six linked copies.
for k in range(3):
 vs=[];fs=[]
 for i in range(21):
  for j in range(9):
   u=j/8;t=i/20
   r=.032+(.211-.015*(2*u-1)**4)*t
   theta=k*2*pi/3+.7*t*t+(.48+.54*t)*u
   dz=.018*(1-2*u)*(.3+.7*t)+.004*sin(u*pi)
   assert r<.258 and .517<.56+dz<.58
   vs.append((r*cos(theta),r*sin(theta),dz))
   n=i*9+j
   if i*j:fs.append((n-10,n-1,n,n-9))
 geom(dark,vs,fs,smooth=True)
pipe(dark,[(0,0,-.018),(0,0,.018)],.044,28)
emit()
units=[(2.13,.62*(i+1),.25-i*1.52) for i in range(4)]+[(2.12,3.12,-6.1),(2.12,3.78,-7.69)]
for k in ['Condenser','Rotor']:
 src=bpy.data.collections[k+'_01']
 for i,(x,y,z) in enumerate(units):
  if i:assembly(k+'_%02d'%(i+1))
  for base in list(src.objects):
   obj=base if not i else base.copy()
   if i:collection.objects.link(obj)
   if k=='Rotor':
    obj.name='Impeller%02d'%i;obj.location=xyz((x+cx,y-.32,z+.56))
   else:obj.location=xyz((x,y,z))
# The original jump surfaces are left flush with the top seams.
assembly('Service chase')
for z in [1.172,-1.95,-6.23,-8.33]:
 for i in range(2):
  x=2.905-i*.079
  pipe(steel if i else bronze,[(x,.115,z),(x,1.77,z),(x,1.994,z-.11),(x,2.061,z-.22),(x,5.29,z-.22)],.035 if i else .023)
  for j in range(7):pipe(dark,[(x,.38+j*.71,z-(.22 if j>2 else 0)),(x,.415+j*.71,z-(.22 if j>2 else 0))],.049)
# Ward buildings. Shallow recessed glazing, expansion joints and coping.
for side in [-1,1]:
 for i in range(4):
  assembly(('East' if side>0 else 'West')+'_%02d'%i)
  z=7-i*5.5
  h=2.42 if side==1 and i>=2 else [11.62,14.39,9.11,11.78][i]
  box(tiles if i%2 else wall,side*5,h/2,z,4,h,5.5)
  box(dark,side*2.971,.208,z,.067,.408,5.5)
  box(steel,side*2.942,.422,z,.096,.019,5.5)
  box(steel,side*2.96,h,z,.21,.103,5.5)
  for k in [-1,1]:
   box(dark,side*2.984,h/2,z+2.731*k,.037,h,.029)
  for level in range(4):
   y=3.82+level*2.72
   if y+.74>h:continue
   box(wall,side*2.918,y-.947,z,.17,.17,5.49,.01)
   box(steel,side*2.827,y-.855,z,.031,.029,5.49)
   for k in [-1,1]:
    zz=z+k*1.245
    box(dark,side*2.971,y,zz,.13,1.539,1.79)
    glow=random.choice([hot,diffuser,window,window,window])
    box(glow,side*2.898,y,zz,.025,1.45,1.682)
    for l in [-1,0,1]:box(steel,side*2.872,y,zz+l*.837,.057,1.467,.035)
    for l in [-1,1]:box(steel,side*2.859,y+l*.72,zz,.093,.052,1.727)
    if glow!=window:
     for l in range(15):box(dark,side*2.876,y+.67-l*.087,zz,.022,.034,1.658)
    box(wall,side*2.819,y-.75,zz,.36,.109,1.957,.014)
    if level%2==0:
     for l in range(11):box(dark,side*2.682,y-.479,zz-.88+.176*l,.022,.522,.021)
     box(steel,side*2.681,y-.217,zz,.046,.041,1.877)
  xx=side*2.844;zz=z+2.508
  pipe(dark,[(xx,0,zz),(xx,h,zz)],.068,14)
  for j in range(1,int(h)+1):pipe(steel,[(xx,j-.043,zz),(xx,j+.02,zz)],.077,12)
assembly('Drain channels')
for s in [-1,1]:
 for i in range(39):
  zz=9.48-i*.496
  box(wall,2.834*s,.048,zz,.33,.101,.49,.01)
 for i in range(20):
  z=9.235-i*.985
  box(black,s*2.514,.002,z,.285,.004,.98)
  for j in range(21):box(steel,s*2.514,.01,z-.47+j*.047,.258,.014,.013)
  for j in [-1,0,1]:box(dark,s*2.514+.11*j,.009,z,.011,.013,.979)
assembly('Pavement')
geom(tar,[(-3,0,10),(3,0,10),(3,0,-10),(-3,0,-10)],[(0,1,2,3)],[[(0,0),(2.45,0),(2.45,8.17),(0,8.17)]])
assembly('Laundry')
# Glazed shop with drum doors and stainless fascia.
box(dark,2.965,1.346,4.86,.058,2.651,4.51)
for i in range(4):
 z=3.224+i*1.084
 box(steel,2.896,1.217,z,.105,2.212,1.043,.022)
 for j in range(2):
  y=.592+j*1.075
  pipe(black,[(2.845,y,z),(2.818,y,z)],.374,48)
  pipe(window,[(2.82,y,z),(2.789,y,z)],.308,48)
  for r,m in [(.358,edge),(.311,steel),(.289,black)]:
   pipe(m,[(2.793,y+r*sin(k*pi/26),z+r*cos(k*pi/26)) for k in range(52)],.018,7,True)
  box(dark,2.794,y+.429,z,.047,.112,.912)
  for k in range(3):box([aqua,green,verm][k],2.769,y+.428,z+.204+k*.075,.009,.024,.043)
 box(cool,2.815,2.402,z,.041,.035,.927)
 box(window,2.752,1.279,z,.034,2.56,.054)
# The glass storefront sits just in front of the machine doors.
glass=material('Smoke glazing','234368',.43,.17)
shader=glass.node_tree.nodes.get('Principled BSDF')
shader.inputs['Alpha'].default_value=.15
glass.surface_render_method='BLENDED'
for j in range(4):
 box(glass,2.747,1.3,3.224+j*1.084,.004,2.431,1.038)
for z in [4.751,4.975]:
 pipe(steel,[(2.72,.824,z),(2.672,.875,z),(2.672,1.372,z),(2.72,1.419,z)],.014)
for z in [4.48,5.84]:box(glass,-2.094,1.449,z,.002,1.024,1.158)
box(dark,2.785,2.838,4.86,.253,.704,4.54,.026)
decal(sign,2.654,2.837,4.86,4.437,.662,(960,512,1088,192),-1)
for x,z in [(2.713,2.63),(2.713,7.111)]:
 box(steel,x,1.32,z,.106,2.634,.087)
assembly('Izakaya')
box(wood,-2.954,1.34,-1.64,.137,2.68,5.52)
for k in range(4):
 zz=.252-1.24*k
 box(black,-2.867,1.406,zz,.065,2.234,1.235)
 box(hot,-2.824,1.512,zz,.027,1.724,1.165)
 for j in range(12):box(wood,-2.752,1.495,zz+.101*j-.555,.11,1.85,.048)
 for y in [.58,1.34,2.37]:box(wood,-2.711,y,zz,.126,.068,1.209)
 for j in range(11):box(wood,-2.806,.34,zz+.111*j-.555,.096,.521,.107)
box(wood,-2.47,2.869,-1.65,1.25,.208,5.706,.028)
box(dark,-2.461,3.155,-1.65,1.294,.456,5.732)
decal(labels,-1.808,3.154,-1.65,3.94,.44,(0,1784,1024,264),1)
for i in range(7):
 z=.75-i*.8
 pipe(black,[(-2.113,2.639,z),(-2.113,2.805,z)],.018)
 pipe(verm,[(-2.113,2.168,z),(-2.113,2.69,z)],.174,24)
 for k in range(20):
  y=2.188+k*.025
  pipe(bronze,[(-2.113+.175*cos(j*pi/12),y,z+.175*sin(j*pi/12)) for j in range(24)],.0034,5,True)
 for y in [2.145,2.69]:pipe(black,[(-2.113,y,z),(-2.113,y+.025,z)],.155,20)
assembly('Marquees')
for i,(x,y,z,w,h) in enumerate([(-1.92,4.03,1.3,.72,2.52),(-2,5.26,-5,.91,3.64),(-2.53,1.4,.94,.68,1.98),(-1.98,2.01,-7,.72,2.65),(2.27,3.99,6,.79,1.87),(2.14,7.19,-15,1.06,4)]):
 box(dark,x,y,z-.096,w+.058,h+.069,.184,.021)
 decal(sign,x,y,z,w,h,(i*160,512,160,640))
 if i!=5:
  s=1 if x>0 else -1
  for j in [-1,1]:
   box(steel,(x+s*3)/2,y+j*h*.34,z-.13,3-abs(x),.066,.064)
   box(black,x-s*w*.525,y+j*h*.33,z-.08,.025,.062,.069)
box(wall,0,2.2,-11.7,14,4.4,6)
box(steel,0,4.323,-8.67,7,.065,.12)
box(dark,0,3.64,-8.592,3.817,.909,.154,.027)
decal(sign,0,3.64,-8.508,3.7,.81,(960,704,1088,224))
box(dark,-.93,6.18,-11.1,3.42,1.304,.191,.014)
decal(sign,-.93,6.18,-10.999,3.3,1.23,(960,928,544,224))
for x in [-2.35,.47]:box(steel,x,5.21,-11.12,.077,1.82,.087)
for i in range(3):
 x=-1.96+i*1.94
 box(black,x,1.55,-8.66,1.91,3.11,.151)
 for j in range(35):
  box(steel,x,.084+j*.077,-8.57,1.795,.069,.045)
  box(dark,x,.054+j*.077,-8.541,1.795,.008,.023)
 for k in [-1,1]:box(dark,x+k*.896,1.48,-8.53,.074,2.917,.147)
 box(aqua,x,2.85,-8.464,1.42,.066,.104,.013)
 decal(paper,x,1.52,-8.501,.503,.241,(i*512,1304,512,240))
for i,(x,y,z) in enumerate([(-2.98,1.8,7.05),(-2.97,1.48,3.63),(2.971,1.43,7.667),(2.984,1.388,1.982),(2.98,1.866,-.54),(-2.99,1.637,-5.424)]):
 decal(paper,x,y,z,.72,.37,(512*(i%4),1304+240*(i//4),512,240),1 if x<0 else -1)
assembly('Upper services')
# Cable bundles and supports suspended between buildings.
for side in [-1,1]:
 for h in [.67,1.49]:
  for z in [7.98,1.52,-4.98]:
   box(steel,2.946*side,h,z,.074,.262,.172,.007)
   box(black,2.903*side,h,z,.026,.104,.095,.003)
for z in [6.56,1.17,-3.81,-8.27]:
 pipe(dark,[(2.932,0,z),(2.932,8.56,z)],.066,12)
 for j in range(4):
  points=[]
  for i in range(25):
   f=i/24
   points.append((-3+f*5.93,6.4+.171*j-4*f*(1-f)*(1.08+.135*j),z+.08*j+.6*(1-f)))
  pipe(black,points,.012,6)
 box(steel,2.935,6.35,z+.142,.12,.08,.75)
for z in [6.54,1.195,-4.15,-8.07]:
 box(steel,-2.546,5.493,z,.93,.068,.071)
for j in range(4):
 pipe(black,[(-2.345+j*.071,5.22+.082*j+.37*cos((i*.239)*pi/2.67),6.54-i*.239) for i in range(62)],.014,6)
# Slotted uprights carry the condensers. Braided refrigerant lines dive into a wall chase.
assembly('Steel service racks')
for idx,(x,y,z) in enumerate(units):
 if idx:
  for Z in [z-.474,z+.47]:
   box(dark,2.899,y-.544,Z,.093,1.176,.079,.005)
   box(steel,2.3,y-.686,Z,1.23,.079,.061,.005)
   pipe(steel,[(2.823,y-1.046,Z),(1.85,y-.729,Z)],.029,8)
   box(steel,2.91,y-1.059,Z,.16,.178,.149,.009)
   for k in [-1,1]:pipe(dark,[(2.81,y-1.059+.048*k,Z),(2.84,y-1.059+.048*k,Z)],.014,8)
  # visible edge of the rear rail, with a concrete anchor on the wall
  box(steel,2.481,y-.709,z+.547,1.015,.099,.081)
  box(steel,2.787,y-.891,z+.544,.079,.412,.067)
  pipe(dark,[(2.296,y-.75,z+.55),(2.754,y-1.049,z+.55)],.027)
 for j in [0,1]:
  zz=z-.47+j*.077
  pipe(cream if j else bronze,[(x+.61,y-.32,zz),(2.89,y-.32,zz),(2.932,y-.29,zz),(2.932,y+.021,zz),(2.96,y+.075,zz-.042),(3.081,y+.075,zz-.042)],.018 if j else .025)
  pipe(black,[(x+.52,y-.427,zz),(2.869,y-.437,zz),(2.93,y-.45,zz),(2.987,y-.495,zz)],.014)
 # Rubber plugs, bracket corner screws and a small yellow isolation sticker.
 for xx in [-.682,.618]:
  for zz in [-.551,.533]:pipe(dark,[(x+xx,y-.003,z+zz),(x+xx,y+.003,z+zz)],.008,8)
 box(black,x+.559,y-.317,z+.6,.064,.037,.009)
 box(green,x+.549,y-.317,z+.606,.015,.008,.004)
# The upstairs service balcony and surrounds of the playable opening.
assembly('Upper tenement')
box(wall,5.2,5.426,-5.637,4.58,.172,4.8)
box(steel,2.88,5.387,-5.615,.194,.127,4.95)
for z in [-3.97,-5.926]:
 box(steel,2.942,3.347,z,.127,1.721,.068,.007)
 box(dark,2.891,3.31,z,.034,1.634,.021)
box(steel,2.939,4.155,-4.954,.117,.085,2.017)
box(cool,2.932,4.218,-4.95,.117,.025,1.27)
for z in [-3.56,-6.98]:
 box(tiles,2.962,3.957,z,.143,2.905,.718 if z> -4 else 2.006)
box(tiles,2.963,4.786,-4.96,.142,1.184,2.09)
for j in range(2):
 for k in range(4):
  z=6.98-k*5.45
  x=(-1 if j else 1)*2.82
  if j==0 and k>1:continue
  # Meter boxes, service loops and taped conduits.
  box(steel,x,2.459,z,.189,.347,.213,.009)
  box(black,x*.963,2.505,z,.019,.112,.167)
  pipe(black,[(x,2.315,z+.048),(x*.989,2.127,z+.094),(x*.988,2.066,z+.215),(x*.992,2.106,z+.293),(x,2.493,z+.352),(x,2.839,z+.352)],.017)
  for n in range(4):
   zz=z-2.09+n*.075
   if j==1 and k==0:continue
   pipe(dark,[(x,2.925,zz),(x,3.2,zz),(x*1.015,3.244,zz-.158),(x*1.015,5.791,zz-.158)],.019)
assembly('Back lane')
box(wall,0,5,10.32,10,10,.481)
for i in [-1,0,1]:
 box(wood,i*1.881,1.509,10.047,1.83,3,.051)
 box(hot,i*1.881,1.59,10.005,1.699,1.73,.025)
 for j in range(10):box(wood,i*1.881-.806+j*.18,1.608,9.985,.027,1.815,.021)
box(wood,0,3.35,9.978,6,.328,.312)
# Rooftop skyline with inset ribbons of windows.
assembly('Skyline')
for i in range(27):
 x=-37+i*2.9;z=-random.uniform(19,38);h=random.uniform(11,34)
 box(dark,x,h*.5,z,3.9,h,4.31)
 for j in range(int(h/2.5)-1):
  box(window,x,1.91+j*2.5,z+2.18,3.76,1.252,.06)
  for k in range(4):
   if random.random()>.58:box(random.choice([hot,diffuser]),x-1.366+k*.884,1.91+j*2.5,z+2.218,.721,1.094,.026)
 if i%3==1:
  box(steel,x,h+.55,z,.055,1.1,.055)
  box(verm,x,h+1.17,z,.133,.143,.133)

emit()
# Keep light and render rigs in the editable file, outside of the game asset.
bpy.ops.export_scene.gltf(filepath=str(here/'Tsukimi.glb'),export_format='GLB',export_apply=True,export_animations=False,export_yup=True,export_image_format='AUTO')
# Cycles materials. Rain gathers in depressions and smooths the rough layer.
normal=next(n for n in nodes if n.type=='NORMAL_MAP')
link(sep.outputs[1],normal.inputs['Strength'])
bs=nodes.get('Principled BSDF')
bs.inputs['Coat Weight'].default_value=.24;bs.inputs['Coat Roughness'].default_value=.097
link(sep.outputs[0],bs.inputs['Coat Weight'])
for i in range(6):
 fan=bpy.data.objects['Impeller%02d'%i]
 fan.driver_add('rotation_euler',1).driver.expression='-frame*0.167'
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
light('Indigo',(.2,8.9,2),(0,0,1),'759dff',665,7)
light('Bar',(-1.64,2.46,-1),(-.9,0,-1),'ff481d',69,2.4)
light('Midnight wash',(2.35,3.1,4.86),(.4,.2,4.86),'ff217e',65,2.8)
light('Refrigerator',(-1.92,1.66,5.06),(.6,.4,5.1),'8deaff',26,1.8)
light('Service strip',(1.31,4.19,-1.36),(2.1,1.15,-1),'6fe4ff',98,3.1)
light('Last train',(0,3.02,-8),(0,.4,-5),'259cff',108,3.6)
light('Cafe',(-.84,3.64,8.6),(-2,1,5),'ffc080',58,2.2)
for name,p,target,lens in [('Alley',(0,.655,8.749),(-.12,1.68,-1.1),24),('Drinks',(.31,1.06,6.83),(-2.28,1.032,5.168),30),('Condenser',(.811,.784,2.313),(2.12,.378,.285),37),('Puddles',(-.68,.201,6.129),(.093,.155,1.574),26)]:
 cam=bpy.data.objects.new(name,bpy.data.cameras.new(name));scene.collection.objects.link(cam)
 cam.location=xyz(p);aim(cam,target);cam.data.lens=lens;cam.data.clip_start=.018
 if name=='Alley':scene.camera=cam
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  space=area.spaces.active;space.region_3d.view_perspective='CAMERA';space.overlay.show_overlays=False;space.shading.color_type='TEXTURE'
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Tsukimi.blend'))
