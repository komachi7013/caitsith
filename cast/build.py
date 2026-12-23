"""Tsukimi original wardrobe, face fitting, armatures and game export."""
from pathlib import Path
import json, os, hashlib
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from base import *
from resident.fit import character,digits
from anatomy import sculpt_head,refine,drape
exec((Path(__file__).resolve().parents[1]/'primitives.py').read_text())
from mathutils import Quaternion
tiles=tar=wall=None
def fabric(n):return material(n,tex=n+'.jpg',bump='thread_n.jpg',rough=.82,strength=.62)
oat,navy,olive,clay,jeans=map(fabric,['Oat','Indigo','Olive','Clay','Jeans'])
black=material('Rubber','171920')
leather=material('Leather','4f3227',rough=.34)
brass=material('Brass','d6ad73',.68,.27)
thread=material('Ecru','ecd8be')
white=material('Sclera','e4d8cd',rough=.23)
iris=material('Umber','452a1d',rough=.24)
pupil=material('Pupil','0b0810',rough=.17)
glint=material('Eye light','fffff9',light=.6)
inside=material('Mouth','381a1c')
edge=material('Oxblood','53221d',.25,.27)
def surface(m,fn,n=44,h=18):
 vs=[];fs=[];uvs=[]
 for j in range(h+1):
  for i in range(n):
   vs.append(fn(i*2*pi/n,j/h))
   if j:
    a=j*n+i;b=j*n+(i+1)%n
    fs.append((a-n,b-n,b,a))
    uvs.append([(u/n*2,v/h*2) for u,v in [(i,j-1),(i+1,j-1),(i+1,j),(i,j)]])
 geom(m,vs,fs,uvs,smooth=True)
def oval(m,x,y,z,w,h,d,n=22):
 def fn(a,t):
  b=pi*(t-.5)
  return x+w*sin(a)*cos(b),y+h*sin(b),z+d*cos(a)*cos(b)
 surface(m,fn,n,14)
def loop(m,x,y,z,w,d,r):
 pipe(m,[(x+w*sin(a*pi/32),y,z+d*cos(a*pi/32)) for a in range(64)],r,7,True)
def newpart(b):
 assembly(role+'_'+b)
 bind[collection]=b
def morph(obj,states):
 obj.shape_key_add(name='Basis')
 for key,offset in states.items():
  k=obj.shape_key_add(name=key,from_mix=False);k.value=0
  for v,d in zip(k.data,offset):v.co+=Vector(xyz(d))
def attach(name):
 # Fit texture cards to the deformed head using the supplied barycentric anchors.
 data=(source/(name+'.mhclo')).read_text().split('verts 0')[1].strip().splitlines()
 vs=[];bt={key:[] for key in ('Brow','Concern')};fs=[];tex=[];tc=[]
 for row in data:
  t=row.split()
  if len(t)!=9:break
  w=np.array(t[3:6],float);ids=list(map(int,t[:3]))
  vs.append(w@a[ids]+np.array(t[6:],float)*k)
  for key in bt:bt[key].append(w@states[key][ids])
  x,y,z=vs[-1]
  if name=='bob02' and z>0 and x<.025:
   t=min(1,(.025-x)/.03)*min(1,z/.06)*math.exp(-((y-1.617)/.061)**2)*min(1,max(0,(x+.094)/.055))
   vs[-1][0]-=.065*t
   vs[-1][1]+=.039*t
   vs[-1][2]-=.016*t
  if name=='short03':
   t=min(1,max(0,z/.076))*min(1,max(0,(1.732-y)/.066))
   vs[-1][1]+=.053*t
   vs[-1][2]-=.015*t
 for line in open(source/(name+'.obj')):
  t=line.split()
  if not t:continue
  if t[0]=='vt':tc.append(tuple(map(float,t[1:3])))
  if t[0]=='f':
   indices=[v.split('/') for v in t[1:]]
   fs.append(tuple(int(v[0])-1 for v in indices));tex.append([tc[int(v[1])-1] for v in indices])
 m=material(name,tex=name+'.png',rough=.52)
 nodes=m.node_tree.nodes
 m.node_tree.links.new(next(node for node in nodes if node.type=='TEX_IMAGE').outputs['Alpha'],nodes['Principled BSDF'].inputs['Alpha'])
 geom(m,vs,fs,tex,smooth=True)
 emit()
 if name=='eyebrow001':morph(collection.objects[-1],bt)
