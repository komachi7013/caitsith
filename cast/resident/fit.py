"""Bind the MPFB game_engine skeleton to the alley's smaller runtime rig."""
from base import *
folder=Path(__file__).resolve().parent
from types import SimpleNamespace
def character(role):
 alley=folder.parent/'alley'
 home=role=='Home'
 data=np.load(folder/'fit.npz' if home else alley/(role+'.npz'))
 names=list(data['bones'])
 scale=1.625/data['body'][groups['joint-l-eye'],2].mean()
 def coords(key):
  v=data[key][:,[0,2,1]]*[scale,scale,-scale]
  v[:,2]-=.026
  if not home:v[:,1]+=rise*np.clip((1.45-v[:,1])/.55,0,1)
  return v
 rise=0 if home else -data['shoes'][:,2].min()*scale+.005
 j=dict(zip(names,coords('joints')))
 pivots={}
 transforms={}
 def align(start,end,target,base):
  u=j[end]-j[start];v=np.array(target)
  u/=np.linalg.norm(u);v/=np.linalg.norm(v)
  k=np.outer(v,u)-np.outer(u,v)
  r=np.eye(3)+k+k@k/(1+u@v)
  transforms[start]=(r,base-r@j[start])
  return base+r@(j[end]-j[start])
 for side,s in [('l',1),('r',-1)]:
  arm,elbow,hand,mid,hip,knee,foot=[x+'_'+side for x in ('upperarm','lowerarm','hand','middle_03','thigh','calf','foot')]
  shoulder=j[arm]
  e=align(arm,elbow,[s*(.054 if home else .077),-.27,-.032],shoulder)
  h=align(elbow,hand,[s*.012,-.25,.048],e)
  align(hand,mid,[-s*.016,-.17,.013],h)
  k=align(hip,knee,[-s*.008,-.4,.021],j[hip])
  f=align(knee,foot,[s*.013,-.41,-.021],k)
  transforms[foot]=(np.eye(3),f-j[foot])
  for key,pos in zip(('Arm','Elbow','Leg','Knee','Foot'),(shoulder,e,j[hip],k,f)):
   pivots[key+str(s)]=pos
 def retarget(key):
  v=coords(key)
  result=np.zeros_like(v)
  weights={}
  w=data[key+'Weights'].astype(float)
  w/=w.sum(1,keepdims=True)
  for name,t in zip(names,w.T):
   side=name[-1]
   bone=name.rsplit('_',1)[0]
   if name in ('Root','pelvis','spine_01'):dest='Hips'
   elif name in ('neck_01','head'):dest='Head'
   elif name.startswith(('spine','clavicle')):dest='Spine'
   else:
    dest={'upperarm':'Arm','lowerarm':'Elbow','thigh':'Leg','calf':'Knee','foot':'Foot','ball':'Foot'}.get(bone,'Elbow')+('1' if side=='l' else '-1')
    if bone=='ball':name='foot_'+side
    if name not in transforms:name='hand_'+side
   weights[dest]=weights.get(dest,0)+t
   r,d=transforms.get(name,(np.eye(3),0))
   result+=t[:,None]*(v@r.T+d)
  # Spread pronation over the forearm, keeping the hand and fingers together.
  for s in (-1,1):
   e=pivots['Elbow'+str(s)]
   f=weights['Elbow'+str(s)]
   axis=e+np.clip((e[1]-result[:,1])/.23,0,1)[:,None]*[s*.011,-.23,.044]
   x,y,z=(result-axis).T.copy()
   y=result[:,1]-e[1]
   angle=s*.94*np.clip(-y/.22,0,1)*f
   result[:,0]=axis[:,0]+np.cos(angle)*x+np.sin(angle)*z
   result[:,2]=axis[:,2]+np.cos(angle)*z-np.sin(angle)*x
   curl=np.clip((.805-result[:,1])/.08,0,1)*f
   result[:,0]-=s*.022*curl**2
   result[:,1]+=.009*curl**2
  return result,weights
 def fit(original):
  v,w=retarget('body')
  t=np.clip((v[:,1]-1.439)/.075,0,1)[:,None]
  t=t*t*(3-2*t)
  return v*(1-t)+original*t,w
 def outfit():
  if not home:
   for key,asset,mat in [('clothes','male_worksuit01','Workwear'),('shoes','shoes03','Clogs')] if role=='Cook' else [('clothes','male_casualsuit05','Parka'),('shoes','shoes06','Runners')]:
    v,w=retarget(key)
    tc=[];fs=[]
    for line in (alley/asset/(asset+'.obj')).read_text().splitlines():
     row=line.split()
     if not row:continue
     if row[0]=='vt':tc.append(tuple(map(float,row[1:3])))
     if row[0]=='f':fs.append([tuple(int(x)-1 for x in p.split('/')[:2]) for p in row[1:]])
    yield mat,v,[[i for i,j in f] for f in fs],[[tc[j] for i,j in f] for f in fs],w
   return
  v,w=retarget('clothes')
  # Gentle creases from the side seams and fabric gathered at the knee.
  x,y,z=v.T
  cuff=np.clip((.28-y)/.115,0,1)
  x+=cuff*(.44*(x-np.sign(x)*.113)-.005*np.sign(x))
  z+=cuff*(.41*(z+.012)+.006)
  band=np.exp(-((y-1.043)/.089)**2)
  z[:1311]+=(band*np.sin(87*y+21*x+1.4*np.sin(16*x))*np.sign(z)*.005)[:1311]
  z[1311:]+=(np.sign(z)*(.006*np.exp(-((y-.48)/.082)**2)+.005*np.exp(-((y-.18)/.074)**2))*np.sin(112*y+27*x))[1311:]
  tc=[];fs=[]
  for l in next(folder.glob('*/*.obj')).read_text().splitlines():
   row=l.split()
   if not row:continue
   if row[0]=='vt':tc.append(tuple(map(float,row[1:3])))
   if row[0]=='f':fs.append([tuple(int(x)-1 for x in p.split('/')[:2]) for p in row[1:]])
  for start,end,mat in [(0,1311,'Ochre'),(1311,len(v),'Selvage')]:
   part=[f for f in fs if start<=f[0][0]<end]
   yield mat,v[start:end],[[i-start for i,j in f] for f in part],[[tc[j] for i,j in f] for f in part],{b:x[start:end] for b,x in w.items()}

 return SimpleNamespace(data=data,pivots=pivots,fit=fit,outfit=outfit)
