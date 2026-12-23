"""Rest-pose sculpt and expression-preserving refinement for the MPFB cast."""
import bmesh
import numpy as np

def sculpt_head(body, role):
    # Coordinates in millimetres relative to the eye line.
    x,y,z=(body*1000-[0,1625,-16]).T.copy()
    a=np.abs(x)
    def pad(u,v,w,h):
        return np.exp(-((a-u)/w)**2-((y-v)/h)**2)
    front=np.clip((z-20)/55,0,1)
    female=role=='Home'
    old=role=='Cook'
    # Separate zygomatic arch, buccal hollow, masseter and mental pad.
    arch=pad(44,-21,22,16)
    cheek=pad(43,-52,17,26)
    jaw=pad(52,-80,26,21)
    chin=pad(0,-106,24,14)
    dx=(1.7*arch+(.7 if female else -1.7)*cheek+(-3.7 if female else 1.3)*jaw)*np.tanh(x/9)
    dz=2.2*arch+(.9 if female else -2.4)*cheek+1.1*chin-1.25*pad(0,-94,18,5)
    # Nasal cartilage, alar creases, philtrum and the two peaks of Cupid's bow.
    dz+=1.7*pad(0,-24,6,17)+1.4*pad(0,-40,7,5)-1.7*pad(9,-47,3,2.5)
    dz+=.8*pad(4,-60,2,7)-.92*pad(0,-60,2.3,7)
    lip=pad(0,-76,25,13)
    dy=(4.6 if female else 2.1)*pad(0,-76,40,24)+.86*pad(6,-69,3,4)
    dy+=pad(22,-76,8,8)*(2.2 if female else -.42)
    dx+=np.tanh(x/12)*lip*(1.7 if female else 1.1)
    dz+=lip*(.2 if female else -1.45)
    if female:
        dy+=3.2*pad(0,-112,52,22)
    # Upper lid crease follows the orbit. Avoid the eyeball contact surface.
    dz-=.9*pad(31,8,15,1.9)+.7*pad(31,-10,13,3.5)
    dz+=.74*pad(34,-7,12,2.4)
    if old:
        dz-=1.4*pad(33,-15,16,3)
        dz-=np.exp(-((a-17+.32*(y+49))/3)**2)*pad(21,-64,18,20)
    body+=np.stack([dx,dy,dz],axis=1)*front[:,None]*.001

def refine(obj):
    # BMesh interpolates skin weights, UVs and all expression layers.
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    edges=[e for e in bm.edges if all(1.50<v.co.z<1.69 and v.co.y<-.035 for v in e.verts)]
    bmesh.ops.subdivide_edges(bm,edges=edges,cuts=1,use_grid_fill=True)
    # Relax only surface vertices. Apply the same displacement to every
    # expression layer so eyelids still meet at full closure.
    layers=list(bm.verts.layers.shape.values())
    shifts=[]
    for v in bm.verts:
        if v.co.y>-.039 or v.co.z<1.5 or v.is_boundary: continue
        near=[e.other_vert(v).co for e in v.link_edges]
        if not near: continue
        d=sum(near,v.co*0)/len(near)-v.co
        shifts.append((v,d*min(.39,.00064/max(.00001,d.length))))
    for v,d in shifts:
        v.co+=d
        for layer in layers:v[layer]+=d
    bm.normal_update()
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()

def drape(v,faces,material):
    """A constrained rest-pose cloth solve, baked before subdivision.
    Preserve openings and seams. Distance constraints connect structural and
    diagonal neighbours; the fitted surface limits inward displacement.
    """
    if material in ('Clogs','Runners'):return
    edges={}
    for face in faces:
        for j,a in enumerate(face):
            key=tuple(sorted((a,face[j-1])))
            edges[key]=edges.get(key,0)+1
            if len(face)==4:edges.setdefault(tuple(sorted((a,face[j-2]))),0)
    i,j=np.array(list(edges)).T
    x,y,z=v.T
    arm=np.clip((abs(x)-.14)/.075,0,1)
    def band(center,scale):return np.exp(-((y-center)/scale)**2)
    loose=band(.48,.15)+band(.24,.1)+band(1.045,.13)+arm*band(1.17,.15)
    free=np.clip(loose,0,1)
    for edge,count in edges.items():
        if count==1:free[list(edge)]=0
    rest=np.linalg.norm(v[i]-v[j],axis=1)
    weights=np.maximum(1,np.bincount(np.r_[i,j],minlength=len(v)))[:,None]
    # Gravity and local cloth ease give compression folds room to buckle.
    n=np.column_stack([x-np.sign(x)*np.where(y<.89,.092,.221*arm),0*y,z])
    n/=np.maximum(1.e-6,np.linalg.norm(n,axis=1)[:,None])
    p=v.copy()
    ease=.0045*(1+.7*np.cos(78*y-24*x+1.7*np.sin(z*35)))
    for k in range(30):
        p[:,1]-=.00068*free
        delta=p[i]-p[j]
        length=np.linalg.norm(delta,axis=1)
        force=delta*((rest-length)/np.maximum(1.e-8,length))[:,None]
        corr=np.zeros_like(p)
        np.add.at(corr,i,force)
        np.add.at(corr,j,-force)
        p+=.86*corr/weights
        gap=np.sum((p-v)*n,axis=1)
        p+=n*np.maximum(0,ease-gap)[:,None]
        p=v+(p-v)*(.97*free[:,None])
    v[:]=p
