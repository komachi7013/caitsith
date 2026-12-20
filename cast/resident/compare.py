import bpy,sys
from mathutils import Vector
from pathlib import Path
here=Path(__file__).resolve().parent
for tag in sys.argv[sys.argv.index('--')+1:]:
 bpy.ops.wm.open_mainfile(filepath=str((here/'before' if tag=='before' else here.parent)/'Neighbors.blend'))
 scene=bpy.context.scene
 for name in ['Cook','Walk']:
  for o in bpy.data.objects[name].children:o.hide_render=True
 cam=scene.camera
 cam.location=(.93,-3.22,1.21)
 cam.rotation_euler=(Vector((0,0,.886))-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=60
 scene.render.resolution_x=640;scene.render.resolution_y=1152
 scene.cycles.samples=9
 if tag=='react':scene.frame_set(49)
 scene.render.filepath=str(here/(tag+'.png'))
 bpy.ops.render.render(write_still=True)
