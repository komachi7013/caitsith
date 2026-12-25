"""Fit three street cats to the Caitsith rest skeleton. Run from Caitsith.blend."""
import bpy,numpy as np
from pathlib import Path
from mathutils import Vector,Quaternion
from math import pi
out=Path(__file__).resolve().parent
scene=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0
original=bpy.data.objects['Rig']
source=list(original.children)
def smooth(t):
 t=np.clip(t,0,1)
 return t*t*(3-2*t)
# Fit the same orbital and cheek volume to the base and every blink.
# Sumi has a fine jaw, Mugi full cheeks, Hachi a short juvenile muzzle.
def fit(q,kind):
 x,y,z=q[:,0].copy(),q[:,2].copy(),-q[:,1].copy()
 h=smooth((-.249-z)*12)*smooth((y-.285)*15)
 ear=smooth((y-.54)*11)
 cheeks=np.exp(-((y-.452)/.046)**2-((z+.425)/.075)**2)
 muzzle=smooth((-.513-z)*21)*smooth((.51-y)*20)
 orbit=smooth((-.436-z)*23)*smooth((.066-abs(y-.507))*27)
 eye=[.016,-.044,.12][kind]*orbit
 face=[-.045,.082,.126][kind]
 q[:,0]+=x*h*(face+cheeks*[-.045,-.019,.018][kind]+ear*[-.045,.036,-.04][kind])
 if kind==1:
  # Round the temple-to-cheek transition and taper towards the jaw.
  lateral=smooth((abs(x)-.05)/.05)*smooth((-.267-z)/.112)
  contour=.007*np.exp(-((y-.489)/.051)**2)-.005*np.exp(-((y-.426)/.032)**2)
  contour+=.004*np.exp(-((y-.532)/.017)**2)
  q[:,0]+=np.sign(x)*lateral*contour
  # Preserve the original eye sockets, eyelids and muzzle. Only
  # reduce the outer cheek beyond the lateral corner of each eye.
  outer=smooth((abs(x)-.076)/.044)
  q[:,0]-=np.sign(x)*outer*h*(.009+.004*cheeks)
 q[:,0]+=(x-.045*np.sign(x))*eye*smooth(abs(x)*40)
 q[:,2]+=(y-.495)*h*face+(y-.506)*eye+ear*h*[.011,-.008,.004][kind]
 q[:,1]+=(z+.377)*h*face*.41+muzzle*[-.002,-.002,-.009][kind]

def reshape(obj,kind):
 mesh=obj.data
 p=np.empty(len(mesh.vertices)*3,'f')
 mesh.vertices.foreach_get('co',p)
 p=p.reshape(-1,3)
 x,y,z=p[:,0].copy(),p[:,2].copy(),-p[:,1].copy()
 head=smooth((-.249-z)*12)*smooth((y-.285)*15)
 tail=smooth((z-.336)*22)*smooth((y-.276)*17)
 body=(1-head)*(1-tail)*smooth((y-.139)*9)
 if obj.name.startswith('Groom'):
  root=p[0::3]*.5+p[1::3]*.5
  f=[.76,1.68,1.14][kind]
  p[2::3]+=((f-1)*(1-.77*head[2::3]))[:,None]*(p[2::3]-root)
 fit(p,kind)
 p[:,0]*=1+body*[-.154,.229,-.086][kind]+tail*[-.105,.20,.085][kind]
 # Match the wider limb chains without stretching the toes themselves.
 if kind==1:
  # Blend out the body expansion through the upper legs, avoiding
  # a pinched hock where the stockier torso meets the slender ankle.
  limb=(1-smooth((y-.105)/.205))*smooth((abs(z)-.065)/.056)
  p[:,0]-=.054*x*body*smooth((.332-y)/.115)
  p[:,0]+=np.sign(x)*smooth(abs(x)/.035)*limb*.019
 p[:,2]+=(y-.416)*tail*[-.105,.20,.085][kind]
 p[:,2]+=(y-.36)*body*[-.09,.138,-.07][kind]
 if mesh.shape_keys:
  for block in mesh.shape_keys.key_blocks:
   q=np.empty_like(p)
   block.data.foreach_get('co',q.ravel())
   fit(q,kind)
   block.data.foreach_set('co',q.ravel())
 mesh.vertices.foreach_set('co',p.ravel());mesh.update()
 attr=mesh.color_attributes.get('Coat')
 if not attr or obj.data.materials[0].name=='Pinna':return
 c=np.empty(len(p)*4,'f');attr.data.foreach_get('color',c);c=c.reshape(-1,4)
 if obj.name.startswith(('EyeL','EyeR')):
  c[:,:3]*=[[.51,1.22,1.08],[1.85,.78,.32],[.53,1.01,1.94]][kind]
 else:
  light=c[:,:3]@np.array([.36,.51,.13])
  grain=.012*np.sin(140*x+72*y)+.007*np.sin(334*z-132*y)+.004*np.sin(541*y+352*x)
  if kind==0:
   base=(.014+.052*light[:,None])*[.73,.81,1.08]
   mask=smooth((.044-abs(x+.009)+grain*.4-abs(y-.333)*.45)*83)*smooth((-.239-z)*55)
  elif kind==1:
   # Mugi: broken calico saddle, split cap and a white muzzle.
   ink=(.013+.064*light[:,None])*[.82,.83,.95]
   amber=(.34+.81*light[:,None])*[.98,.407,.115]
   cap=smooth((x+.014+.17*(y-.5)+grain*.43)*65)
   patches=smooth((np.sin(z*16+x*9+y*5)+grain*9)*3+.5)
   color=cap*head+patches*(1-head)
   base=ink+(amber-ink)*color[:,None]
   saddle=smooth((.91-((z-.165)/.173)**2-((y-.426)/.184)**2+grain*9)*5)
   shoulder=smooth((.96-((z+.143)/.140)**2-((y-.414+.39*x)/.144)**2+grain*8)*5)
   islands=np.maximum.reduce([saddle,shoulder,head,tail])
   mask=smooth((.037-abs(x-.006)-.89*(y-.493)+grain*.33)*96)*smooth((-.414-z)*46)
   mask=np.maximum(mask,smooth((.256-y-.46*z+grain)*36)*(1-tail))
   mask=np.maximum(mask,smooth((.1-y+grain+.049*(x<0))*35))
   mask=np.maximum(mask,smooth((z-.915+grain)*41))
   if obj.name.startswith('LowerFold'):
    # Feather the bib under the lower eyelids.
    mask=np.maximum(mask,.94*smooth((.490-y+.18*grain)*71))
   mask=np.maximum(mask,1-islands)
  else:
   # Hachi: ivory guard hairs, cooler undercoat and dark eyelid rims.
   shade=.68+.092*smooth((y-.16)*3)+.055*light+grain*1.2
   base=shade[:,None]*[.99,.986,.957]
   socket=np.exp(-((abs(x)-.044)/.035)**2-((y-.502)/.024)**2)*smooth((-.436-z)/.042)
   base*=1-.24*socket[:,None]
   mask=np.zeros_like(x)
  original=c[:,:3].copy()
  c[:,:3]=base*(1-mask[:,None])+mask[:,None]*(.54+.37*light[:,None])*[1,.961,.891]
  if kind and obj.name.startswith(('LowerFold','UpperFold')):
   # Retain the pigmented lid margin under both new coats.
   rim=smooth((.20-light)*8)[:,None]
   c[:,:3]+=rim*(original-c[:,:3])
 attr.data.foreach_set('color',c.ravel())
