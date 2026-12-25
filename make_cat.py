"""Build the Caitsith playable cat. Run from the project root with Blender -b -P make_cat.py."""
import bpy, math, random, os
from mathutils import Vector
from math import sin,cos,pi,exp,sqrt
from collections import defaultdict
random.seed(22)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
# All design points are in game coordinates (Y up, nose -Z).
def xyz(v):return (v[0],-v[2],v[1])
def game(v):return (v[0],v[2],-v[1])
def smooth(t):
 t=max(0,min(1,t))
 return t*t*(3-2*t)
def mat(name,rgb,rough=.67):
 m=bpy.data.materials.new(name);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*rgb,1)
 bs.inputs['Roughness'].default_value=rough
 m.diffuse_color=(*rgb,1)
 return m
coat=mat('Agouti',(.68,.254,.058))
eye=mat('Tourmaline',(.36,.46,.105),.19)
pupil=mat('Obsidian',(.006,.004,.003),.13)
liner=mat('Lash',(.064,.026,.019))
pink=mat('Nose',(.74,.332,.278),.49)
inside=mat('Pinna',(.47,.211,.163))
ivory=mat('Whisker',(.85,.78,.62))
glint=mat('Catchlight',(1,1,.93))
pad=mat('Pads',(.21,.082,.063))
def make(name,points,faces,m,parent=None):
 g=bpy.data.meshes.new(name)
 g.from_pydata([xyz(v) for v in points],[],faces);g.update()
 o=bpy.data.objects.new(name,g);scene.collection.objects.link(o)
 g.materials.append(m)
 for poly in g.polygons:poly.use_smooth=True
 if parent:bind(o,parent)
 return o
def pick(o):
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True)
 bpy.context.view_layer.objects.active=o
def grid(name,fn,n,m,material,parent=None,loop=False):
 pts=[fn(i/n,j/m) for i in range(n+1) for j in range(m if loop else m+1)]
 w=m if loop else m+1
 faces=[]
 for i in range(n):
  for j in range(m):
   a=i*w+j;b=i*w+(j+1)%w
   faces.append((a,b,b+w,a+w))
 return make(name,pts,faces,material,parent)
def interp(rows,u):
 x=(len(rows)-1)*u;i=min(len(rows)-2,int(x));f=x-i
 return [b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*b-3*c+d-a))) for a,b,c,d in zip(rows[max(0,i-1)],rows[i],rows[i+1],rows[min(len(rows)-1,i+2)])]
def loft(name,rows,axis=2):
 def fn(u,v):
  z,y,x,w,h=interp(rows,u);a=2*pi*v
  if axis==2:return x+w*cos(a),y+h*sin(a),z
  return x+w*cos(a),z,y-h*sin(a)
 o=grid(name,fn,len(rows)*4,40,coat,loop=True)
 import bmesh
 bm=bmesh.new();bm.from_mesh(o.data)
 bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary])
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.to_mesh(o.data);bm.free()
 return o
def sphere(name,p,r,m=coat,bone=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=18,radius=1)
 o=bpy.context.object;o.name=name
 for v in o.data.vertices:v.co=xyz([p[k]+r[k]*game(v.co)[k] for k in range(3)])
 for f in o.data.polygons:f.use_smooth=True
 o.data.materials.append(m)
 if bone:bind(o,bone)
 return o
# Shoulder girdle, thoracic arch, flank, iliac crest.
body=loft('Body',[
 (-.477,.424,0,.024,.022),(-.449,.424,0,.068,.059),(-.414,.425,0,.095,.08),
 (-.376,.427,0,.106,.091),(-.318,.419,0,.114,.128),
 (-.257,.397,0,.114,.143),(-.192,.367,0,.122,.145),(-.102,.375,0,.126,.147),
 (-.003,.373,0,.123,.151),(.097,.372,0,.116,.145),(.174,.372,0,.115,.143),
 (.232,.378,0,.118,.14),(.283,.383,0,.114,.126),(.319,.388,0,.096,.104),
 (.345,.395,0,.069,.070),(.365,.402,0,.029,.032)])
# A shallow facial plane across the orbits, wider zygomatic arch and
# a receding mandible. Keep the old attachment to the atlas.
loft('Skull',[
 (-.551,.454,0,.012,.012),(-.537,.459,0,.044,.031),
 (-.517,.472,0,.069,.058),(-.499,.487,0,.088,.078),
 (-.476,.495,0,.112,.102),(-.446,.502,0,.131,.118),
 (-.407,.500,0,.139,.132),(-.374,.498,0,.135,.131),
 (-.343,.496,0,.119,.116),(-.29,.474,0,.081,.085),(-.264,.45,0,.003,.003)])
loft('Chin',[(-.548,.427,0,.012,.009),(-.536,.424,0,.032,.016),
 (-.518,.422,0,.045,.021),(-.493,.421,0,.052,.023),(-.466,.427,0,.054,.026),
 (-.436,.431,0,.039,.016)])
loft('Bridge',[(.449,-.535,0,.018,.014),(.464,-.541,0,.026,.021),
 (.481,-.529,0,.026,.021),(.505,-.510,0,.022,.018),
 (.526,-.491,0,.032,.017),(.558,-.457,0,.046,.021)],1)
# A broad sacral attachment narrows into an oval shaft and rounded tip.
tail_axis=.416
loft('Brush',[(z,tail_axis,0,r,r*aspect) for z,r,aspect in [
 (.287,.063,1.04),(.327,.054,1.09),(.363,.046,1.07),(.416,.039,1.04),
 (.495,.035,1.02),(.62,.031,1),(.756,.027,1),(.902,.023,1),
 (.971,.020,1),(.999,.017,1),(1.014,.012,1),(1.022,.003,1)]])
