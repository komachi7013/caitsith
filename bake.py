"""Apply game-space performance capture to the Blender master rig (not the GLB)."""
import bpy,json,os
from mathutils import Matrix,Vector
from math import pi
bpy.context.preferences.filepaths.save_version=0
rig=bpy.data.objects['Rig']
scene=bpy.context.scene
sample=json.load(open('poses.json'))
convert=Matrix.Rotation(pi/2,4,'X')
scene.frame_start=1
scene.frame_end=len(sample['clips'])
last={}
for frame,row in enumerate(sample['clips'],1):
 poses={}
 for name,values in row.get('lids',{}).items():
  keys=bpy.data.objects[name].data.shape_keys.key_blocks
  for key,weight in values.items():
   keys[key].value=weight
   keys[key].keyframe_insert(data_path='value',frame=frame)
 for name,values in zip(sample['names'],row['matrices']):
  g=Matrix([values[k:k+4] for k in range(0,16,4)]).transposed()
  g[1][3]+=row['height']
  poses[name]=convert@g
 for bone in rig.pose.bones:
  rest=bone.bone.matrix_local
  basis=rest.inverted()@poses[bone.name]
  if bone.parent:
   basis=rest.inverted()@bone.parent.bone.matrix_local@poses[bone.parent.name].inverted()@poses[bone.name]
  bone.rotation_mode='QUATERNION'
  q=basis.to_quaternion()
  if bone.name in last:q.make_compatible(last[bone.name])
  last[bone.name]=q
  bone.rotation_quaternion=q;bone.location=basis.translation
  bone.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=bone.name)
  bone.keyframe_insert(data_path='location',frame=frame,group=bone.name)
rig.animation_data.action.name='Caitsith | Walk - Trot - Run - Jump'
for name,i in [('Breathe',1),('Stalk',22),('Trot',62),('Run',88),('Approach',116),('Load',127),('Take off',130),('Flight',142),('Land',155),('Rest',166)]:
 scene.timeline_markers.new(name,frame=i)
scene.frame_set(1)
# Identical skinned fibres in the Blender master and the game.
import numpy as np
with open('.groom.bin','rb') as stream:
 header=json.loads(stream.readline());n=header['count']
 def array(dt,w):return np.frombuffer(stream.read(n*w*np.dtype(dt).itemsize),dtype=dt).reshape(n,w)
 coords=array('<f4',3)[:,[0,2,1]].copy();coords[:,1]*=-1
 colors=array('<f4',3);idx=array('<u2',4);weights=array('<f4',4)
geo=bpy.data.meshes.new('Groom')
geo.from_pydata(coords.tolist(),[],np.arange(n).reshape(-1,3).tolist())
geo.update()
groom=bpy.data.objects.new('Groom',geo)
scene.collection.objects.link(groom);groom.parent=rig
geo.materials.append(bpy.data.materials['Agouti'])
attr=geo.color_attributes.new(name='Coat',type='FLOAT_COLOR',domain='POINT')
attr.data.foreach_set('color',np.column_stack((colors,np.ones(n,dtype='f'))).ravel())
groups=[groom.vertex_groups.new(name=key) for key in header['bones']]
for i in range(0,n,3):
 for j in range(4):
  if weights[i,j]>.00001:groups[idx[i,j]].add([i,i+1,i+2],float(weights[i,j]),'REPLACE')
groom.modifiers.new('Follow coat','ARMATURE').object=rig
# Floor and lights are only in the .blend study.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.005))
ground=bpy.context.object;ground.name='Studio floor'
m=bpy.data.materials.new('Midnight');m.use_nodes=True;m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(.026,.036,.065,1);ground.data.materials.append(m)
ground.hide_set(True)
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.render.image_settings.file_format='PNG'

scene.world=bpy.data.worlds.new('Dusk')
scene.world.color=(.087,.092,.148)
def point(o,at):
 o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,c,power in [((2,1,2.6),(1,.77,.6),94),((-1,-1.5,1.7),(.44,.66,1),126),((-1,2,1),(.9,.72,.79),34)]:
 l=bpy.data.lights.new('Softbox','AREA');l.energy=power;l.color=c;l.shape='DISK';l.size=1.65
 o=bpy.data.objects.new('Softbox',l);scene.collection.objects.link(o);o.location=pos;point(o,(0,0,.4));o.hide_set(True)
cam=bpy.data.objects.new('Portrait',bpy.data.cameras.new('Portrait'));scene.collection.objects.link(cam)
cam.location=(2.16,1.91,1.51);point(cam,(0,-.06,.56));cam.data.lens=48;cam.hide_set(True);scene.camera=cam
for frame,row in enumerate(sample['clips'],1):
 cam.location.z=1.51+max(row['height'],0)*.82
 cam.keyframe_insert(data_path='location',frame=frame)
scene.frame_set(1)
scene.render.resolution_x=1280;scene.render.resolution_y=960
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  space=area.spaces.active
  space.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
  space.region_3d.view_distance=2.52
  space.region_3d.view_location=(0,0,.81)
  space.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('Caitsith.blend'))
