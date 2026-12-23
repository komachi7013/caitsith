from pathlib import Path
import numpy as np
source=Path(__file__).resolve().parent/'source'
def load():
 verts=[];uv=[];faces=[];groups={}
 for line in open(source/'base.obj'):
  row=line.split()
  if not row:continue
  if row[0]=='v':verts.append([float(q) for q in row[1:]])
  if row[0]=='vt':uv.append([float(q) for q in row[1:3]])
  if row[0]=='g':g=row[1];groups[g]=set()
  if row[0]=='f':
   f=[tuple(int(a)-1 for a in v.split('/')[:2]) for v in row[1:]]
   groups[g].update(i for i,j in f)
   if g=='body':faces.append(f)
 return np.array(verts),np.array(uv),faces,{k:list(v) for k,v in groups.items()}
mesh,uv,faces,groups=load()
def delta(name,folder=source):
 a=np.zeros_like(mesh)
 for line in open(folder/(name+'.target')):
  t=line.split()
  if len(t)==4 and t[0].isdigit():a[int(t[0])]=list(map(float,t[1:]))
 return a
def head(role):
 a=mesh+delta('asian-'+('female' if role=='Home' else 'male')+'-young')
 if role=='Cook':a+=.57*(delta('asian-male-old')-delta('asian-male-young'))
 eye=a[groups['joint-l-eye']].mean(0)
 scale=.031/eye[0]
 a=(a-eye*[0,1,1])*scale+[0,1.625,.066]
 return a,scale