for s in (-1,1):
 # Malar plane sloping inwards below the outside corner, paired
 # vibrissal pads with a short lip line below the nasal leather.
 loft('Cheek',[(.405,-.432,s*.063,.030,.021),(.425,-.448,s*.071,.044,.043),
  (.452,-.449,s*.078,.055,.054),(.473,-.440,s*.080,.060,.064),
  (.499,-.427,s*.081,.054,.057),(.528,-.424,s*.067,.045,.044)],1)
 loft('Muzzle',[(-.563,.449,s*.024,.012,.010),(-.558,.450,s*.028,.027,.019),
  (-.542,.449,s*.032,.037,.024),(-.521,.451,s*.037,.041,.029),
  (-.499,.457,s*.046,.042,.034),(-.477,.460,s*.047,.039,.033)])
 loft('Pinna',[(.538,-.39,s*.083,.065,.048),(.59,-.388,s*.095,.062,.036),(.635,-.377,s*.112,.040,.019),(.676,-.368,s*.127,.017,.011),(.687,-.366,s*.128,.011,.008),(.691,-.366,s*.128,.003,.003)],1)
 # Anterior elbow bends back, stifle bends forward; hock and carpus taper into digits.
 loft('Foreleg',[(.019,-.24,s*.077,.027,.019),(.054,-.236,s*.077,.029,.034),(.095,-.223,s*.077,.029,.032),
 # Leave room for flexion on the cranial side of the elbow. The
 # posterior edge still follows the olecranon into the upper arm.
 (.177,-.216,s*.079,.038,.039),(.211,-.208,s*.082,.041,.043),
 (.23,-.207,s*.084,.043,.046),(.265,-.213,s*.082,.048,.057),
 (.325,-.237,s*.076,.053,.080),(.398,-.221,s*.073,.052,.084),(.462,-.196,s*.064,.044,.064),(.497,-.167,s*.069,.021,.028)],1)
 loft('Hindleg',[(.017,.216,s*.084,.026,.022),(.071,.246,s*.085,.029,.03),(.131,.284,s*.089,.032,.034),(.17,.268,s*.09,.038,.044),
 (.214,.231,s*.091,.047,.062),(.251,.217,s*.085,.057,.089),
 (.285,.213,s*.077,.057,.105),(.33,.218,s*.074,.062,.112),
 (.382,.231,s*.069,.062,.104),(.44,.235,s*.062,.055,.077),(.485,.23,s*.053,.028,.045)],1)
 for z,x in [(-.25,.077),(.207,.084)]:
  sphere('Palm',(s*x,.034,z),(.041,.033,.051))
  for j in range(4):sphere('Digit',(s*x+(j-1.5)*.019,.021,z-.044+abs(j-1.5)*.009),(.015,.021,.025))
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active=body
bpy.ops.object.join()
body.data.remesh_voxel_size=.0054
bpy.ops.object.voxel_remesh()
mod=body.modifiers.new('Polish','SMOOTH');mod.factor=.74;mod.iterations=8
bpy.ops.object.modifier_apply(modifier=mod.name)
# Use the fused volume as a projection target, not as the deformation cage.
def retopologize(o):
 from mathutils.bvhtree import BVHTree
 import bmesh
 source=BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices],
                             [p.vertices[:] for p in o.data.polygons])
 # Work in a stretched space so the field solver allocates more rows
 # across the muzzle and the two flexion zones than along the tail.
 def warp(t,axis):
  if axis==1:return t+.145*smooth((t-.29)/.28)
  return t+.056*smooth((t-.13)/.19)+.047*smooth((t-.405)/.16)
 for v in o.data.vertices:
  for axis in (1,2):v.co[axis]=warp(v.co[axis],axis)
 o.data.update()
 o.data.use_mirror_x=True
 bpy.ops.object.quadriflow_remesh(use_mesh_symmetry=True,target_faces=13800,seed=22)
 # Join the mirrored seam before subdivision can round its two borders.
 seam=bmesh.new()
 seam.from_mesh(o.data)
 bmesh.ops.remove_doubles(seam,verts=[v for v in seam.verts if abs(v.co.x)<1e-5],dist=1e-5)
 seam.to_mesh(o.data)
 seam.free()
 for v in o.data.vertices:
  for axis in (1,2):
   value=v.co[axis]
   lo,hi=value-.16,value
   for _ in range(21):
    mid=(lo+hi)*.5
    if warp(mid,axis)<value:lo=mid
    else:hi=mid
   v.co[axis]=(lo+hi)*.5
  v.co=source.find_nearest(v.co)[0]
 o.data.update()
 cage=o.data.copy()
 cage.name='FelineCage'
 cage.use_fake_user=True
 # Subdivide once before the fine sculpt and binding. Keep the editable
 # cage out of the scene so it cannot be drawn or exported a second time.
 mod=o.modifiers.new('Surface','SUBSURF')
 mod.levels=1
 bpy.ops.object.modifier_apply(modifier=mod.name)
 for v in o.data.vertices:
  v.co=v.co.lerp(source.find_nearest(v.co)[0],.82)
 o.data.update()
 bm=bmesh.new()
 bm.from_mesh(o.data)
 if not all(e.is_manifold for e in bm.edges) or any(len(f.verts)!=4 for f in bm.faces):
  raise RuntimeError('Invalid feline surface')
 bm.free()
retopologize(body)
for p in body.data.polygons:p.use_smooth=True
# Carve tear ducts, orbital sockets and the channel along the muzzle.
for v in body.data.vertices:
 x,y,z=game(v.co)
 if z<-.43:
  # Sink the lower orbit as well, leaving a soft rim above the whisker pad.
  a=(abs(x)-.064)/.031
  orbit=y-.502-.0046*a
  # Fade the socket depth towards the upper lid. The forehead should
  # meet the cornea tangentially rather than leaving a recessed shelf.
  socket_depth=.027*(1-.94*smooth((orbit+.004)/.026))
  z+=socket_depth*exp(-(.82*a)**2-(orbit/.026)**2)*smooth((-.434-z)/.035)
  # Carry the lower orbital margin into the lateral cheek, fading
  # beneath the inner canthus to avoid a horizontal shelf.
  z-=.004*exp(-((abs(x)-.096)/.033)**2-((y-.472-.009*a)/.024)**2)
  z-=.003*exp(-((abs(x)-.023)/.012)**2-((y-.446)/.018)**2)
  z+=.003*exp(-(x/.006)**2)*smooth((-.532-z)/.012)
 if y>.532 and -.454<z<-.362:
  # Press the anterior cartilage into a shallow bowl. Leave the back
  # of the ear intact and roll the outer margin towards the viewer.
  u=(y-.592)/.074
  edge=(abs(x)-.102-.023*u)/.034
  bowl=exp(-(edge/.84)**2-((u-.25)/.63)**2)
  rim=exp(-((edge-.87)/.21)**2-((u-.21)/.66)**2)
  z+=(.024*bowl-.004*rim)*smooth((y-.532)/.049)*smooth((z+.454)/.024)*smooth((-.362-z)/.036)
 # Continuous muscle volumes. Flank tucks up behind the rib cage,
 # with the iliac crest tapering down into the hamstring.
 ax=abs(x)
 def volume(cy,cz,h,d):return exp(-((y-cy)/h)**2-((z-cz)/d)**2)
 side=smooth((ax-.025)/.074)
 blade=volume(.413,-.203+.48*(y-.39),.094,.052)
 loin=volume(.34,.095,.124,.083)
 rib=volume(.344,-.092,.119,.102)
 thigh=volume(.292,.185,.09,.069)
 tendon=volume(.185,.255,.05,.034)
 if -.31<z<.365:
  x+=math.copysign(side*(.001*blade+.005*rib-.011*loin+.006*thigh-.004*tendon),x)
  y+=.002*volume(.225,.082,.055,.114)+.002*volume(.48,-.188,.067,.09)*side
  z-=.011*volume(.288,.308,.079,.057)*side
  # Acromion, flank hollow, tapered quadriceps and Achilles tendon.
  contour=.001*volume(.422,-.196,.075,.074)-.007*volume(.332,.082,.091,.077)
  contour+=.005*volume(.27,.171,.066,.064)-.007*volume(.188,.255,.054,.041)
  x+=side*contour*(1 if x>0 else -1)
  z-=side*.009*volume(.345,.297,.103,.047)
  y+=.004*volume(.451,.238,.075,.072)*(1-.74*side)
  # Break the round outline under the tail. The fold between rump and
  # biceps femoris slopes forward as it descends, fading into the knee.
  fold=volume(.317,.286+.44*(y-.317),.092,.025)
  haunch=volume(.351,.232,.069,.082)
  x+=side*(.002*haunch-.005*fold)*(1 if x>0 else -1)
  z-=.009*volume(.354,.34,.065,.034)*smooth((ax-.018)/.064)
  y-=.005*volume(.466,.313,.062,.043)*side
  # Thin dorsal groove and raised planes either side of the sacrum.
  y+=.003*exp(-((ax-.048)/.026)**2)*volume(.494,.219,.042,.11)
 # A shallow rise behind the withers and a tucked flank. Keep both
 # transitions clear of the foreleg and the folding hind limb.
 y+=.012*volume(.522,.044,.069,.145)+.012*volume(.227,.075,.056,.093)
 y+=.009*volume(.521,-.229,.069,.076)
 # Blend the top of the arm into an elliptical rib section.
 mantle=smooth((y-.256)/.117)*smooth((.535-y)/.092)
 mantle*=smooth((z+.34)/.108)*smooth((-.026-z)/.106)
 radius=.126*sqrt(max(0,1-((y-.38)/.16)**2))
 x+=math.copysign(1,x)*(radius-abs(x))*mantle*smooth((ax-.055)/.05)*.88
 # Lateral deltoid above the humerus, triceps behind it and a soft
 # hollow against the ribs. Fade before the rotating carpal chain.
 arm=smooth((ax-.049)/.058)*smooth((y-.154)/.09)
 deltoid=volume(.355,-.237+.31*(y-.355),.075,.039)
 triceps=volume(.292,-.188-.24*(y-.292),.073,.039)
 axilla=volume(.289,-.132-.25*(y-.289),.078,.034)
 x+=math.copysign(1,x)*arm*(.007*deltoid+.009*triceps-.006*axilla)
 # Continue each haunch into the lateral thigh. Keep the midline
 # shallow and leave the tail shaft and the lower leg untouched.
 if .19<z<.374 and .18<y<.52:
  rear=smooth((z-.19)/.088)*smooth((.374-z)/.042)
  rear*=smooth((y-.18)/.083)*smooth((.52-y)/.077)
  cap=exp(-((ax-.072-.18*(.345-y))/.053)**2-((y-.338)/.099)**2)
  x+=math.copysign(.008*rear*side*cap,x)
  z+=rear*(.031*cap-.015*exp(-(ax/.032)**2-((y-.319)/.066)**2))
 # Raise the medial underside gradually between the legs.
 y+=.024*exp(-(ax/.049)**2)*volume(.246,.248,.069,.09)
 if y<.061:
  paw=.077 if z<0 else .084
  toe=-.296 if z<0 else .161
  split=sum(exp(-((ax-paw-i*.019)/.0039)**2) for i in (-1,0,1))
  y-=.0058*split*volume(.039,toe,.017,.024)
  z+=.006*split*volume(.022,toe-.017,.017,.013)
 if -.50<z<-.31:
  x*=1-.009*volume(.46,-.404,.082,.069)+.026*volume(.507,-.428,.029,.053)
 v.co=xyz((x,max(y,.002),z))