def skinpatch():
 hidden=resident.data['bodyHidden']
 ff=[f for f in faces if all(not hidden[i] and a[i,1]>.115 for i,j in f)]
 ids=sorted({i for f in ff for i,j in f});lookup={v:q for q,v in enumerate(ids)}
 geom(skin,a[ids],[tuple(lookup[i] for i,j in f) for f in ff],[[uv[j] for i,j in f] for f in ff],smooth=True)
 emit()
 weights[collection.objects[-1]]={b:w[ids] for b,w in bodyweights.items()}
 return ids
def face():
 newpart('Head')
 ids=skinpatch()
 morph(collection.objects[-1],{name:d[ids] for name,d in states.items()})
 attach('eyebrow001')
 attach({'Home':'bob02','Cook':'short01','Walk':'short03'}[role])
 oval(inside,0,1.547,.062,.028,.016,.012)
 if role!='Cook':
  # Fine swept strands laid on the front hair cards.
  from mathutils.bvhtree import BVHTree
  hair=next(o.data for o in collection.objects if o.data.materials[0].name.startswith(('bob','short')))
  bvh=BVHTree.FromPolygons([(v.co.x,v.co.z,-v.co.y) for v in hair.vertices],[p.vertices[:] for p in hair.polygons])
  locks=[material('Chestnut',n,rough=.38) for n in ['271a17','493328','1e1615','36251d']]
  for i in range(280):
   start=random.uniform(.003,.075)
   pts=[]
   for j in range(23):
    t=j/22
    u=start-.152*t
    y=1.73-.083*t**1.42-.018*start/.075+.002*sin(4*t+i)
    v,n,_,_=bvh.ray_cast((u,y,.19),(0,0,-1),.161)
    if v is None or (len(pts) and (v-pts[-1]).length>.018):
     if len(pts)>2:break
     pts=[];continue
    pts.append(v+Vector((0,0,.0006)))
   if len(pts)>3:pipe(random.choice(locks),pts,.00016,3)
 if role=='Cook':
  stubble=material('Stubble','352d29')
  # Pepper-grey whiskers on the chin and jaw
  from mathutils.bvhtree import BVHTree
  bvh=BVHTree.FromPolygons(a,[[v[0] for v in f] for f in faces])
  for i in range(680):
   u=random.uniform(-.061,.061);h=random.uniform(1.508,1.538)+.018*(u/.061)**2
   v,n,_,_=bvh.ray_cast((u,h,.145),(0,0,-1),.102)
   if v and n.z>.2:pipe(stubble if i%8 else thread,[v,v+n*.0005+Vector((0,-.00078,0))],.00021,3)
  # Fit the band over the occipital curve, keeping the forehead edge fixed.
  surface(oat,lambda u,t:(.095*sin(u),1.663+.043*t+.004*sin(3*u),-.026+.124*cos(u)+.002*sin(t*14)))
  for y in [1.67,1.698]:loop(navy,0,y,-.026,.096,.126,.0011)
  oval(oat,0,1.677,-.157,.028,.021,.022)
 if role=='Home':
  pipe(brass,[(-.01,1.627,.096),(0,1.63,.1),(.01,1.627,.096)],.0013)
 for s in [-1,1]:
  x=s*.031
  if role=='Home':
   pipe(edge,[(x+.023*cos(i*pi/28),1.623+.019*sin(i*pi/28),.097-.004*s*cos(i*pi/28)) for i in range(56)],.00145,8,True)
   pipe(brass,[(x*1.73,1.63,.093),(s*.07,1.63,.076),(s*.081,1.63,-.019)],.00145)
   oval(brass,s*.078,1.586,.002,.004,.004,.004)
  newpart('Eye'+str(s))
  oval(white,x,1.625,.066,.015,.014,.016,36)
  oval(iris,x,1.625,.081,.0062,.0062,.0014)
  oval(pupil,x,1.625,.082,.0033,.0033,.0007)
  oval(glint,x-.0021,1.627,.0825,.00092,.00092,.00045,12)
  newpart('Head')
def loft(m,rows,wrinkle=.002,folds=()):
 # Cubic radial profiles with diagonal compression folds.
 def fn(u,t):
  f=t*(len(rows)-1);j=int(f);v=f-j
  p,q,r,l=[np.array(rows[min(len(rows)-1,max(0,j+i))]) for i in [-1,0,1,2]]
  y,x,z,w,d=q+.5*v*(r-p+v*(2*p-5*q+4*r-l+v*(3*q-3*r+l-p)))
  dr=wrinkle*(sin(9*u+4*t)+.5*cos(u*15-7*t))
  for level,width in folds:
   distance=(y-level+.026*sin(u*2+level*25))/width
   dr+=wrinkle*2.2*math.exp(-distance**2)*sin(3*distance)
  return x+(w+dr)*sin(u),y,z+(d+dr)*cos(u)
 surface(m,fn,40,(len(rows)-1)*6)
 return fn
