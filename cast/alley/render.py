from pathlib import Path
import sys,bpy
from mathutils import Vector
here=Path(__file__).resolve().parent
for name in sys.argv[sys.argv.index('--')+1:]:
 s=bpy.context.scene
 cam=s.camera
 s.frame_set(48 if name=='Offer' else 16 if name=='Step' else 1)
 cam.location=(.72,-4.48,1.18)
 cam.rotation_euler=(Vector((0,0,.895))-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=56
 s.render.resolution_x=1500;s.render.resolution_y=1080
 s.cycles.samples=8
 s.render.filepath=str(here/(name+'.png'))
 bpy.ops.render.render(write_still=True)
