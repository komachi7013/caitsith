"""Shared Blender builder. Run in the scene script namespace to resolve its map paths."""
import bpy,math,random,os
from collections import defaultdict
from pathlib import Path
from math import pi,sin,cos
from mathutils import Vector
from functools import lru_cache
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
here=Path(__file__).resolve().parent
random.seed(271)
def xyz(p):return p[0],-p[2],p[1]
def color(s):return tuple(((int(s[j:j+2],16)/255+.055)/1.055)**2.4 for j in [0,2,4])
@lru_cache(None)
def image(filename):
 im=bpy.data.images.load(str(here/'maps'/filename))
 if filename.endswith('_n.jpg') or filename in ['chips.jpg','basins.jpg']:im.colorspace_settings.name='Non-Color'
 im.pack()
 return im
def material(name,c='ffffff',metal=0,rough=.6,light=0,tex=None,bump=None,strength=.65):
 m=bpy.data.materials.new(name);m.use_nodes=True
 m.diffuse_color=(*color(c),1)
 nodes=m.node_tree.nodes;wire=m.node_tree.links.new
 bs=nodes.get('Principled BSDF')
 for key,val in [('Base Color',(*color(c),1)),('Metallic',metal),('Roughness',rough),('Emission Strength',light),('Emission Color',(*color(c),1))]:
  bs.inputs[key].default_value=val
 def texture(filename,y):
  t=nodes.new('ShaderNodeTexImage');t.image=image(filename);t.location=(-800,y);return t
 if tex:
  t=texture(tex,340)
  wire(t.outputs[0],bs.inputs['Base Color'])
  if light:wire(t.outputs[0],bs.inputs['Emission Color'])
 if bump:
  n=nodes.new('ShaderNodeNormalMap');n.location=(-380,-80);n.inputs['Strength'].default_value=strength
  wire(texture(bump,-80).outputs[0],n.inputs['Color']);wire(n.outputs[0],bs.inputs['Normal'])
 return m
parts={}
collection=None
def assembly(name):
 global collection
 collection=bpy.data.collections.new(name);scene.collection.children.link(collection)
def chunk(m,bevel):
 key=(collection,m,bevel)
 if key not in parts:parts[key]=([],[],[],[])
 return parts[key]
def geom(m,verts,faces,uvs=None,smooth=False,bevel=0):
 pts,polys,maps,flags=chunk(m,bevel);start=len(pts)
 pts.extend(xyz(p) for p in verts)
 for j,f in enumerate(faces):
  polys.append(tuple(start+i for i in f));flags.append(smooth)
  if uvs:maps.extend(uvs[j])
  else:
   n=(Vector(verts[f[1]])-Vector(verts[f[0]])).cross(Vector(verts[f[-1]])-Vector(verts[f[0]]))
   a,b=sorted(range(3),key=lambda q:abs(n[q]))[:2]
   if a==1 or b==0:a,b=b,a
   scale=2.05 if m==tiles else 2.8 if m==wall else 1.27
   maps.extend((verts[i][a]/scale,verts[i][b]/scale) for i in f)
def box(m,x,y,z,w,h,d,r=0):
 vs=[(x+a*w/2,y+b*h/2,z+c*d/2) for c in (-1,1) for b in (-1,1) for a in (-1,1)]
 geom(m,vs,[(0,2,3,1),(4,5,7,6),(0,4,6,2),(1,3,7,5),(2,6,7,3),(0,1,5,4)],bevel=r)
def uvrect(rect):
 x,y,w,h=rect
 return [(a/2048,1-b/2048) for a,b in [(x+2,y+h-2),(x+w-2,y+h-2),(x+w-2,y+2),(x+2,y+2)]]
def decal(m,x,y,z,w,h,rect,side=0):
 vs=[(x if not side else x,y+j*h/2,z-side*i*w/2) if side else (x+i*w/2,y+j*h/2,z) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 geom(m,vs,[(0,1,2,3)],[uvrect(rect)])
def pipe(m,points,r,n=9,loop=False):
 ps=[Vector(p) for p in points]
 pts=[];fs=[];side=None
 for i,p in enumerate(ps):
  axis=(ps[(i+1)%len(ps) if loop else min(i+1,len(ps)-1)]-ps[i-1 if i or loop else 0]).normalized()
  if side is None:side=axis.orthogonal().normalized()
  side=(side-axis*side.dot(axis)).normalized();up=axis.cross(side)
  for j in range(n):
   a=2*pi*j/n;pts.append(tuple(p+r*(cos(a)*side+sin(a)*up)))
   if i or loop:
    k=(i-1)%len(ps)*n;l=i*n
    fs.append((k+j,k+(j+1)%n,l+(j+1)%n,l+j))
 if not loop:fs.extend([tuple(range(n-1,-1,-1)),tuple(range(len(pts)-n,len(pts)))])
 geom(m,pts,fs,smooth=True)
def ring(m,x,y,z,r,t,res=64):
 pipe(m,[(x+r*cos(2*pi*i/res),y+r*sin(2*pi*i/res),z) for i in range(res)],t,6,True)
def emit():
 for (col,mat,r),(pts,polys,uvs,smooth) in parts.items():
  name=col.name+'_'+mat.name
  me=bpy.data.meshes.new(name);me.from_pydata(pts,[],polys);me.update()
  obj=bpy.data.objects.new(name,me);col.objects.link(obj);me.materials.append(mat)
  layer=me.uv_layers.new(name='UVMap')
  layer.data.foreach_set('uv',[f for uv in uvs for f in uv])
  if mat==tar:
   second=me.uv_layers.new(name='Basin');second.data.foreach_set('uv',[0,0,1,0,1,1,0,1])
   me.uv_layers.active_index=0
  me.polygons.foreach_set('use_smooth',smooth)
  if r:
   mod=obj.modifiers.new('Rolled edges','BEVEL');mod.segments=3;mod.width=r
   mod.harden_normals=True
 parts.clear()