print('Body vertices',len(body.data.vertices))
# Articulated rest pose. The GLB and runtime both reference these joint names.
bones={}
def bone(key,p,q,parent=None):bones[key]=(p,q,parent)
bone('Pelvis',(0,.378,.236),(0,.372,.095))
bone('Lumbar',(0,.372,.095),(0,.363,-.066),'Pelvis')
bone('Thorax',(0,.363,-.066),(0,.401,-.246),'Lumbar')
bone('Neck',(0,.401,-.246),(0,.483,-.377),'Thorax')
bone('Skull',(0,.483,-.377),(0,.46,-.54),'Neck')
bone('Mandible',(0,.445,-.415),(0,.424,-.517),'Skull')
for i in range(14):
 bone('Tail%02d'%i,(0,tail_axis,.33+.049*i),(0,tail_axis,.379+.049*i),'Tail%02d'%(i-1) if i else 'Pelvis')
for s,side in [(-1,'L'),(1,'R')]:
 bone('Ear'+side,(s*.089,.552,-.39),(s*.133,.692,-.365),'Skull')
 for lid,dy in [('UpperLid',.014),('LowerLid',-.012)]:
  bone(lid+side,(s*.050,.505,-.444),(s*.050,.505+dy,-.477),'Skull')
 for chain,points,parent in [
  (['Scapula','Humerus','Radius','Carpus','Forepaw'],[(.078,.468,-.154),(.082,.342,-.251),(.08,.229,-.202),(.077,.083,-.227),(.077,.03,-.25),(.077,.018,-.299)],'Thorax'),
  (['Femur','Tibia','Hock','Hindpaw'],[(.083,.382,.239),(.09,.247,.143),(.088,.134,.285),(.084,.03,.207),(.084,.018,.158)],'Pelvis')]:
  for i,name in enumerate(chain):
   bone(name+side,*[(s*x,y,z) for x,y,z in points[i:i+2]],parent)
   parent=name+side
arm=bpy.data.armatures.new('Felid')
rig=bpy.data.objects.new('Rig',arm);scene.collection.objects.link(rig)
pick(rig);bpy.ops.object.mode_set(mode='EDIT')
for key,(p,q,parent) in bones.items():
 b=arm.edit_bones.new(key);b.head=xyz(p);b.tail=xyz(q)
 if parent:b.parent=arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
arm.display_type='OCTAHEDRAL'
def bind(o,bone=None):
 o.parent=rig
 o.modifiers.new('Deform','ARMATURE').object=rig
 if bone:o.vertex_groups.new(name=bone).add(list(range(len(o.data.vertices))),1,'REPLACE')
bind(body)
groups={k:body.vertex_groups.new(name=k) for k in bones}
def weights(x,y,z):
 side='L' if x<0 else 'R';x=abs(x)
 # Keep the moving brush anchored to the sacrum, clear of the hamstrings.
 if z>.323 and (z>.366 or x*x+(y-tail_axis)**2<.054**2):
  t=max(0,min(12.999,(z-.33)/.049));i=int(t)
  a=smooth((z-.323)/.089)
  return {'Pelvis':1-a,'Tail%02d'%i:a*(1+i-t),'Tail%02d'%(i+1):a*(t-i)}
 w={}
 def pair(a,b,k,amount=1):
  v=smooth(k);w[a]=amount*(1-v);w[b]=amount*v
 if z<-.146:
  # The underside of the jaw feeds into the throat farther forward than
  # the nape. Blend across the neck instead of hinging at one Z slice.
  throat=smooth((.463-y)/.125)
  skull=smooth((-z-.255-.033*throat)/(.126+.054*throat))
  ear=smooth((y-.55)/.066)*smooth((x-.019)/.035)*smooth((-z-.286)/.044)
  # Bind the sternum to the rib cage and blend towards the throat.
  # Otherwise lifting the head swings the entire brisket forward.
  chest=smooth((.426-y)/.145)
  neck=smooth((-z-.146-.070*chest)/(.211+.039*chest))
  w={'Thorax':(1-neck)*(1-skull),'Neck':neck*(1-skull),
     'Skull':skull*(1-ear),'Ear'+side:skull*ear}
 else:
  # Overlapping supports avoid a narrow rigid ring at the waist.
  ribs=1-smooth((z+.156)/.241)
  hips=smooth((z-.002+.024*smooth((y-.275)/.125))/.259)
  hips=min(hips,1-ribs)
  w={'Thorax':ribs,'Lumbar':1-ribs-hips,'Pelvis':hips}
 front=z<0
 outer=smooth((x-.046)/.083)
 amount=max(smooth((.316-y)/.11),outer*.95*smooth((.497-y)/.143))*smooth((abs(z)-.064)/.087)
 if front:
  # Slide the upper blade beneath the mantle without dragging the neck.
  blade=smooth((x-.055)/.051)*exp(-((z+.244-.65*(y-.342))/.068)**2)
  amount*=1-(.94-.27*blade)*smooth((y-.222)/.211)
  # Separate the elbow from the ribs, while retaining a mobile scapula.
  amount*=1-smooth((y-.2)/.16)*smooth((abs(z)-.269)/.067)
  amount*=.34+.66*smooth((-z-.119)/.077)
 # Keep medial belly vertices from inheriting the opposite swinging leg.
 amount*=smooth((x-.012)/.043)
 if not front:
  amount*=1-.68*smooth((y-.238)/.174)*smooth((z-.149)/.146)
  # Support the back of the upper thigh from the pelvis as the hock extends.
  amount*=1-.36*smooth((y-.179)/.117)*smooth((z-.244)/.068)
 amount+=(1-amount)*(1-smooth((y-.145)/.061))
 for k in w:w[k]*=1-amount
 if front:
  if y>.145:
   # Distribute flexion over the forearm. Stagger the transition at
   # the point of the elbow so the inside does not collapse into a ring.
   upper=smooth((y-.147+.12*(z+.202))/.165)
   scap=smooth((y-.287+.20*(z+.251))/.139)
   w['Radius'+side]=amount*(1-upper)
   w['Humerus'+side]=amount*upper*(1-scap)
   w['Scapula'+side]=amount*upper*scap
  elif y>.054:pair('Carpus'+side,'Radius'+side,(y-.061)/.05,amount)
  else:pair('Forepaw'+side,'Carpus'+side,(y-.022)/.032,amount)
 else:
  if y>.072:
   # The tibia slopes caudally. Let the overlap with the femur
   # follow that slope while leaving the calcaneus free to fold.
   shin=smooth((y-.103)/.071)
   thigh=smooth((y-.163+.16*(.19-z))/.173)
   w['Hock'+side]=amount*(1-shin)
   w['Tibia'+side]=amount*shin*(1-thigh)
   w['Femur'+side]=amount*shin*thigh
  else:pair('Hindpaw'+side,'Hock'+side,(y-.024)/.04,amount)
 return w
