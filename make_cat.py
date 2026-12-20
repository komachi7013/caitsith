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
liner=mat('Lash',(.036,.012,.006))
pink=mat('Nose',(.41,.125,.099),.45)
inside=mat('Pinna',(.54,.225,.17))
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
 (-.427,.432,0,.012,.013),(-.38,.432,0,.088,.099),(-.318,.403,0,.099,.128),
 (-.257,.364,0,.112,.161),(-.192,.35,0,.123,.167),(-.102,.348,0,.129,.151),
 (-.003,.352,0,.125,.139),(.097,.362,0,.113,.136),(.174,.374,0,.112,.136),
 (.243,.369,0,.126,.145),(.31,.361,0,.112,.13),(.359,.363,0,.082,.096),(.386,.365,0,.008,.024)])
loft('Skull',[(-.561,.456,0,.01,.009),(-.544,.451,0,.052,.037),(-.518,.461,0,.071,.063),
 (-.49,.492,0,.103,.096),(-.443,.494,0,.135,.124),(-.391,.496,0,.14,.138),
 (-.343,.496,0,.119,.116),(-.29,.474,0,.081,.085),(-.264,.45,0,.003,.003)])
sphere('Chin',(0,.418,-.505),(.056,.032,.047))
loft('Brush',[(z,.402,0,r,r) for z,r in [(.296,.049),(.39,.041),(.5,.037),(.72,.033),(.92,.028),(.996,.024),(1.016,.013),(1.022,.002)]])
for s in (-1,1):
 sphere('Cheek',(s*.078,.461,-.443),(.062,.067,.058))
 sphere('Muzzle',(s*.032,.449,-.53),(.044,.038,.037))
 sphere('Brow',(s*.064,.526,-.485),(.045,.028,.024))
 loft('Pinna',[(.538,-.39,s*.083,.065,.048),(.59,-.388,s*.095,.062,.036),(.635,-.377,s*.112,.041,.024),(.683,-.368,s*.13,.014,.012),(.693,-.365,s*.133,.003,.003)],1)
 # Anterior elbow bends back, stifle bends forward; hock and carpus taper into digits.
 loft('Foreleg',[(.019,-.24,s*.077,.027,.019),(.054,-.236,s*.077,.029,.034),(.095,-.223,s*.077,.026,.028),
 (.177,-.201,s*.079,.033,.036),(.23,-.17,s*.09,.037,.042),(.265,-.196,s*.083,.047,.061),(.325,-.24,s*.084,.054,.069),(.398,-.229,s*.084,.058,.079),(.462,-.196,s*.071,.048,.06),(.497,-.167,s*.069,.021,.028)],1)
 loft('Hindleg',[(.017,.216,s*.084,.026,.022),(.071,.246,s*.085,.029,.03),(.131,.284,s*.089,.031,.036),(.17,.268,s*.09,.036,.049),
 (.214,.218,s*.094,.045,.057),(.253,.189,s*.092,.054,.08),(.31,.203,s*.087,.068,.104),(.383,.235,s*.081,.072,.096),(.439,.24,s*.075,.058,.072),(.491,.237,s*.063,.025,.043)],1)
 for z,x in [(-.25,.077),(.207,.084)]:
  sphere('Palm',(s*x,.034,z),(.041,.033,.051))
  for j in range(4):sphere('Digit',(s*x+(j-1.5)*.019,.021,z-.044+abs(j-1.5)*.009),(.015,.021,.025))
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active=body
bpy.ops.object.join()
body.data.remesh_voxel_size=.006
bpy.ops.object.voxel_remesh()
mod=body.modifiers.new('Polish','SMOOTH');mod.factor=.74;mod.iterations=7
bpy.ops.object.modifier_apply(modifier=mod.name)
for p in body.data.polygons:p.use_smooth=True
# Carve tear ducts, orbital sockets and the channel along the muzzle.
for v in body.data.vertices:
 x,y,z=game(v.co)
 if z<-.43:
  z+=.018*exp(-((abs(x)-.067)/.033)**2-((y-.496)/.026)**2)*smooth((-.437-z)/.035)
  z+=.003*exp(-(x/.006)**2)*smooth((-.532-z)/.012)
 if y>.532 and -.454<z<-.38:
  z+=.02*exp(-((abs(x)-.098)/.036)**2-((y-.602)/.055)**2)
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
for i in range(14):
 bone('Tail%02d'%i,(0,.402,.33+.049*i),(0,.402,.379+.049*i),'Tail%02d'%(i-1) if i else 'Pelvis')