def casual():
 newpart('Spine')
 for mat,vs,fs,tc,w in resident.outfit():
  drape(vs,fs,mat)
  # Give the joined sleeve head clearance over the moving clavicle.
  if mat=='Ochre':
   x,y,z=vs.T
   y+=.006*np.exp(-((abs(x)-.111)/.065)**2)*np.clip((y-1.39)/.059,0,1)
  if mat in ('Parka','Workwear','Ochre'):
   x,y,z=vs.T
   seam=np.clip((abs(x)-.16)/.04,0,1)
   height=1.25 if mat!='Parka' else .876
   band=np.exp(-((y-height)/.057)**2)*seam
   z+=.0028*band*np.sin(141*y+27*x)*np.sign(z+.016)
  normal='Weave_n.jpg' if role=='Home' else None if mat in ('Runners','Clogs') else mat+'_n.jpg'
  geom(material(mat,tex=mat+'.jpg',bump=normal,strength=.55,rough=.78 if normal else .53),vs,fs,tc,smooth=True)
  emit()
  obj=collection.objects[-1]
  weights[obj]=w
  sub=obj.modifiers.new('Drape','SUBSURF');sub.levels=sub.render_levels=1
  if mat in ('Clogs','Runners'):continue
  hem=obj.modifiers.new('Hem','SOLIDIFY');hem.thickness=.0025
 if role!='Home':return
 # Fine brass chain follows the fitted shirt.
 from mathutils.bvhtree import BVHTree
 shirt=collection.objects[0].data
 tree=BVHTree.FromPolygons([v.co for v in shirt.vertices],[p.vertices[:] for p in shirt.polygons])
 chain=[]
 for u in np.linspace(-1,1,65):
  x=.081*u
  y=1.319+.126*abs(u)**1.32
  hit=tree.ray_cast(Vector((x,-.35,y)),Vector((0,1,0)))[0]
  if hit:chain.append((x,y,-hit.y+.002))
 if chain:
  pipe(brass,chain,.00125)
  z=chain[len(chain)//2][2]
  oval(brass,0,1.308,z+.005,.0105,.013,.003)
  oval(iris,0,1.308,z+.007,.007,.009,.002)
 emit()
 for s in (-1,1):
  newpart('Foot' +str(s))
  x,_,z=resident.pivots['Foot'+str(s)]
  upper=loft(oat,[(.002,x,z+.058,.001,.001),(.003,x,z+.058,.046,.112),(.009,x,z+.059,.054,.127),(.028,x,z+.06,.055,.129),(.043,x,z+.057,.054,.119),(.058,x,z+.024,.049,.085),(.088,x,z,.043,.061),(.126,x,z,.039,.048),(.183,x,z,.038,.043)],.0006)
  for i in range(3):loop(oat,x,.116+.005*i,z,.039,.049,.0025)
  # Soft rubber outsole, welt and stitched vamp on the ankle slippers.
  loft(black,[(.001,x,z+.058,.044,.108),(.003,x,z+.059,.054,.127),
              (.012,x,z+.059,.055,.13),(.016,x,z+.059,.054,.128)],.00018)
  loop(oat,x,.017,z+.059,.055,.129,.0018)
  # Raised U-shaped apron seam and recessed stitches use the same
  # surface function as the upper, including its asymmetric folds.
  def vamp(t,offset):
   a=t*1.58
   px,py,pz=upper(a,.505+.13*abs(t)**1.7)
   return px+offset*sin(a),py+offset*.5,pz+offset*cos(a)
  pipe(leather,[vamp(i/36,.0009) for i in range(-36,37)],.00165,6)
  for i in range(-17,18):
   pipe(thread,[vamp((i+q)/18,.0024) for q in (-.29,0,.29)],.00061,5)
  for angle in [-1.54,1.54]:
   pipe(leather,[upper(angle-.12*i/12,.635+.275*i/12) for i in range(13)],.0016,6)
  loop(leather,x,.025,z+.06,.055,.129,.00145)
def rigging():
 data=bpy.data.armatures.new(role)
 rig=bpy.data.objects.new(role,data);scene.collection.objects.link(rig)
 bpy.context.view_layer.objects.active=rig
 bpy.ops.object.mode_set(mode='EDIT')
 def bone(n,p,parent=None):
  p=resident.pivots.get(n,p)
  b=data.edit_bones.new(role+n);b.head=xyz(p);b.tail=b.head+Vector((0,0,.091))
  if parent:b.parent=data.edit_bones[role+parent]
 bone('Hips',(0,.887,0))
 bone('Spine',(0,1,0),'Hips')
 bone('Head',(0,1.52,-.016),'Spine')
 for s in [-1,1]:
  q=str(s)
  bone('Eye'+q,(.031*s,1.625,.066),'Head')
  bone('Arm'+q,(s*.202,1.393,0),'Spine')
  bone('Elbow'+q,(s*.243,1.119,-.013),'Arm'+q)
  side='L' if s>0 else 'R'
  wrist='Wrist'+side
  bone(wrist,resident.pivots[wrist],'Elbow'+q)
  for digit in digits:
   parent=wrist
   for i in range(1,4):
    name=digit.title()+str(i)+side
    bone(name,resident.pivots[name],parent)
    parent=name
  bone('Leg'+q,(s*.098,.867,0),'Hips')
  bone('Knee'+q,(s*.101,.467,.012),'Leg'+q)
  bone('Foot'+q,(s*.102,.095,0),'Knee'+q)
 bpy.ops.object.mode_set(mode='OBJECT')
 for col,name in bind.items():
  for obj in col.objects:
   obj.parent=rig
   mod=obj.modifiers.new('Tailoring','ARMATURE');mod.object=rig
   if obj in weights:
    for b,w in weights[obj].items():
     ids=np.flatnonzero(w>.0001)
     if len(ids):
      group=obj.vertex_groups.new(name=role+b)
      for i in ids:group.add([int(i)],float(w[i]),'REPLACE')
    bpy.context.view_layer.objects.active=obj
    for modifier in list(obj.modifiers)[:-1]:
     bpy.ops.object.modifier_apply(modifier=modifier.name)
    continue
   obj.vertex_groups.new(name=role+name)
   mix=None
   if name.startswith('Arm'):mix=('Elbow'+name[3:],1.119,.074)
   if name.startswith('Leg'):mix=('Knee'+name[3:],.467,.077)
   if name=='Spine':mix=('Hips',1.038,.161)
   if name=='Head':mix=('Spine',1.498,.026)
   if not mix:
    obj.vertex_groups[0].add(list(range(len(obj.data.vertices))),1,'REPLACE');continue
   second,height,span=mix;obj.vertex_groups.new(name=role+second)
   if name=='Spine':
    for s in [-1,1]:obj.vertex_groups.new(name=role+'Leg'+str(s))
   for v in obj.data.vertices:
    f=max(0,min(1,.5+(v.co.z-height)/(2*span)))
    if f:obj.vertex_groups[0].add([v.index],f,'REPLACE')
    h=0
    if name=='Spine':
     h=(1-f)*max(0,min(.86,(.961-v.co.z)*(4.3 if role=='Cook' else 1.24)))
     if h:obj.vertex_groups[2+int(v.co.x>0)].add([v.index],h,'REPLACE')
    if 1-f-h>0:obj.vertex_groups[1].add([v.index],1-f-h,'REPLACE')
 return rig
library=Path(os.environ.get("CAITSITH_ASSET_DIR","~/work/assets")).expanduser()
catalog=json.loads((here.parent/'assets-manifest.json').read_text())
def expression(name):
 entry=catalog['mh-'+name]
 path=library/entry['path']
 if hashlib.sha256(path.read_bytes()).hexdigest()!=entry['sha256']:raise ValueError(path)
 return delta(name,path.parent)
def paired(part,action):
 return sum(expression(part+'-'+side+'-'+action) for side in ('left','right'))
expressions={
 'SoftEyes':paired('eye','slit'),
 'WideEyes':paired('eye','opened-up'),
 'Concern':paired('eyebrows','inner-up')+.39*expression('mouth-depression'),
 'Press':expression('mouth-compression')
}
rigs=[]
for role in ['Cook','Home','Walk']:
 a,k=head(role)
 states={'Blink':k*(delta('eye-left-closure')+delta('eye-right-closure')),'Brow':k*(delta('eyebrows-left-up')+delta('eyebrows-right-up')),'Smile':k*delta('mouth-corner-puller'),'Speak':k*delta('mouth-open')}
 states.update({name:k*d for name,d in expressions.items()})
 skin=material(role+' skin',tex=role+'.jpg',rough=.54)
 skin.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value=.062
 bind={}
 weights={}
 resident=character(role)
 a,bodyweights=resident.fit(a)
 sculpt_head(a,role)
 if role=='Home':
  # Leave the actual neck and visible forearms untouched.
  x,y,z=a.T
  inset=np.clip((abs(x)-.048)/.032,0,1)*np.exp(-((y-1.457)/.05)**2)
  y-=.012*inset
  z-=.008*inset*np.sign(z+.022)
 face()
 casual()
 emit()
 rig=rigging();rig.location.x=(len(rigs)-1)*.84;rigs.append(rig)
for body in [o for o in scene.objects if o.type=="MESH" and o.active_material.name.endswith(" skin")]:refine(body)
# Keep the original studio coiffures editable, but ship the new card set
# separately so the crowd never loads two unused styles or their textures.
for obj in scene.objects:
 obj.select_set(not (obj.type=='MESH' and obj.active_material.name.startswith(('short03','bob02','Chestnut'))))
bpy.ops.export_scene.gltf(filepath=str(here/'Neighbors.glb'),use_selection=True,export_format='GLB',export_apply=False,export_animations=False,export_yup=True,export_morph=True,export_morph_normal=True,export_try_sparse_sk=True)
if '--game-only' in sys.argv:sys.exit(0)
assembly('Studio')
box(navy,0,1,-1,10,5,.12)
box(jeans,0,-.02,0,10,.04,6)
emit()
# Pose samples for inspection in Blender. Runtime poses are driven by the player.
scene.frame_start=1;scene.frame_end=97;scene.render.fps=24
for rig in rigs:
 for frame in range(1,98,2):
  phase=(frame-1)*pi/12
  weight=sin(phase/8)**2
  walk=rig.name=='Walk'
  feed=weight if rig.name=='Cook' else 0
  surprise=weight if rig.name=='Home' else 0
  def key(name,rx=0,ry=0,rz=0,y=0,z=0):
   b=rig.pose.bones[rig.name+name]
   b.rotation_mode='XYZ';b.rotation_euler=(rx,-rz,ry)
   b.location=(0,y,z)
   b.keyframe_insert('location',frame=frame);b.keyframe_insert('rotation_euler',frame=frame)
  key('Hips',0,0,0,-feed*.24-(.033+.021*cos(phase*2) if walk else 0),-.12*feed)
  key('Spine',.45*feed-.08*surprise,.14*weight)
  key('Head',.29*weight,.28*weight,-.14*surprise)
  for side in [-1,1]:
   q=str(side);swing=cos(phase)*side if walk else 0
   bend=(.22+.52*max(0,side*sin(phase)) if walk else 0)+1.62*feed
   key('Leg'+q,-bend*.5+.37*swing-.21*feed)
   key('Knee'+q,bend)
   key('Foot'+q,-bend*.5-.37*swing+.21*feed)
   key('Arm'+q,.31*swing-.64*feed-.48*surprise,0,side*(.09+.15*weight))
   key('Elbow'+q,-.14-.39*feed-1.12*surprise)
   suffix='L' if side>0 else 'R'
   key('Wrist'+suffix,-.09*swing-.2*feed,side*.17*feed,side*.11*surprise)
   for n,digit in enumerate(digits):
    flex=(.12+.038*n+.05*swing+.23*feed)*(1-.82*surprise)
    for i,gain in enumerate((.78,1,.55),1):
     key(digit.title()+str(i)+suffix,0,0,-side*flex*gain)
  for obj in rig.children:
   if not obj.data.shape_keys:continue
   for kf in obj.data.shape_keys.key_blocks[1:]:
    kf.value={'Smile':.54*feed,'Brow':.85*surprise,'Speak':.18*weight,'Blink':.76 if frame==23 else 0,'WideEyes':.33*surprise,'SoftEyes':.3*feed}.get(kf.name,0)
    kf.keyframe_insert('value',frame=frame)
scene.frame_set(1)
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
light('Softbox',(-2.1,2.8,2.7),(0,1.2,0),'ffdbbe',195,2.2)
light('Fill',(2,1.74,1.6),(0,1.45,0),'cedeff',74,1.6)
light('Moon',(.69,2.05,-.66),(0,1,0),'71d1ff',106,1)
light('Door',(-1.28,1.85,-.62),(-.46,1,0),'ff9f57',85,.64)
for name,p,target,lens in [('Trio',(.29,1.46,3.63),(0,1.313,0),53)]+[(r.name+'Face',(r.location.x+.143,1.614,.795),(r.location.x,1.615,0),66) for r in rigs]:
 cam=bpy.data.objects.new(name,bpy.data.cameras.new(name));scene.collection.objects.link(cam)
 cam.location=xyz(p);aim(cam,target);cam.data.lens=lens;cam.data.clip_start=.018
 if name=='Trio':scene.camera=cam
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  space=area.spaces.active;space.region_3d.view_perspective='CAMERA';space.overlay.show_overlays=False;space.shading.color_type='TEXTURE'
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Neighbors.blend'))
