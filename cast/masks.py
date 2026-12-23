"""Festival masks. Millimetres in the same eye-line frame as hair.py."""
from pathlib import Path
exec((Path(__file__).resolve().parents[1]/'primitives.py').read_text())
from math import exp, sqrt
tiles=tar=wall=None
framesMat=material("Spectacles","95522c",.42,.26)
gold=material('Gilt','edb254',.63,.28)
brass=material('Mount','996139',.55,.32)
silk=material('Braid','98132a',rough=.49)
thread=material('Filament','d94431',rough=.41)
ink=material('Sumi','24131a',rough=.38)
ivory=material('Shell','ffe2b6',rough=.27)
rose=material('Petal','c06a62',rough=.29)
red=material('Plum','aa1c29',rough=.3)
led=material('Signal','49fffd',light=2.3)
def pt(v):
    return (v[0]/1000,(105+v[1])/1000,v[2]/1000)
def cord(m,vs,r,n=6,loop=False):
    pipe(m,list(map(pt,vs)),r/1000,n,loop)
def oval(m,p,w,h,d,n=16):
    vs=[];fs=[]
    for i in range(1,n//2):
        t=pi*i/(n//2)
        for j in range(n):
            a=j*2*pi/n
            vs.append(pt((p[0]+w*cos(a)*sin(t),p[1]+h*sin(a)*sin(t),p[2]+d*cos(t))))
            k=len(vs)-1;l=k-j+(j+1)%n
            if i>1:fs.append((k-n,k,l,l-n))
    for s in [1,-1]:
        start=0 if s==1 else len(vs)-n-1
        vs.append(pt((p[0],p[1],p[2]+s*d)))
        for j in range(n):fs.append((len(vs)-1,start+j,start+(j+s)%n))
    geom(m,vs,fs,smooth=True)
def depth(x,y):
    a=abs(x)
    def bump(u,v,w,h):
        # Mirror off-centre reliefs analytically so slopes agree at the nose.
        return exp(-((y-v)/h)**2)*(exp(-((x-u)/w)**2)+(exp(-((x+u)/w)**2) if u else 0))
    z=116-42*(a/84)**2.6-.0015*y*y+9*bump(0,-28,15,31)-5*bump(32,0,23,14)
    if animal:
        z+=13*bump(0,42,78,26)+14*bump(0,-102,54,22)
        if animal in ('Crow','Crane','Owl'):
            return z+(58 if animal=='Crow' else 42 if animal=='Crane' else 32)*bump(0,-55,17,36)+7*bump(32,21,26,12)
        return z+(29 if animal=='Stag' else 21)*bump(0,-49,26,23)+7*bump(38,-28,23,24)
    if cook:
        return z+11*bump(0,45,90,22)+16*bump(44,-36,24,21)+13*bump(32,19,23,11)+16*bump(0,-36,20,17)+5*bump(10,-35,9,6)+11*bump(0,-99,36,16)-5*bump(26,-54,6,12)
    if fox:return z+13*bump(0,58,86,30)+48*bump(0,-67,29,42)+9*bump(33,18,32,14)
    return z+9*bump(17,-54,21,19)+7*bump(0,-47,14,19)+4*bump(46,-21,20,22)
def at(x,y,d=0):return (x,y,depth(x,y)+d)
def stroke(m,path,r,lift=0):
    vs=[]
    for (x,y),(u,v) in zip(path,path[1:]):
        n=1+int(math.hypot(u-x,v-y)/2)
        vs.extend(at(x+(u-x)*i/n,y+(v-y)*i/n,lift) for i in range(n))
    cord(m,vs+[at(*path[-1],lift)],r)
def brush(m,controls,width,lift=.6):
    # Cubic, tapered maki-e brushwork conforming to the carved surface.
    vs=[];fs=[]
    a,b,c,d=map(Vector,controls)
    for i in range(33):
        t=i/32;u=1-t
        p=a*u**3+3*b*u*u*t+3*c*u*t*t+d*t**3
        v=((b-a)*u*u+2*(c-b)*u*t+(d-c)*t*t).normalized()
        q=Vector((-v.y,v.x))*(.08+width*sin(pi*t)**.78)
        for j in range(3):
            x,y=p+(j-1)*q
            vs.append(pt(at(x,y,lift+(.42 if j==1 else 0))))
            k=len(vs)-1
            if i and j:fs.append((k-4,k-1,k,k-3))
    geom(m,vs,fs,smooth=True)
def face(s):
    # Each half is a continuous annulus from the almond aperture to the shell.
    vs=[];fs=[];eye=[];border=[]
    N,R=(80,20) if animal else (128,32)
    for i in range(N):
        a=2*pi*i/N;u=cos(a);v=sin(a)
        x=32+20*u;y=(9.8 if v>0 else 10.6)*v*(1-.31*u*u)
        y+= (3.8*(1-u*u) if cook else (6 if fox else 2)*u)-1.6
        eye.append(at(s*x,y))
        lo,hi=0,190
        for _ in range(16):
            r=(lo+hi)/2;X=32+r*u;Y=r*v
            f=(X/(91 if cook else 85))**2+abs((Y+30)/(84 if cook else 89))**2.45
            if fox:f=(X/(86-18*max(0,-Y/80)**2))**2+abs((Y+10)/81)**2.1+max(0,-Y/82)**1.6*.38
            if animal:
                taper={'Crow':32,'Hare':14,'Stag':27,'Crane':38,'Owl':10,'Tanuki':0}[animal]
                f=(X/(85-taper*min(1,max(0,-Y/99))**2))**2+abs((Y+24)/83)**2.35
            if X<0 or f>1:hi=r
            else:lo=r
        X=max(0,32+lo*u);Y=lo*v
        if X<.01:X=0
        if u<0 and X==0:
            # Extend the first and last edge to meet the mirrored rim.
            b=a+(-1 if v>0 else 1)*2*pi/N
            if cos(b)<0:
                end=-32*math.tan(b)
                bound=(71 if fox else 54 if cook else 59) if v>0 else (-76 if fox else -114 if cook else -119)
                if animal:bound=59 if v>0 else -107
                if abs(end)>abs(bound):Y=bound
        border.append(at(s*X,Y))
        for j in range(R+1):
            t=j/R
            vs.append(pt(at(s*(x+(X-x)*t),y+(Y-y)*t)))
            k=i*(R+1)+j;l=((i+1)%N)*(R+1)+j
            if j:
                f=(k-1,k,l,l-1)
                fs.append(f if s==1 else f[::-1])
    geom(body,vs,fs,smooth=True)
    cord(brass if cook or animal else red if not fox else ink,eye,1.6,8,True)
    # The outside starts below the chin and ends at the forehead.
    first=next(i for i in range(N) if border[i][0] and not border[i-1][0])
    outside=[border[first-1]]
    for i in range(first,first+N):
        outside.append(border[i%N])
        if not border[i%N][0]:break
    cord(body,outside,1.9)
    # Inset dark eye bevel and rolled outside edge.
    for path,closed,m in [(eye,True,ink),(outside,False,body)]:
        edge=[pt((x,y,z-d)) for x,y,z in path for d in (0,4)]
        geom(m,edge,[(i,i+1,(i+3)%len(edge),(i+2)%len(edge)) for i in range(0,len(edge)-(0 if closed else 2),2)],smooth=True)
def ear(s):
    # Raised lip, recessed concha and curved back.
    layers=22;N=32
    for region in range(3):
        vs=[];fs=[]
        for i in range(layers+1):
            t=i/layers
            w=1+(30 if fox else 31)*(1-t**1.55)
            x=49+(23 if fox else 27)*t
            y=24+(93 if fox else 76)*t
            for j in range(N+1):
                a=2*pi*j/N
                h=sin(a)
                z=(87 if fox else 100)-14*t-40*max(0,1-t/.44)**2+(.5-t)*5+(.4+1-t)*13*h
                if h>0:z-=11*h**5*(1-t)
                vs.append(pt((s*(x+w*cos(a)),y,z)))
                k=len(vs)-1
                if i*j and region==(1 if 5<=j<=12 and 4+abs(j-8)*.87<i<20 else 2 if j in (5,13) and 7<i<20 else 0):
                    f=(k-N-2,k-N-1,k,k-1)
                    fs.append(f if s<0 else f[::-1])
        geom([body,ink if fox else rose,gold][region],vs,fs,smooth=True)
    oval(body,(s*x,y,z),1.2,1.3,1.2,8)
def trim(s):
    def mirrored(path):return [(x*s,y) for x,y in path]
    def motif(m,path,w):brush(m,mirrored(path),w)
    if cook:
        motif(ink,[(9,17),(24,36),(51,29),(64,10)],5)
        motif(brass,[(10,23),(30,40),(51,31),(65,16)],1)
        for i in range(3):
            motif(brass,[(51,-4-i*3),(60,-4-i*3),(64,1-i*4),(70,3-i*5)],.56)
        motif(ink,[(0,-51),(17,-38),(35,-69),(49,-42)],5)
        motif(ink,[(0,-52),(15,-43),(33,-66),(43,-53)],3)
        motif(brass,[(18,-38),(33,-41),(29,-63),(45,-65)],1.1)
        for i in range(5):motif(ink,[(i*3,-93),(i*4,-99),(i*3,-102),(i+1,-107)],1.6)
        oval(ink,at(s*10,-40,2),4,1.7,1.1)
    elif fox:
        ear(s)
        motif(gold,[(11,16),(26,37),(45,20),(65,49)],3)
        motif(gold,[(23,19),(39,25),(56,15),(67,35)],1.7)
        motif(gold,[(25,55),(27,40),(47,41),(46,26)],2.6)
        motif(ink,[(12,-10),(27,5),(46,8),(66,18)],2.7)
        motif(ivory,[(16,-17),(42,-6),(57,-33),(74,-8)],4)
        motif(ivory,[(12,-25),(40,-14),(52,-40),(67,-24)],2)
        motif(gold,[(7,-58),(25,-24),(45,-46),(61,-34)],2)
        motif(ink,[(6,-62),(22,-42),(42,-62),(52,-48)],1.8)
    else:
        ear(s)
        for i in range(3):
            motif(red,[(25,-35-6*i),(46,-30-5*i),(61,-24-8*i),(72,-20-10*i)],1.1)
        motif(red,[(0,-60),(9,-73),(23,-73),(32,-60)],1.5)
        oval(red,at(s*31,-61,1),1.7,2,1.2)
        frames=[(s*(32+24*cos(a)),21*sin(a)-1,128-8*cos(a)) for a in (j*pi/36 for j in range(72))]
        cord(framesMat,frames,1.45,8,True)
        cord(brass,[(s*56,0,120),(s*69,1,108),(s*81,2,64),(s*83,1,4)],1.35)
def emblem():
    if cook:
        # Recessed grin and lower lip.
        brush(ink,[(-34,-58),(-18,-80),(18,-80),(34,-58)],9)
        brush(brass,[(-35,-58),(-16,-91),(17,-91),(35,-58)],2.3)
        brush(ivory,[(-24,-65),(-15,-72),(16,-72),(24,-65)],1.9,1.5)
        # Sea bream relief with fan tail, gill and scalloped scales.
        oval(brass,at(54,-34,2),12,18,6)
        for i in range(5):
            stroke(gold,[(55,-46),(47+i*4,-61+abs(2-i)*2)],1.35,2)
        for y in [-34,-39,-44]:
            for x in [48,54,60]:
                cord(gold,[(x+3*cos(t*pi/8),y-3*sin(t*pi/8),depth(54,-34)+2+6*sqrt(max(0,1-((x+3*cos(t*pi/8)-54)/12)**2-((y-3*sin(t*pi/8)+34)/18)**2))) for t in range(9)],.62)
        oval(gold,at(50,-25,5),3,3,2)
        oval(ink,at(50,-25,7),1.65,1.65,1)
    else:
        y=-61 if fox else -48
        m=ink if fox else rose
        for s in [-1,1]:
            oval(m,at(s*3,y,2),7,5,4)
            oval(ink,at(s*5,y-1,5),1.7,1,.75)
        oval(m,at(0,y-3,2),5,4,3)
        if not fox:
            cord(brass,[(-8,0,136),(-5,4,136),(0,5,136),(5,4,136),(8,0,136)],1.45)
            stroke(red,[(0,-52),(0,-61)],1.1)
            for path in [[(-23,56),(-25,44),(-17,39),(-13,27),(-5,23),(-8,17),(-3,8)], [(-17,39),(-39,28),(-48,29),(-62,20)], [(-48,-97),(-43,-81),(-47,-73),(-41,-61),(-45,-52)],[(-43,-81),(-21,-85),(-15,-93),(-5,-97),(-3,-116)]]:
                stroke(gold,path,1.05,.3)
            stroke(brass,[(-73,-46),(-56,-48),(-46,-41),(-43,-30)],.8,1)
            for x,y,r in [(-61,-47,8),(-48,-39,6),(-68,-32,4),(-47,-56,4)]:
                for j in range(5):
                    a=j*2*pi/5
                    oval(red,at(x+.65*r*cos(a),y+.65*r*sin(a),2),.44*r,.44*r,1.25,10)
                oval(gold,at(x,y,3),r*.23,r*.23,1.3,10)
    path=[(-64,13),(-60,18),(-55,22),(-49,25)]
    stroke(brass,path,2.9,1)
    stroke(led,path,1.65,3)
def braid(vs,r):
    cord(silk,vs,r,8)
    for j in range(2):
        cord(thread if j==0 else silk,[(x+r*.78*cos(i*.94+j*pi),y+r*.78*sin(i*.94+j*pi),z) for i,(x,y,z) in enumerate(vs)],r*.34,4)
# Sample the finished hair surface in head space. The tied ponytail
# passes over the band, so only fit that style to the underlying cap.
from mathutils.bvhtree import BVHTree
with bpy.data.libraries.load(str(here/'Hair.blend')) as (src,dst):
    dst.meshes=[n for n in src.meshes if '_Locks' in n]
caps={}
for mesh in dst.meshes:
    pts=[(v.co.x*1000,v.co.z*1000-105,-v.co.y*1000) for v in mesh.vertices]
    name=mesh.name.split('_')[0]
    faces=[p.vertices[:] for p in mesh.polygons if name!='Pony' or all(pts[k][2]>-112 for k in p.vertices)]
    caps[name]=BVHTree.FromPolygons(pts,faces)
    bpy.data.meshes.remove(mesh)

def tie(s):
    x=78*s;y=2;z=depth(x,y)
    # Fix the strap to a brass eyelet, passing above the ears.
    route=[]
    count=78 if animal else 152
    for i in range(count+1):
        t=i/count
        a=t*(pi/2+.549)-.549
        dx,dz=s*cos(a),-sin(a)
        h=y+(8 if cook else 16)*t
        rx,rz=(88,121) if cook else (84,102 if style in ('Lob','Bun','Pony','Resident') else 113)
        r=1/sqrt((dx/rx)**2+(dz/rz)**2)
        if not cook:
            hit=caps[style].ray_cast((180*dx,h,180*dz),(-dx,0,-dz),130)[0]
            if hit:r=max(r,min(140,math.hypot(hit.x,hit.z)+.9))
        route.append((dx*r,h,dz*r))
    # Smooth across flyaways, preserving the eyelet and centre joint.
    for step in range(6):
        route=[route[0]]+[tuple(.25*a+.5*b+.25*c for a,b,c in zip(route[i-1],route[i],route[i+1])) for i in range(1,count)]+[route[-1]]
    # Blend the front section into the brass mount along a tangent.
    for i in range(1,int(count*.24)+1):
        a,h,b=route[i]
        u=i/(count*.24)
        w=1-u*u*(3-2*u)
        route[i]=(a+(x-a)*w,h,b+(z-160*i/count-b)*w)
    route[0]=(x,y,z)
    rz=-route[-1][2]
    braid(route,3.1)
    if s==1:
        oval(brass,(0,route[-1][1],-rz),7,5,4)
        for dx in (-3,0,3):oval(silk,(dx,route[-1][1],-rz-1),1.8,6,4,10)
    oval(brass,(x,y,z+1),7,7,5)
    oval(gold,(x,y,z+6),4,4,2)
    for j in range(3):
        a=j*2*pi/3
        cord(silk,[(x+s*(6+7*cos(t)*cos(a)-3.9*sin(t)*sin(a)+6*cos(a)),y+7*cos(t)*sin(a)+3.9*sin(t)*cos(a)+6*sin(a),z+8+2*sin(2*t)) for t in [i*pi/16 for i in range(32)]],1.9,7,True)
    oval(gold,(s*84,2,z+10),3,3,2)
    if cook:return
    assembly(style+('Right' if s>0 else 'Left'))
    # Local zero is inside the knot. Rig code swings only this pendant.
    length=crowd[style][3] if animal else 90 if fox else 62
    cord(silk,[(0,-105,0),(0,-117,0)],2)
    oval(silk,(0,-120,0),5.3,6,5.3)
    for j in range(4):
        cord(gold,[(4*cos(i*pi/10),-125-j,4*sin(i*pi/10)) for i in range(20)],.84,5,True)
    fibres=15 if animal else 31
    for i in range(fibres):
        a=2.4*i;r=math.sqrt((i+.5)/fibres)
        h=length+random.uniform(-2,2)
        cord(thread if i%6==0 else silk,[(cos(a)*r*(3+4*t),-127-(h-22)*t,sin(a)*r*(3+4*t)+1.3*sin(t*pi)) for t in [0,.24,.67,1]],1.14,5)
    emit()
    for obj in collection.objects:
        obj.location=xyz(pt((s*84,2,z+8)))
    assembly(style+'Trim'+str(s))
# Market silhouettes. Each shell uses the wearer's actual eye line.
crowd={
 'Curtains':('Crow','222c42',.29,53),
 'Crop':('Tanuki','995025',.45,41),
 'Waves':('Stag','855038',.4,58),
 'Lob':('Hare','e8dccd',.26,76),
 'Silver':('Owl','4c665e',.39,39),
 'Bun':('Crane','d6d5c6',.28,71),
}
def pinna(s,long):
    # Concave inner enamel, a rolled outer edge and a convex reverse.
    for inner in [True,False]:
        n=24
        vs=[];fs=[]
        for i in range(17):
            t=i/16
            r=(1 if not inner else .75)*sqrt(max(.001,1-(2*t-1)**2))
            for j in range(n):
                a=j*2*pi/n
                x=54+(10 if long else 14)*t+(17 if long else 22)*r*cos(a)
                y=24+(115 if long else 52)*(.11+.78*t if inner else t)
                z=87-8*t+(8 if inner else 0)+(4 if inner else 9)*r*sin(a)
                vs.append(pt((s*x,y,z)))
                k=i*n+j;l=i*n+(j+1)%n
                if i:fs.append((k-n,k,l,l-n))
        geom((rose if long else ink) if inner else body,vs,fs,smooth=True)
def carving(s):
    def paint(m,w,*xy):
        brush(m,[(s*x,y) for x,y in xy],w,1.15)
    if animal in ('Crow','Crane','Owl'):
        plume=ivory if animal=='Crow' else ink if animal=='Crane' else gold
        for j in range(4):
            paint(plume,2.3,(10,-16-j*8),(28,-9-j*10),(57,-41-j*6),(76-j*4,-7-j*12))
        paint(gold,2,(9,9),(23,29),(48,4),(68,31))
        if animal=='Owl':
            stroke(ivory,[(s*(33+26*cos(a*pi/32)),22*sin(a*pi/32)) for a in range(65)],2,1)
            paint(ivory,4,(0,13),(15,55),(44,18),(70,28))
            for j in range(3):
                paint(ink,2,(0,-61-10*j),(12,-60-10*j),(28,-75-10*j),(41,-62-10*j))
        else:
            paint(ink,3,(9,4),(17,29),(41,0),(69,24))
            paint(gold,1,(0,-85),(6,-68),(9,-23),(16,-9))
            paint(red if animal=='Crane' else brass,5,(0,48),(9,35),(18,39),(33,22))
    elif animal=='Stag':
        # Branching, tapered antlers seated in a flared socket.
        root=(s*48,32,depth(48,32))
        oval(brass,root,12,10,10)
        for path in [[(48,32,root[2]),(62,62,96),(76,86,81),(71,121,72)],[(62,62,96),(45,78,98),(41,98,101)],[(76,86,81),(93,96,72),(98,109,70)]]:
            for i,(p,q) in enumerate(zip(path,path[1:])):
                r=6-2*i if path[0][1]==32 else 4-2*i
                cord(brass,[(s*x,y,z) for x,y,z in (p,q)],r,10)
                oval(gold,(s*q[0],*q[1:]),r,r,r,10)
        for j in range(4):oval(ivory,at(s*(32+10*j),-24-6*(j%2),1),3,3,1.5,10)
        paint(ivory,3,(12,2),(20,30),(41,8),(61,21))
        paint(ink,3,(4,-54),(12,-4),(29,-35),(68,-42))
    else:
        pinna(s,animal=='Hare')
        if animal=='Tanuki':
            paint(ink,7,(6,6),(18,30),(52,13),(70,0))
            paint(ink,8,(9,-9),(30,-30),(49,-11),(71,-3))
            paint(ivory,5,(8,-42),(23,-19),(49,-44),(68,-25))
            for j in range(3):oval(ink,at(s*(22+7*j),-46-5*(j%2),1),1.7,1.7,1.5,8)
        else:
            paint(red,2,(7,13),(19,28),(42,8),(65,22))
            for j in range(3):
                paint(rose,1.15,(22,-39-j*5),(31,-36-j*6),(55,-33-j*7),(69,-32-j*7))
            paint(gold,2,(0,22),(13,34),(12,44),(0,49))
    if animal in ('Tanuki','Hare','Stag'):
        if s>0:oval(rose if animal=='Hare' else ink,at(0,-50,1),9,6,4)
        paint(brass,1.15,(0,-62),(9,-69),(16,-66),(23,-60))
def crest():
    if animal=='Crane':oval(red,at(0,32),14,16,3)
    if animal=='Hare':oval(gold,at(0,35),5,5,2)
    if animal=='Owl':stroke(gold,[(0,-19),(0,-42),(0,-58)],2,1)
    stroke(led,[(-64,13),(-60,18),(-55,22),(-49,25)],1.8,1.5)

for style,col,rough in [('Resident','f6e5ce',.23),('Cook','ba6c32',.46),('Pony','b21711',.19)]+[(k,v[1],v[2]) for k,v in crowd.items()]:
    animal=crowd[style][0] if style in crowd else None
    cook=style=='Cook';fox=style=='Pony'
    body=material(style+'Finish',col,rough=rough)
    assembly(style)
    for s in (-1,1):
        face(s)
        if animal:carving(s)
        else:trim(s)
    if animal:crest()
    else:emblem()
    # Tie both sides before emitting the geometry for the next mask.
    for s in (-1,1):tie(s)
    emit()
# Weld the shared midsagittal edge for continuous specular highlights.
import bmesh
for obj in scene.objects:
    if obj.name.endswith("Finish"):
        bm=bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.remove_doubles(bm,verts=[v for v in bm.verts if abs(v.co.x)<1e-7],dist=.000002)
        bm.to_mesh(obj.data)
        bm.free()
        obj.data.update()
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Masks.blend'))
bpy.ops.export_scene.gltf(filepath=str(here/'Masks.glb'),export_format='GLB',export_texcoords=False)