for s,side in [(-1,'L'),(1,'R')]:
 bone('Ear'+side,(s*.089,.552,-.39),(s*.133,.692,-.365),'Skull')
 for chain,points,parent in [
  (['Scapula','Humerus','Radius','Carpus','Forepaw'],[(.07,.456,-.168),(.082,.342,-.251),(.08,.229,-.171),(.077,.083,-.227),(.077,.03,-.25),(.077,.018,-.299)],'Thorax'),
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
 if z>.323 and (z>.375 or abs(y-.402)<.043):
  t=max(0,min(12.999,(z-.33)/.049));i=int(t)
  a=smooth((z-.323)/.067)
  return {'Pelvis':1-a,'Tail%02d'%i:a*(1+i-t),'Tail%02d'%(i+1):a*(t-i)}
 w={}
 def pair(a,b,k,amount=1):
  v=smooth(k);w[a]=amount*(1-v);w[b]=amount*v
 if z<-.29:
  if y>.541:pair('Skull','Ear'+side,(y-.55)/.066*smooth((x-.019)/.035))
  else:pair('Neck','Skull',(-z-.291)/.086)
 elif z<-.208:pair('Thorax','Neck',(-z-.208)/.082)
 elif z<-.04:w={'Thorax':1}
 elif z<.057:pair('Thorax','Lumbar',(z+.04)/.097)
 else:pair('Lumbar','Pelvis',(z-.057)/.122)
 front=z<0
 outer=smooth((x-.046)/.083)
 amount=max(smooth((.316-y)/.11),outer*.95*smooth((.497-y)/.143))*smooth((abs(z)-.064)/.087)
 if front:amount*=1-smooth((y-.2)/.16)*smooth((abs(z)-.269)/.067)
 # Keep medial belly vertices from inheriting the opposite swinging leg.
 amount*=smooth((x-.012)/.043)
 if y<.18:amount=1
 for k in w:w[k]*=1-amount
 if front:
  if y>.299:pair('Humerus'+side,'Scapula'+side,(y-.299)/.106,amount)
  elif y>.145:pair('Radius'+side,'Humerus'+side,(y-.184)/.091,amount)
  elif y>.054:pair('Carpus'+side,'Radius'+side,(y-.061)/.05,amount)
  else:pair('Forepaw'+side,'Carpus'+side,(y-.022)/.032,amount)
 else:
  if y>.191:pair('Tibia'+side,'Femur'+side,(y-.195)/.094,amount)
  elif y>.072:pair('Hock'+side,'Tibia'+side,(y-.103)/.071,amount)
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
  pattern=cos(68*z+sin(12*z)+8*(y-.4))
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
 elif y<.267:
  pattern=cos(107*y+sin(z*21))
  cream=smooth((.115-y)*27)
 else:
  pattern=cos(72*z+14*x+2*sin(y*16+z*8)+.59*sin(z*41)+.46*sin(y*52+z*34)+.21*sin(z*114+y*64))
  cream=max(cream,smooth((.32-y)*15)*smooth((-.18-z)*16))
 stripe=smooth((pattern-.22+jitter)*1.56)
 if z>-.31 and z<.33:stripe=max(stripe,.55*smooth((.028-x)*40))
 mult=(.93+.61*jitter)*(.84+.16*smooth((y-.21)/.23))
 return [mult*((a+(b-a)*stripe)*(1-cream)+c*cream) for a,b,c in zip((.77,.303,.075),(.217,.054,.012),(.975,.813,.624))]
color_layer(body,coat,[tabby(*game(v.co)) for v in body.data.vertices])
def stroke(name,points,r,m,bone='Skull'):
 def fn(u,v):
  p=Vector(interp(points,u));axis=(Vector(interp(points,min(1,u+.003)))-Vector(interp(points,max(0,u-.003)))).normalized()
  a=axis.cross(Vector((0,1,0))).normalized();b=axis.cross(a)
  return p+(a*cos(v*2*pi)+b*sin(v*2*pi))*r*(1-.91*u if name=='Mystacial' else 1)
 grid(name,fn,16,6,m,bone,True)
for s,side in [(-1,'L'),(1,'R')]:
 def pinna(u,v):
  a=(v*2-1);t=.593+.081*u
  return s*(.094+.035*u+a*.042*(1-u)**.66),t-.027*(1-u)*abs(a),-.423+.044*u+.006*(1-a*a)*(1-u)
 grid('Concha',pinna,24,36,inside,'Ear'+side)
 for j in range(8):
  x,y,z=pinna(j*.067+random.random()*.05,.96)
  stroke('Mystacial',[(x,y,z),(x-.009*s,y+.007,z-.012),(x-(.014+random.random()*.019)*s,y+.016+random.random()*.013,z-.016)],.00053,ivory,'Ear'+side)
 def lens(u,v):
  a=2*u-1;b=2*v-1;d=(1-a*a)**.78
  return (s*(.065+.033*a),.495+.022*b*d+.006*a,-.513+.019*a-.011*(1-a*a)*(1-b*b))
 globe=grid('Eye'+side,lens,48,36,eye,'Skull')
 colors=[]
 for vert in globe.data.vertices:
  x,y,z=game(vert.co);a=(abs(x)-.064)/.037;b=(y-.495-.006*a)/.023
  angle=math.atan2(b,a);d=math.hypot(a*1.28,b)
  k=(.7+.21*sin(angle*91)+.13*sin(angle*35))*(1-.45*b)*(.57+.43*cos((d-.69)*6))
  k*=smooth((math.hypot(a*3.22,b*1.1)-.915)/.092)*(1-smooth((d-.89)*5))
  colors.append((.005+.61*k,.006+.62*k,.004+.16*k))
 color_layer(globe,eye,colors)
 for edge in [0,1]:
  stroke('Lid'+side,[lens(j/14,edge) for j in range(15)],.0023 if edge else .00135,liner)
 for j in range(2):
  x,y,z=lens(.50-.093*s+j*.074,.729+j*.074)
  sphere('Glint'+side,(x,y,z-.0006),(.0031-j*.0016,.0036-j*.0018,.0016),glint,'Skull')
 for j in range(10):
  x=.042+.005*(j%3);y=.465-j*.0036
  stroke('Mystacial',[(s*x,y,-.550),(s*.094,y+.014-.0021*j,-.575-.002*(j%3)),(s*.151,y+.022-j*.005+random.uniform(-.004,.004),-.572+.004*j),(s*(.2+random.random()*.051),y+.006-.008*j+random.uniform(-.007,.007),-.549+random.random()*.052)],.00062,ivory)
  sphere('Follicle',(s*x,y,-.554),(.0016,.0016,.0016),liner,'Skull')
 for j in range(3):
  stroke('Mystacial',[(s*.062,.537,-.496),(s*.094,.574,-.505),(s*(.137+.009*j),.595+.019*j,-.482)],.00068,ivory)
 stroke('Mouth',[(0,.448,-.564),(.008*s,.433,-.561),(.024*s,.425,-.559),(.054*s,.423,-.545)],.00145,liner)
 for x,z,key in [(.077,-.25,'Forepaw'),(.084,.207,'Hindpaw')]:
  sphere('Pillow',(s*x,.004,z),(.022,.005,.02),pad,key+side)
  for j in range(4):sphere('Bean',(s*x+(j-1.5)*.019,.004,z-.044+abs(j-1.5)*.009),(.009,.004,.011),pad,key+side)
grid('Nasal',lambda u,v: ((u-.5)*.039*(.27+.73*v),.453+.018*v+.003*cos(u*4*pi),-.569+.017*(u-.5)**2+.004*(v-.55)**2),24,16,pink,'Skull')
for s in [-1,1]:sphere('Naris',(s*.011,.465,-.568),(.004,.0022,.0025),liner,'Skull')
# Merge rigid details by material except for the blinking eyes.
for m in [ivory,liner,inside,glint,pad]:
 objects=[o for o in scene.objects if o.type=='MESH' and o.data.materials[0]==m and not o.name.startswith(('Glint','Lid'))]
 if len(objects)>1:
  pick(objects[0])
  for o in objects:o.select_set(True)
  bpy.ops.object.join()
for o in scene.objects:
 if o.type=='MESH':
  for p in o.data.polygons:p.use_smooth=True
pick(rig)
scene.render.fps=30
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  area.spaces.active.region_3d.view_distance=2.05
  area.spaces.active.region_3d.view_location=(0,0,.37)
  area.spaces.active.shading.color_type='VERTEX'
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('Caitsith.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.abspath('hero.glb'),export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',export_yup=True)
