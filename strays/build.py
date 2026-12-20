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
 face=[-.055,.105,.157][kind]
 p[:,0]*=1+head*face+body*[-.154,.229,-.086][kind]+tail*[-.115,.32,.16][kind]
 p[:,2]+=(y-.36)*body*[-.09,.163,-.07][kind]+(y-.495)*head*face
 p[:,1]-=(z+.377)*head*face*.41
 mesh.vertices.foreach_set('co',p.ravel());mesh.update()
 attr=mesh.color_attributes.get('Coat')
 if not attr:return
 c=np.empty(len(p)*4,'f');attr.data.foreach_get('color',c);c=c.reshape(-1,4)
 if obj.name.startswith('Eye'):
  c[:,:3]*=[[.34,1.19,1.52],[1.38,.74,.25],[.27,.89,2.86]][kind]
 else:
  light=c[:,:3]@np.array([.36,.51,.13])
  grain=.012*np.sin(140*x+72*y)+.007*np.sin(334*z-132*y)+.004*np.sin(541*y+352*x)
  if kind==0:
   base=(.016+.071*light[:,None])*[.73,.81,1.08]
   mask=smooth((.044-abs(x+.009)+grain*.4-abs(y-.333)*.45)*83)*smooth((-.239-z)*55)
  elif kind==1:
   base=c[:,:3]*[.92,.78,.66]
   mask=np.maximum(smooth((.114+grain-y+.052*(x>0))*38),smooth((.23-y-.34*z+grain)*31))
   mask=np.maximum(mask,smooth((z-.907+grain)*44))
  else:
   base=(.014+.073*light[:,None])*[.86,.9,1.07]
   mask=smooth((.037-abs(x-.006)-.89*(y-.493)+grain*.33)*96)*smooth((-.414-z)*46)
   mask=np.maximum(mask,smooth((.256-y-.46*z+grain)*36)*(1-tail))
   mask=np.maximum(mask,smooth((.1-y+grain+.049*(x<0))*35))
   mask=np.maximum(mask,smooth((z-.915+grain)*41))
   mask*=1-smooth((.021-np.hypot(x+.044,y-.45))*130)*smooth((-.483-z)*53)
  c[:,:3]=base*(1-mask[:,None])+mask[:,None]*(.54+.37*light[:,None])*[1,.961,.891]
 attr.data.foreach_set('color',c.ravel())
rigs=[]
for i,name in enumerate(['Sumi','Mugi','Hachi']):
 col=bpy.data.collections.new(name);scene.collection.children.link(col)
 rig=original.copy();rig.data=original.data.copy();col.objects.link(rig)
 rig.animation_data_clear()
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