rigs=[]
for i,name in enumerate(['Sumi','Mugi','Hachi']):
 col=bpy.data.collections.new(name);scene.collection.children.link(col)
 rig=original.copy();rig.data=original.data.copy();col.objects.link(rig)
 rig.animation_data_clear()
 # Move facial pivots with the same mapping as the eyelids and jaw.
 # Translate entire bones to preserve their roll and animation axes.
 bpy.ops.object.select_all(action='DESELECT')
 bpy.context.view_layer.objects.active=rig
 rig.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT')
 for bone in rig.data.edit_bones:
  if bone.name.startswith(('Mandible','UpperLid','LowerLid','Ear')):
   pivot=np.array([tuple(bone.head)],dtype='f')
   fit(pivot,i)
   bone.translate(Vector(pivot[0])-bone.head)
  elif i==1 and bone.name.startswith(('Scapula','Humerus','Radius','Carpus','Forepaw','Femur','Tibia','Hock','Hindpaw')):
   bone.translate(Vector((.019 if bone.name.endswith('R') else -.019,0,0)))
 bpy.ops.object.mode_set(mode='OBJECT')
 copy=[]
 for old in source:
  o=old.copy();o.data=old.data.copy();col.objects.link(o);o.parent=rig
  for m in o.modifiers:
   if m.type=='ARMATURE':m.object=rig
  if o.name.startswith('Nasal') and i==0:
   mat=o.data.materials[0].copy();o.data.materials[0]=mat
   mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.046,.031,.039,1)
  reshape(o,i)
  copy.append(o)
 bpy.ops.object.select_all(action='DESELECT')
 for o in [rig]+copy:
  if not o.name.startswith('Groom'):o.select_set(True)
 bpy.context.view_layer.objects.active=rig
 bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),use_selection=True,export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',export_yup=True)
 rig.name=name
 rig.scale=([.99,1.023,1.044],[1.076,1.049,.987],[.663,.648,.619])[i]
 rig.location=((-1.04,.06,0),(.02,.05,0),(1.021,.376,0))[i]
 rig.rotation_euler.z=[-.45,.3,.52][i]
 rig.animation_data_create();action=original.animation_data.action.copy()
 action.name=name+' | gait study'
 rig.animation_data.action=action
 rig.animation_data.action_slot=action.slots[0]
 for layer in action.layers:
  for strip in layer.strips:
   for bag in strip.channelbags:
    for curve in bag.fcurves:
     for key in curve.keyframe_points:
      key.co.x=1+(key.co.x-1)*[.94,1.17,.81][i]
     curve.update()
 rigs.append(rig)
for o in source+[original]:bpy.data.objects.remove(o,do_unlink=True)
scene.camera.animation_data_clear()
def camera(name,p,q,lens):
 cam=bpy.data.objects.new(name,bpy.data.cameras.new(name));scene.collection.objects.link(cam)
 cam.location=p;cam.rotation_euler=(Vector(q)-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=lens;cam.data.clip_start=.01
 return cam
scene.camera=camera('AlleyCats',(.13,4.74,1.37),(.08,.05,.39),57)
for rig in rigs:
 camera(rig.name+'Face',rig.location+rig.rotation_euler.to_matrix()@Vector((-.18,1.67,.61))*rig.scale.z,rig.location+rig.rotation_euler.to_matrix()@Vector((0,.42,.47))*rig.scale.z,55)
scene.render.resolution_x=1600;scene.render.resolution_y=940
scene.frame_set(1)
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA'
bpy.ops.wm.save_as_mainfile(filepath=str(out/'AlleyCats.blend'),compress=True)