for v in body.data.vertices:
 for name,w in weights(*game(v.co)).items():
  if w>.0001:groups[name].add([v.index],w,'REPLACE')
pick(body)
bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
bpy.ops.object.vertex_group_smooth(group_select_mode='ALL',factor=.67,repeat=10)
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL',limit=4)
bpy.ops.object.vertex_group_normalize_all(lock_active=False)
bpy.ops.object.mode_set(mode='OBJECT')
def color_layer(o,m,colors):
 attr=o.data.color_attributes.new(name='Coat',type='FLOAT_COLOR',domain='POINT')
 for pt,col in zip(attr.data,colors):pt.color=(*col,1)
 if not any(n.type=='VERTEX_COLOR' for n in m.node_tree.nodes):
  v=m.node_tree.nodes.new('ShaderNodeVertexColor');v.layer_name='Coat'
  m.node_tree.links.new(v.outputs[0],m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
def tabby(x,y,z):
 x=abs(x)
 jitter=.085*sin(257*z+70*x)+.067*sin(317*y+55*x)+random.uniform(-.09,.09)
 cream=smooth((.26-y-.04*z)/.09)
 if z>.367 and y>.30:
  pattern=cos(64*z+1.05*sin(19*z)+13*(y-.4)+.34*sin(76*x+51*z))
  cream=smooth((z-.951)*35)
 elif z<-.313 and y>.34:
  pattern=cos(119*x+1.6*sin(44*z+19*y)+.45*cos(x*101+20*z))
  if y>.51 and x<.083:
   center=.009+.64*abs(y-.541)
   arch=abs(x-center)+.0025*sin(z*181)
   pattern=max(pattern*.68,1.15-arch*87)
  if y<.51:pattern=cos(130*y-36*z+sin(55*z))
  cream=max(smooth((.475-y+.015*cos(22*x))*23),smooth((.032-x-(y-.478)*.54)*70)*smooth((-.43-z)*16))
  if x>.074 and y>.56:pattern=-.3+cos(x*59+y*29)*.48
  if y<.501 and z<-.467 and x>.032:
   pattern=max(pattern,1-abs(y-.496+.011+.27*(x-.06))*106)
 else:
  pattern=cos(72*z+14*x+2*sin(y*16+z*8)+.59*sin(z*41)+.46*sin(y*52+z*34)+.21*sin(z*114+y*64))
  # Let leg bars dissolve into the flank markings around the stifle.
  leg=smooth((.317-y+.012*sin(z*43))/.105)
  pattern+=leg*(cos(107*y+sin(z*21))-pattern)
  cream=max((1-leg)*cream,smooth((.115-y)*27),(1-leg)*smooth((.32-y)*15)*smooth((-.18-z)*16))
 stripe=smooth((pattern-.10+jitter)*1.1)
 # Break the vertical bar over the shoulder.
 stripe*=1-.72*exp(-((z+.207)/.10)**2-((y-.395)/.145)**2)
 if z<-.31 and y>.344:
  stripe*=.62+.25*smooth((y-.49)*14)
  trail=smooth((x-.082)/.035)*smooth((-.338-z)/.066)*smooth((.507-y)/.017)
  band=exp(-((y-.485-.22*(z+.47)+.004*sin(64*z))/.007)**2)
  band+=.72*exp(-((y-.454-.37*(z+.47))/.008)**2)
  stripe=max(stripe,.85*trail*band)
  # The orbital band otherwise continues horizontally to the temple
  # like a pair of painted eyebrows. Keep the central tabby streaks.
  temple=smooth((x-.052)/.026)*smooth((y-.516)/.019)
  stripe*=1-.92*temple*smooth((.626-y)/.050)
  stripe*=1-.55*exp(-((y-.535)/.028)**2-((x-.062)/.045)**2)
  cream=max(cream,.37*smooth((.517-y)*26)*smooth((-.412-z)*15))
 if -.34<z<.36:
  # Short broken guards reveal the lighter undercoat at the flanks.
  mottling=.14*sin(64*z+35*y)+.11*cos(88*y-41*z)+.07*sin(165*z-81*y)
  softness=smooth((z+.34)/.09)*smooth((.36-z)/.07)
  stripe*=1-softness*(.36+.28*smooth((y-.23)/.17)+mottling)
  stripe=max(stripe,.28*smooth((.028-x)*40))
  cream=max(cream,.58*smooth((.338-y)*9)*smooth((.11-abs(z+.013))/.075))
  cream=max(cream,.75*smooth((-z-.19)*9)*smooth((.485-y)*8))
  cream=max(cream,.34*smooth((z-.103)*8)*smooth((.31-y)*10))
 if z<-.24:
  bib=smooth((-z-.24)/.112)*smooth((.454-y)/.065)*smooth((y-.139)/.1)
  cream=max(cream,.91*bib)
  # Pale chin and feathered cheek markings run into the chest.
  cream=max(cream,.85*smooth((.466-y+.004*sin(94*x+53*z))/.056)*smooth((-.377-z)/.101))
  stripe*=1-.34*cream
 # A continuous dark band across the sacrum flattens the haunches.
 rump=smooth((z-.256)/.066)*smooth((.397-z)/.035)*smooth((y-.207)/.083)
 stripe*=1-.74*rump
 cream=max(cream,.48*rump*smooth((.383-y)/.095)*smooth((.096-x)/.058))
 multFold=1-.145*rump*exp(-(x/.028)**2-((y-.332)/.061)**2)
 if z>.365 and y>.30:stripe*=.68
 mult=multFold*(.93+.61*jitter)*(.84+.16*smooth((y-.21)/.23))
 return [mult*((a+(b-a)*stripe)*(1-cream)+c*cream) for a,b,c in zip((.88,.425,.148),(.343,.123,.038),(.99,.881,.743))]
def face_color(x,y,z):
 base=tabby(x,y,z)
 if z>-.451 or y<.414:return base
 a=(abs(x)-.064)/.031
 b=(y-.502-.0046*a)/.024
 # Keep the pale tear line under the eye and fade it out on the forehead.
 ring=math.hypot(a,b)
 shadow=exp(-((ring-1)/.28)**2)
 band=exp(-((ring-1.43)/.24)**2)*(1-smooth((b+.24)/1.15))
 bridge=exp(-(x/.016)**2-((y-.483)/.026)**2)
 return [c*(1-.47*shadow)+(.23*band+.14*bridge)*warm for c,warm in zip(base,(1,.84,.65))]
color_layer(body,coat,[face_color(*game(v.co)) for v in body.data.vertices])
lidcoat=mat('Orbital fur',(.56,.25,.09),.72)
# Apply the same smooth rest-space fit to skin, individual features,
# and all eyelid poses. Preserve the jaw socket and the throat attachment.
def portrait(co):
 x,y,z=game(co)
 if z>-.24 or y<.29:return co
 ax=abs(x)
 side=1 if x>0 else -1
 head=smooth((-.24-z)/.122)*smooth((y-.29)/.119)
 orbit=smooth((-.426-z)/.056)*smooth((.092-abs(y-.502))/.058)*smooth((.085-abs(ax-.064))/.046)*smooth(ax/.034)
 muzzle=smooth((-.498-z)/.055)*smooth((.508-y)/.041)
 cheek=exp(-((y-.45)/.046)**2-((z+.424)/.069)**2)
 ear=smooth((y-.548)/.129)
 dx=side*orbit*(-.009-.162*(ax-.064))
 dy=orbit*(.007-.093*(y-.502)-.006*(ax-.064))
 # Set the whole lid assembly into the orbit, fading into the brow
 # and nasal bridge. Keep the lid margins coincident at full closure.
 socket=smooth((-.421-z)/.063)*smooth(ax/.041)*smooth((.120-ax)/.046)
 socket*=exp(-((y-.502)/.034)**2)
 # Keep the bridge fixed above the stop, shorten the whisker pads
 # and tuck the chin behind the nose instead of scaling the skull.
 front=smooth((-.457-z)/.103)*smooth((.505-y)/.048)
 chin=smooth((.45-y)/.048)*smooth((-.416-z)/.089)
 # Thin the pinna along its local normal. Roll the outer rim back
 # while leaving the ear canal and the cranium anchored. The same
 # mapping is applied to the shell, inner bowl, helix and tuft roots.
 height=max(0,min(1,(y-.564)/.124))
 shell=smooth((y-.548)/.053)*smooth((ax-.024)/.046)*smooth((.091-abs(z+.384))/.05)
 axis=.093+.038*height
 depth=-.388+.021*height
 z+=shell*((depth-z)*(.23+.49*height)+.51*(ax-axis)-.032*height**1.55)
 x-=side*shell*(ax-axis)*.23*height
 # Broader cheek relative to the temples, tapered pinna tips and a
 # slightly deeper stop between forehead and bridge of the nose.
 jaw=smooth((.462-y)/.060)*smooth((-.334-z)/.08)
 # Shorten the lower face progressively from the cheek to the nose.
 # Keep the eye rims fixed, and lift the tip with the whisker pads.
 pad=smooth((.510-y)/.060)*smooth((-.424-z)/.138)
 pad*=1-.24*exp(-((y-.477)/.016)**2-(ax/.028)**2)
 setback=.024*pad
 x=(x+dx)*(1-head*(.202-.026*cheek+.130*jaw+.038*ear))
 x*=1+.045*front-.052*chin
 # Round off the chin pad, with a continuous curve into the throat.
 y+=.005*front+.006*chin-.005*exp(-((z+.468)/.024)**2)*chin
 z+=.015*front+.007*chin+.010*socket
 y+=dy-head*(.158*(y-.495)+.016*muzzle+.009*ear)
 z+=head*(.016*ear+.006*exp(-((y-.518)/.043)**2)*smooth((-.447-z)/.045))
 # Sweep the underside of the jaw into the neck. The thoracic loft
 # used to extend below the mandible, leaving a second convex lobe.
 # Warp the fused surface after remeshing, retaining its bind weights.
 throat=exp(-((z+.419)/.052)**2-((y-.363)/.068)**2)
 throat*=smooth((.119-abs(x))/.089)*smooth((z+.48)/.041)
 y+=.032*throat
 z+=.006*throat
 # A continuous tangent under the mandible into the sternum.
 z+=.005*exp(-((y-.319)/.067)**2-((z+.345)/.063)**2-(x/.072)**2)
 # Support the nose leather with a rounded bridge under the entire patch.
 bridge=exp(-(x/.023)**2-((y-.461)/.022)**2)*smooth((-.485-z)/.055)
 # Carve a shallow stop at the inner canthus, blending into the
 # frontal bone. Carry lids and globe together into the socket.
 nasal_plane=smooth((-.43-z)/.062)
 midline=exp(-(x/.041)**2)
 stop=exp(-((y-.502)/.024)**2)
 forehead=exp(-((y-.538)/.031)**2)
 z+=nasal_plane*(midline*(.008*stop-.004*forehead)
                   +(1-midline)*.006*exp(-((y-.508)/.041)**2))
 # Level the corneal plane after the muzzle fit. Keep the tear line,
 # catchlights and every blink key in that same local frame.
 z+=.29*(y-.508)*orbit*exp(-((y-.508)/.032)**2)
 z-=.0024*orbit*smooth((.506-y)/.013)*exp(-((y-.495)/.017)**2)
 # Round the lower lip forward beneath the pad. Fade before the
 # nose leather, keeping the nasal tip and the throat stationary.
 jaw_pad=exp(-((y-.422)/.021)**2)*smooth((-.443-z)/.055)
 z-=.008*jaw_pad
 y-=.004*jaw_pad
 # Stretch only the upper pinna, with the cartilage and rim attached.
 y+=.017*smooth((y-.568)/.092)*smooth((ax-.028)/.05)
 # Work in fitted space so cornea, tear duct, lids, pads and all root
 # samples see exactly the same curve, even at full closure.
 y+=.009*pad
 z+=setback-.0085*bridge
 lateral=smooth((abs(x)-.058)/.046)*smooth((-.276-z)/.086)
 # A continuous zygomatic arc instead of a flat shelf over the jaw.
 x+=side*lateral*(.002*exp(-((y-.505)/.055)**2)
                  -.011*exp(-((y-.448)/.039)**2)
                  -.009*exp(-((y-.566)/.045)**2))
 # Broaden the ear bowl and turn the apex upwards, retaining a curved rim.
 tip=smooth((y-.556)/.113)*smooth((abs(x)-.026)/.042)
 x-=side*.007*tip
 z+=.011*tip
 y+=.011*tip
 # Raise the crown between the ears. Blend across the occiput.
 y+=.009*exp(-(x/.076)**2-((z+.379)/.084)**2)*smooth((y-.524)/.057)
 socket=smooth((-.433-z)/.043)*smooth((.064-abs(y-.508))/.036)*smooth(abs(x)/.025)
 y+=socket*(.085*(y-.508)-.048*(abs(x)-.044))
 # Carry the nasal plane into the pads and soften the notch below the nose.
 # Retain the lip seam used as the pivot for the in-game vocalisation.
 cheek_front=smooth((-.454-z)/.058)
 z-=cheek_front*(.005*exp(-((y-.486)/.022)**2-(x/.022)**2)
                 +.007*exp(-((y-.454)/.021)**2-((abs(x)-.028)/.021)**2))
 y-=.004*smooth((.449-y)/.025)*cheek_front
 return xyz((x,y,z))
def stroke(name,points,r,m,bone='Skull'):
 def fn(u,v):
  p=Vector(interp(points,u));axis=(Vector(interp(points,min(1,u+.003)))-Vector(interp(points,max(0,u-.003)))).normalized()
  a=axis.cross(Vector((0,1,0))).normalized();b=axis.cross(a)
  return p+(a*cos(v*2*pi)+b*sin(v*2*pi))*r*(1-.83*u**1.55 if name=='Mystacial' else 1)
 # Fit the follicle only. Warping a shaft with the orbital falloff
 # creates a kink at the edge of the eye socket.
 if name=='Mystacial':
  root=Vector(points[0])
  fitted=Vector(game(portrait(xyz(root))))
  points=[fitted+Vector(((x-root.x)*.84,(y-root.y)*.91,z-root.z)) for x,y,z in points]
 # The tiny conchal hairs need far fewer segments than the long whiskers.
 if name=='Mystacial' and bone.startswith('Ear'):
  return grid(name,fn,6,4,m,bone,True)
 return grid(name,fn,16,6,m,bone,True)
from mathutils.bvhtree import BVHTree
# Sample the remeshed face, including the actual ear surface after smoothing.
from mathutils.geometry import barycentric_transform
body.data.calc_loop_triangles()
triangles=[tuple(t.vertices) for t in body.data.loop_triangles]
skin=[Vector(game(v.co)) for v in body.data.vertices]
surface=BVHTree.FromPolygons(skin,triangles,all_triangles=True)
def skin_depth(x,y):
 hit=surface.ray_cast((x,y,-.62),(0,0,1),.36)[0]
 if hit is None:raise ValueError(('Outside facial surface',x,y))
 return hit.z
def ear_binding(obj,root=None):
 # Copy interpolated skin weights so the insert follows the ear base
 # through flicks. A whole tuft follows the triangle under its root.
 obj.vertex_groups.clear()
 dest={}
 for vert in obj.data.vertices:
  if root is not None and vert.index:break
  point,_,index,_=surface.find_nearest(root if root is not None else game(vert.co))
  ids=triangles[index]
  bary=barycentric_transform(point,*(skin[i] for i in ids),*(Vector(axis) for axis in [(1,0,0),(0,1,0),(0,0,1)]))
  blend=defaultdict(float)
  for i,weight in zip(ids,bary):
   for g in body.data.vertices[i].groups:blend[g.group]+=max(0,weight)*g.weight
  weights4=sorted(blend.items(),key=lambda item:-item[1])[:4]
  total=sum(w for _,w in weights4)
  for group,w in weights4:
   if w<1e-6:continue
   if group not in dest:dest[group]=obj.vertex_groups.new(name=body.vertex_groups[group].name)
   dest[group].add(list(range(len(obj.data.vertices))) if root is not None else [vert.index],w/total,'REPLACE')
for s,side in [(-1,'L'),(1,'R')]:
 def pinna(u,v):
  a=2*v-1
  # Ease the opening towards the outer ear above the skull. A wide
  # rectangle at the root would project the medial rim onto the brow.
  base=(1-u)**3
  x=s*(.096+.028*u+.012*base+a*(.037-.012*base)*(1-u)**.72)
  y=.592+.074*u+.010*base*a*a+.012*(1-u)*max(0,-a)
  edge=min(v,1-v,u,1-u)
  # Project locally so the forehead cannot intercept a ray from the front.
  p,n,_,_=surface.find_nearest((x,y,-.414+.033*u+.007*a*a))
  # Outer curl and a short fork in the antihelix, both continuous
  # with the lining and weighted from the same ear surface.
  ridge=exp(-((v-.67+.19*u)/.068)**2-((u-.19)/.24)**2)
  fork=exp(-((v-.56-.54*u)/.055)**2-((u-.29)/.13)**2)
  roll=exp(-((v-.865)/.074)**2-((u-.38)/.48)**2)
  return p+n*((.0023+.0032*ridge+.0018*fork+.003*roll)*smooth(edge/.095)-.0011)
 ear_binding(grid('Concha',pinna,32,40,inside,'Ear'+side))
 for edge in [.105,.895]:
  pts=[pinna(.055+.85*j/24,edge) for j in range(25)]
  ear_binding(stroke('Helix',pts,.00115,inside,'Ear'+side))
 ear_binding(stroke('Tragus',[pinna(.04+.25*j/10,.15+.16*j/10) for j in range(11)],.0014,inside,'Ear'+side))
 tufts=random.Random('ear'+side)
 for j in range(138):
  # Short down grows from both rims. Longer hairs fan across the bowl.
  medial=86<=j<115
  u=tufts.uniform(.025,.86)
  x,y,z=pinna(u,tufts.uniform(.055,.19) if medial else tufts.uniform(.68,.97))
  spread=tufts.uniform(.39,1.28)*(1-.47*u)*(-.55 if medial else 1)
  if j>=115:
   # Fine guard hairs feather the crease at the base, with a wider
   # spread than the outer fringe and a softer upward curl.
   x,y,z=pinna(tufts.uniform(.05,.16),tufts.uniform(.25,.82))
   spread*=tufts.uniform(-.55,.55)
  rise=tufts.uniform(.008,.026) if j>=115 else tufts.uniform(-.004,.027)*(1-.53*u)
  root=(x,y,z+.0007)
  hair=stroke('Mystacial',[root,(x-.012*s*spread,y+rise*.7,z-.008),(x-(.021+tufts.random()*.024)*s*spread,y+rise+tufts.random()*.004,z-.011)],tufts.uniform(.00031,.00054),ivory,'Ear'+side)
  ear_binding(hair,root)
 # The cornea never scales. Eyelid keys slide across it along curved arcs.
 def lens(u,v):
  a=2*u-1;b=2*v-1;d=max(0,1-a*a)**.60
  return (s*(.064+.031*a),.502+.0046*a+.024*b*d,
          -.508+.018*a+.002*a*a-.0055*(1-a*a)*(1-b*b)+.003*smooth((b-.57)/.43)*d)
 globe=grid('Eye'+side,lens,56,36,eye,'Skull')
 colors=[]
 for vert in globe.data.vertices:
  x,y,z=game(vert.co);a=(abs(x)-.064)/.031;b=(y-.502-.0046*a)/.024
  angle=math.atan2(b,a);d=math.hypot(a*1.19,b)
  k=(.78+.15*sin(angle*91)+.1*sin(angle*35))*(1-.33*b)*(.77+.23*cos((d-.68)*6))
  k*=smooth((math.hypot(a*2.12,b*1.37)-.92)/.06)*(1-smooth((d-.85)*6))
  colors.append((.005+.435*k,.006+.60*k,.008+.236*k))
 color_layer(globe,eye,colors)
 # Store the pigment coordinates before fitting each skull. GLTF flips V.
 uv=globe.data.uv_layers.new(name='Iris')
 for loop in globe.data.loops:
  x,y,z=game(globe.data.vertices[loop.vertex_index].co)
  a=(abs(x)-.064)/.031
  uv.data[loop.index].uv=(.5+.5*s*a,.5+.5*(y-.502-.0046*a)/.024)
 for upper in (False,True):
  sign=1 if upper else -1
  n,m=56,16
  def lid(u,v,opening):
   a=2*u-1
   fold=-.168+.036*a+.074*a*a
   edge=fold+(sign-fold)*opening*(1-(.053 if upper else .074)*(1-opening)*3.1) + (0 if upper else .033*a)*opening
   # A rolled margin overlaps the lens, then feathers into the face.
   q=min(1,v/.625)
   b=edge+(sign-edge)*q
   x,y,z=lens(u,.5+.5*b)
   z-=.00067+.00022*sin(q*pi)+.00035*exp(-((v-.086)/.068)**2)*max(0,1-a*a)
   f=max(0,(v-.625)/.375)
   wide=(1-a*a)**.5
   x+=s*a*.011*v*v
   y+=sign*(.0019*q+.011*f)*(.44+.56*wide)
   hit=surface.ray_cast((x,y,-.62),(0,0,1),.24)[0]
   if hit:
    z=min(z,hit.z-.001)
    z+=(hit.z+.002-z)*smooth((v-.48)/.52 if upper else f)
   return x,y,z
  # The short orbital coat shares the same four poses as the eyelid.
  # Keep each tuft fixed in the parameter space of the underlying fold.
  rng=random.Random(side+str(upper))
  roots=[]
  for _ in range(710):
   u=rng.uniform(.006,.994);v=rng.uniform(.255,.96)
   dx=rng.uniform(.0007,.0048)+.0011*(u-.5)
   dy=sign*rng.uniform(.0015,.0052)*(1-.83*u)
   dz=-.0006+.32*dx+.00045*rng.random()
   w=rng.uniform(.00015,.00034)/math.hypot(dx,dy)
   roots.append((u,v,dx,dy,dz,w))
  def geometry(op):
   points=[lid(i/n,j/m,op) for i in range(n+1) for j in range(m+1)]
   for u,v,dx,dy,dz,w in roots:
    x,y,z=lid(u,v,op)
    points.extend([(x+s*dy*w,y-dx*w,z-.00042),(x-s*dy*w,y+dx*w,z-.00042),
                   (x+s*dx,y+dy,z+dz-.001)])
   return points
  facesL=[]
  for i in range(n):
   for j in range(m):
    k=i*(m+1)+j
    facesL.append((k,k+1,k+m+2,k+m+1))
  start=(n+1)*(m+1)
  for k in range(start,start+3*len(roots),3):facesL.append((k,k+1,k+2))
  lidmesh=make(('UpperFold' if upper else 'LowerFold')+side,geometry(1),facesL,lidcoat,'Skull')
  # Fix both canthi; carry the short hairs with the same region of skin.
  pivot=lidmesh.vertex_groups.new(name=('UpperLid' if upper else 'LowerLid')+side)
  def lid_weight(indices,u,v):
   fraction=(1-(2*u-1)**2)*(1-smooth((v-.15)/.75))
   pivot.add(indices,fraction,'REPLACE')
   lidmesh.vertex_groups['Skull'].add(indices,1-fraction,'REPLACE')
  for i in range(n+1):
   for j in range(m+1):lid_weight([i*(m+1)+j],i/n,j/m)
  for i,(u,v,*_) in enumerate(roots):
   k=start+3*i
   lid_weight([k,k+1,k+2],u,v)
  def shade(u,v):
   a=u*2-1
   k=(.91+.026*sin(153*a+11*v))*(.54+.46*smooth((v-.08)/.47))
   cream=.085+.42*smooth((.28-u)/.28)+.35*smooth((v-.6)/.34)
   if upper:cream*=.40
   else:cream+=.28
   base=(.73,.316,.105) if upper else (.82,.47,.176)
   return tuple(k*(c+(p-c)*min(1,cream)) for c,p in zip(base,(.99,.825,.644)))
  colors=[]
  for i in range(n+1):
   # Bare lid margin runs wider into the inner canthus.
   inner=exp(-((i/n)/.20)**2)
   for j in range(m+1):
    if j==0:rgb=(.026,.011,.008) if upper else (.053,.024,.018)
    elif j==1:rgb=(.048,.022,.017) if upper else (.13+.08*inner,.057,.042)
    elif j<5:
     bare=(.080+.09*inner,.037+.027*inner,.026+.025*inner)
     blend=smooth((j-1)/(3+1.6*inner))
     rgb=tuple(a+(b-a)*blend for a,b in zip(bare,shade(i/n,j/m)))
    else:rgb=shade(i/n,j/m)
    colors.append(rgb)
  for u,v,*_ in roots:
   k=rng.uniform(.84,1.09)
   for f in [.93,.93,1.07]:colors.append(tuple(c*f*k for c in shade(u,v)))
  color_layer(lidmesh,lidcoat,colors)
  # Parametric lid-to-skin distance survives each morph and the four
  # skull fits. Dry guard hairs always use the far end of the mask.
  uv=lidmesh.data.uv_layers.new(name='LidMargin')
  for loop in lidmesh.data.loops:
   i,j=divmod(loop.vertex_index,m+1)
   uv.data[loop.index].uv=(i/n,j/m) if i<=n else (.5,1.)
  lidmesh.shape_key_add(name='Basis')
  for key,op in [('Relax',.72),('Squint',.36),('Shut',0)]:
   shape=lidmesh.shape_key_add(name=key,from_mix=False)
   for vert,point in zip(shape.data,geometry(op)):vert.co=xyz(point)
   if key=='Relax':shape.value=1
 # Rose inner canthus and the outer corner taper into the orbital rim.
 x,y,z=lens(0,.5)
 sphere('Canthus'+side,(x+.0005*s,y-.0001,z-.0007),(.00205,.00115,.00086),pink,'Skull')
 stroke('EyeCorner', [lens(1,.5),(s*.096,.507,-.489),(s*.099,.508,-.485)],.00069,liner)
 for j in range(2):
  x,y,z=lens(.50-.104*s+j*.065,.61+j*.059)
  sphere('Glint'+side,(x,y,z-.00035),(.00218-j*.00115,.00178-j*.00094,.00055),glint,'Skull')
 # Four staggered rows, with each root seated on the remeshed whisker pad.
 for j in range(12):
  row,col=divmod(j,3)
  x=.032+.009*col+.002*(row%2)
  y=.462-.008*row+.0016*col
  hit=surface.ray_cast((s*x,y,-.62),(0,0,1),.12)[0]
  z=hit.z
  # Lateral fan with a shallow rearward sweep. Sample the curve directly
  # so short upper rows cannot curl back around the nose in profile.
  reach=.116+random.uniform(.002,.036)+.022*col-.012*abs(row-1)
  lift=(.009,-.013,-.035,-.062)[row]+random.uniform(-.011,.011)
  sweep=(-.024,.044,.095)[col]+random.uniform(-.016,.016)
  # The shortest, nose-side whiskers project slightly forward. Keep
  # these flatter so the side silhouette does not curl vertically.
  if col==0:lift*=.62
  arc=.003 if col==0 else .009+.003*col-.001*row
  lift-=.002*col
  line=[]
  for k in range(9):
   t=k/8
   line.append((s*(x+reach*t*(1.13-.13*t)),y+lift*t+4*arc*t*(1-t),
     z+.001+sweep*t*(.66+.34*t)-.014*t*(1-t)))
  stroke('Mystacial',line,.00061-.000039*col,ivory)
  sphere('Follicle',(s*x,y,z-.00014),(.00052,.00047,.00043),liner,'Skull')
 # Fine supraorbital whiskers grow from the actual forehead surface.
 # Stagger their roots and sweep them up before they turn outwards.
 for j in range(2):
  x=s*(.060+.009*j)
  y=.540+.004*j
  z=skin_depth(x,y)
  line=[(x,y,z+.0005),(x+s*.008,y+.010,z-.006),
        (x+s*(.021+.004*j),y+.019,z-.008),
        (x+s*(.033+.009*j),y+.030-.006*j,z-.005+.004*j)]
  stroke('Mystacial',line,.00021-.00003*j,ivory)
 # Set the lip on the actual whisker pad, tapering into the cheek.
 lip=[]
 # Trace around the pad rather than projecting the corner from
 # the front, so the lip continues onto the side of the muzzle.
 for j in range(25):
  u=j/24
  angle=.81*u
  ray=Vector((s*sin(angle),0,-cos(angle)))
  y=.446-.011*(1-exp(-9*u))+.0025*sin(2*pi*u)*u
  hit=surface.ray_cast(Vector((0,y,-.479))+.16*ray,-ray,.16)[0]
  lip.append(tuple(hit+ray*(.00029-.0017*u**3)))
 stroke('Mouth',lip,.00039,liner)
 for x,z,key in [(.077,-.25,'Forepaw'),(.084,.207,'Hindpaw')]:
  # Central metacarpal pad with three rear lobes and smaller toe pads.
  def cushion(u,v):
   t=2*pi*v
   r=sin(pi*u)
   lobes=1-.107*cos(5*t)+.067*cos(3*t)
   return (s*x+.023*r*cos(t)*lobes,.005+.005*cos(pi*u),z+.021*r*sin(t)*lobes)
  grid('Pillow',cushion,12,32,pad,key+side,True)
  if key=='Forepaw':sphere('CarpalPad',(s*x,.074,z+.049),(.012,.011,.006),pad,'Carpus'+side)
  for j in range(4):sphere('Bean',(s*x+(j-1.5)*.019,.004,z-.044+abs(j-1.5)*.009),(.0084,.004,.012),pad,key+side)
# Heart-shaped nose leather, philtrum, inset wings and crescent nostrils.
def leather(u,v):
 a=2*u-1
 x=a*.023*(.12+.88*sin(2.01*v)**.64)
 y=.451+.022*v+.0007*v*sin(pi*abs(a))+.003*a*a-.004*v*a**4
 # Roll the outer edge into the skin on all sides, keeping a convex tip.
 relief=.0037-.0014*a*a-.0006*exp(-a*a*70)-.0016*exp(-((abs(a)-.58)/.20)**2-((v-.54)/.17)**2)
 z=skin_depth(x,y)+.0012-(.0012+relief)*smooth(min(1-abs(a),v,1-v)/.205)
 return x,y,z
grid('Nasal',leather,40,22,pink,'Skull')
stroke('Philtrum',[(0,y,skin_depth(0,y)-.0002) for y in (.453,.449,.446)],.0006,liner)
for s in [-1,1]:
 def slit(u,v):
  x,y,z=leather(.5+s*(.16+.31*u),.45+.096*sin(pi*u)+.185*(v-.5)*sin(pi*u)**.64)
  return x,y,z-.00038-.00029*sin(pi*u)
 grid('Naris',slit,16,5,liner,'Skull')
 stroke('NasalRim',[leather(.5+s*(.15+.31*j/10),.503+.15*sin(pi*j/10)) for j in range(11)],.00078,pink)
# Merge rigid details by material except for the blinking eyes.
for m in [ivory,liner,inside,glint,pad]:
 objects=[o for o in scene.objects if o.type=='MESH' and o.data.materials[0]==m and not o.name.startswith(('Glint','Lid'))]
 if len(objects)>1:
  pick(objects[0])
  for o in objects:o.select_set(True)
  bpy.ops.object.join()
for o in scene.objects:
 if o.type=='MESH':
  if o.data.materials[0]==inside:
   # Dark conchal bowl, rose cartilage and translucent rolled rim.
   colors=[]
   for vert in o.data.vertices:
    x,y,z=game(vert.co)
    shade=exp(-((abs(x)-.101)/.027)**2-((y-.603)/.031)**2)
    vein=exp(-((abs(x)-.106-.38*(y-.60)+.002*sin(168*y))/.0011)**2)
    vein+=.64*exp(-((abs(x)-.114+.19*(y-.628)+.0017*sin(242*y))/.00095)**2-((y-.625)/.016)**2)
    shade+=.29*exp(-((abs(x)-.107)/.009)**2-((y-.601)/.011)**2)
    tint=.96-.62*shade+.036*sin(y*394+abs(x)*151)+.023*sin(x*624)
    colors.append((.78*tint,.414*tint*(1-.29*vein),.29*tint*(1-.23*vein)))
   color_layer(o,inside,colors)
  for p in o.data.polygons:p.use_smooth=True
for o in scene.objects:
 if o.type!='MESH':continue
 mesh=o.data
 if mesh.materials[0]==ivory:continue
 if mesh.shape_keys:
  for block in mesh.shape_keys.key_blocks:
   for v in block.data:v.co=portrait(v.co)
 for v in mesh.vertices:v.co=portrait(v.co)
 mesh.update()
# Relax only the temple between the outer lid and the root of the
# pinna. Exclude the moving ear, the whisker roots and the lid margin.
pick(body)
temple=body.vertex_groups.new(name='TempleBlend')
for v in body.data.vertices:
 x,y,z=game(v.co)
 weight=smooth((abs(x)-.068)/.022)*smooth((y-.474)/.033)*smooth((.577-y)/.021)
 weight*=smooth((-.316-z)/.05)*smooth((z+.488)/.028)
 if weight:temple.add([v.index],weight,'REPLACE')
polish=body.modifiers.new('Temple','SMOOTH')
polish.vertex_group=temple.name
polish.factor=.82
polish.iterations=44
bpy.ops.object.modifier_move_to_index(modifier=polish.name,index=0)
bpy.ops.object.modifier_apply(modifier=polish.name)
body.vertex_groups.remove(body.vertex_groups['TempleBlend'])
# Bind in the fitted face coordinates. Keep the nose and whisker pads on
# the skull; only transfer skull influence, preserving the throat blend.
skull_group=body.vertex_groups['Skull']
jaw_group=body.vertex_groups['Mandible']
chin_count=0
for v in body.data.vertices:
 x,y,z=game(v.co)
 if z>=-.415 or y>.45 or abs(x)>.062:continue
 seam=y-.445-.004*(1-smooth(abs(x)/.011))
 fraction=(1-smooth((seam+.008)/.010))*(1-smooth((abs(x)-.025)/.036))
 fraction*=smooth((-.415-z)/.057)
 if fraction<=0:continue
 weight=next((g.weight for g in v.groups if g.group==skull_group.index),0)
 if weight:
  skull_group.add([v.index],weight*(1-fraction),'REPLACE')
  jaw_group.add([v.index],weight*fraction,'REPLACE')
  if weight*fraction>.85:chin_count+=1
if not chin_count:raise RuntimeError('Missing mandible weights')
pick(rig)
scene.render.fps=30
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  area.spaces.active.region_3d.view_distance=2.05
  area.spaces.active.region_3d.view_location=(0,0,.37)
  area.spaces.active.shading.color_type='VERTEX'
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('Caitsith.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.abspath('hero.glb'),export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',export_yup=True)
