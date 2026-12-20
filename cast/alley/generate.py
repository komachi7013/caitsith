"""Generate the editable, dressed MPFB source for the shopkeeper and pedestrian."""
import sys,bpy, numpy as np
from pathlib import Path
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
here=Path(__file__).resolve().parent
bpy.context.preferences.filepaths.save_version=0
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete()
params=TargetService.get_default_macro_info_dict()
role=sys.argv[-1]
suit,shoe,age,muscle,weight={
 'Cook':('male_worksuit01','shoes03',.73,.62,.655),
 'Walk':('male_casualsuit05','shoes06',.49,.45,.405)
}[role]
params.update(gender=1.,age=age,muscle=muscle,weight=weight,race=dict(asian=1.,african=0.,caucasian=0.))
person=HumanService.create_human(macro_detail_dict=params)
rig=HumanService.add_builtin_rig(person,'game_engine')
outfit=HumanService.add_mhclo_asset(str(here/suit/(suit+'.mhclo')),person,subdiv_levels=0)
shoes=HumanService.add_mhclo_asset(str(here/shoe/(shoe+'.mhclo')),person,subdiv_levels=0)
bpy.context.view_layer.update()
bones=[b.name for b in rig.data.bones]
print('bones',len(bones))
for b in rig.data.bones:
 if b.name in ['upperarm_l','lowerarm_l','hand_l','thigh_l','foot_l','calf_l','head','neck_01','spine_03']:print(b.name,rig.matrix_world@b.head_local,rig.matrix_world@b.tail_local)
out={'bones':np.array(bones),'joints':np.array([rig.matrix_world@b.head_local for b in rig.data.bones])}
for obj,key in [(person,'body'),(outfit,'clothes'),(shoes,'shoes')]:
 print(obj.name,len(obj.data.vertices),obj.location,obj.dimensions,[(m.type,m.name) for m in obj.modifiers])
 pts=obj.shape_key_add(name='Evaluated',from_mix=True).data
 out[key]=np.array([obj.matrix_world@v.co for v in pts])
 obj.shape_key_remove(obj.data.shape_keys.key_blocks['Evaluated'])
 w=np.zeros((len(obj.data.vertices),len(bones)),dtype=np.float32)
 hide=np.zeros(len(obj.data.vertices),dtype=bool)
 for v in obj.data.vertices:
  for g in v.groups:
   name=obj.vertex_groups[g.group].name
   if name in bones:w[v.index,bones.index(name)]=g.weight
   if name.startswith('Delete.') and g.weight>.5:hide[v.index]=True
 out[key+'Weights']=w;out[key+'Hidden']=hide
 print('hidden',hide.sum(),'weighted',(w.sum(axis=1)>.5).sum())
np.savez_compressed(here/(role+'.npz'),**out)
rig.hide_set(True)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(here/(role+'.blend')))
