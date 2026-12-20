import bpy,os,sys
args=sys.argv[sys.argv.index('--')+1:]
s=bpy.context.scene
s.render.resolution_percentage=int(args[0])
s.cycles.samples=int(args[1])
for key in args[2:]:
 s.camera=bpy.data.objects[key]
 s.render.filepath=os.path.abspath('/tmp/street'+key+'.png')
 bpy.ops.render.render(write_still=True)
