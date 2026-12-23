"""Build head-local locks and tapered cover cards. Millimetres about the eye line."""
from pathlib import Path
exec((Path(__file__).resolve().parents[1]/'primitives.py').read_text())
tiles=tar=wall=None
guides={}
def guide(points):
    name=collection.name
    if name not in guides:
        data=bpy.data.curves.new(name+' guides','CURVE')
        data.dimensions='3D'
        obj=bpy.data.objects.new(data.name,data)
        collection.objects.link(obj)
        obj.hide_render=True
        guides[name]=data
    curve=guides[name].splines.new('NURBS')
    curve.points.add(len(points)-1)
    for cp,p in zip(curve.points,points): cp.co=(*xyz(point(p)),1)
    curve.use_endpoint_u=True
def smooth(t):
    t=max(0,min(1,t))
    return t*t*(3-2*t)
def point(p):
    x,y,z=p
    return x*.001,(105+y)*.001,z*.001
def sheet(fn,cols,rows,u0=0,width=1):
    pts=[];fs=[];uvs=[]
    for j in range(rows+1):
        for i in range(cols+1):
            pts.append(point(fn(i/cols,j/rows)))
            if i*j:
                k=len(pts)-1
                fs.append((k-cols-2,k-cols-1,k,k-1))
                uvs.append([(u0+width*x/cols if width>10 else (-4 if width==0 else -2)-x/cols,1-y/rows) for x,y in ((i-1,j-1),(i,j-1),(i,j),(i-1,j))])
    geom(hair,pts,fs,uvs,smooth=True)
def spline(points,t):
    f=t*(len(points)-1)
    i=int(f);u=f-i
    a,b,c,d=[Vector(points[min(len(points)-1,max(i+j,0))]) for j in [-1,0,1,2]]
    return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
def lock(points,r,depth=.35,normal=(0,0,1),tip=1):
    guide(points)
    # A curved ribbon bulges in the middle and narrows to individual tips.
    def fn(u,t):
        p=spline(points,t)
        axis=(spline(points,min(1,t+.001))-spline(points,max(0,t-.001))).normalized()
        w=axis.cross(Vector(normal)).normalized()
        n=w.cross(axis)
        q=2*u-1
        twist=.18*sin(t*4+p.y*.013)
        tangent=w*cos(twist)+n*sin(twist)
        taper=1-.92*smooth((t-.58)/.42)**tip
        return p+(tangent*q+n*depth*(1-q*q))*r*(.62+.38*sin(t*pi))*taper
    sheet(fn,4 if r>4 else 2,16,random.random(),max(.12,r/13))
# Separate guide patterns for the resident, regular pedestrian and market crowd.
for style,tone,part,length,wave,volume in [
 ('Resident','422725',.18,166,4,9),('Curtains','261d20',-.09,0,3,12),
 ('Pony','322223',-.32,0,1,6),('Crop','493830',-.56,0,1,7),
 ('Waves','41271f',.43,0,6,15),('Lob','603831',-.44,188,8,11),
 ('Silver','605958',.56,0,1,7),('Bun','1e1b20',.22,0,1,6)]:
    assembly(style)
    hair=material('Locks'+style,tone,rough=.56)
    female=style in ['Resident','Lob','Bun','Pony']
    tied=style in ['Pony','Bun']
    def scalp(a,t,extra=0):
        front=cos(a)
        side=smooth((.81-front)/.56)
        back=smooth((.29-front)/1.04)
        fringe=75-8*abs(sin(a))-.5*volume+5*cos(3*a)
        if style=='Resident': fringe-=28+12*smooth((-sin(a)-.23)/.43)
        if style=='Curtains': fringe-=10+17*abs(sin(2*a))
        end=fringe*(1-side)+side*((-7 if length else 20)-back*(84 if female else 91))
        end-=21*math.exp(-((front-.5)/.112)**2)
        if length:end-=length*side*(1-.51*back)
        if not length:
            end+=back*(20 if tied else 8)
        end+=wave*sin(a*8)+3*cos(a*13)
        y=123+volume-(123+volume-end)*t**1.48
        p=smooth((y-56)/80)
        a+=part*.22*p+wave*.009*sin(y*.056+a*3)
        x0=part*28
        radius=math.sqrt(max(.0001,1-(max(0,y-23)/(100+volume))**2))
        r=volume+extra+2+.85*sin(9*a+.024*y)+wave*sin(6*a+y*.045)*smooth((91-y)/105)
        below=smooth((-y-36)/117)
        rx=79+r+(9 if length else -8)*below+(7 if length else 0)*smooth((48-y)/60)
        rz=(101 if female else 111)+r
        x=rx*sin(a)*radius+x0*(1-radius)
        z=(8 if female else 1)+rz*cos(a)*radius
        if not length:
            # Turn the cut under the skull instead of leaving a ledge behind the neck.
            tuck=smooth((3-y)/64)
            x*=1-(.19 if tied else .12)*tuck
            z+=(19 if tied else 16)*back*tuck
        if length:
            x*=1-.153*smooth((-y-99)/71)
            z+=25*below+wave*sin(y*.061+a*3)*below
        return x,y,z
    # Neighbouring locks share a cutting line. Keep individual variation
    # small enough that the ends read as layers instead of isolated spikes.
    def hem(a):
        return .015*sin(8*a+part*5)+.008*cos(17*a)+.004*sin(31*a)
    # Pull the solid front edge back behind the finer temple hairs.
    def hairline(a):
        return (.014+.007*sin(29*a+part)+.005*cos(15*a))*smooth((cos(a)-.12)/.55)
    # Tuck the cap inside the last layer. Vary the termination along
    # the nape so the silhouette belongs to individual tapered locks.
    def cap(u,t):
        a=u*2*pi
        if not length:
            edge=smooth((t-.76)/.24)
            return scalp(a,t-(.046-hem(a)+hairline(a)+.008*cos(31*a))*edge,-3.2*edge)
        fade=smooth((t-.74)/.26)
        tip=(.049-hem(a)+hairline(a)+.009*sin(37*a))*fade
        return scalp(a,t-tip,-2.1*fade)
    sheet(cap,128,28,0,40)
    for i in range(106):
        angle=(i+random.random()*.7)*2*pi/106
        start=random.uniform(.06,.42)
        end=1+hem(angle)+random.uniform(-.022,.009)
        width=random.uniform(.029,.096)
        offset=random.uniform(.6,3.1)
        def layer(u,t):
            a=angle+width*(2*u-1)*(1-.58*smooth((t-.6)/.4))
            return scalp(a,start+(end-start)*t,(offset+2*sin(u*pi))*smooth(t*5)-1.2*(1-smooth(t*5)))
        sheet(layer,2,14,random.random(),width*9)
    # Fine silhouette strands bend away from the surface, then taper back.
    detail=random.Random(style)
    for i in range(92):
        a=(i+detail.random())*2*pi/92
        curve=detail.uniform(-.12,.12)
        h=detail.uniform(.65,1.026)
        lift=detail.uniform(2,7)
        def wisp(u,t):
            return scalp(a+curve*t+.009*(u-.5)*(1-.94*t),.13+t*(h-.13),lift*sin(pi*t)-.7+t*1.7)
        sheet(wisp,1,12)
    # Shallow arcs grow from the crown and settle into the combed layer.
    # Lift in the surface normal direction, including vertically at the part.
    air=random.Random('air'+style)
    for i in range(112):
        angle=(i+air.random())*2*pi/112
        start=air.uniform(.012,.32)
        finish=start+air.uniform(.21,.46)
        sweep=air.uniform(-.31,.31)
        lift=air.uniform(3,8) * (.72 if tied else 1)
        radius=air.uniform(.26,.68)
        def flyaway(u,t):
            h=start+(finish-start)*t
            a=angle+sweep*t+radius*(2*u-1)*(.88-.66*t)/max(22,130*h)
            raised=lift*sin(pi*t)-1.6
            x,y,z=scalp(a,h,raised)
            return x,y+raised*smooth((y-69)/50),z
        sheet(flyaway,1,10,width=0)
    # Fine regrowth at the hairline. Width zero tags a translucent ribbon
    # in UV space. Use a separate random stream to preserve the haircut.
    fuzz=random.Random('hairline'+style)
    for i in range(68):
        a=(i+fuzz.random())*2.96/68-1.48
        root=.57+fuzz.random()*.19
        end=1+fuzz.uniform(-.008,.056)+hem(a)*.6
        twist=fuzz.uniform(-.035,.035)+.055*sin(4*a+part)
        span=fuzz.uniform(.004,.014)
        arch=fuzz.uniform(3.4,6.4)
        def baby(u,t):
            q=a+twist*t*t+span*(2*u-1)*(1-.79*t*t)
            return scalp(q,root+(end-root)*t,arch*sin(pi*t*.8)-1.5)
        sheet(baby,1,9,width=0)
    # Sweep from a seam along the crown. Anchor each guide to the scalp
    # rather than lifting the roots off the skull on a separate cap.
    if not tied:
        for s in (-1,1):
            for i in range(52):
                f=(i%32+random.random())/32
                w=random.uniform(5,12) if i<32 else random.uniform(.4,1.9)
                if style=='Resident':
                    angle=s*(.036+1.19*f)
                    end=24+9*sin(f*4+.7*s)-54*f**5+5*sin(14*f)
                elif style=='Crop':
                    angle=s*(.07+1.38*f)
                    end=58-29*f**2
                elif style=='Silver':
                    angle=s*(.13+1.29*f)
                    end=64-36*f**3
                else:
                    angle=s*(.163+1.15*f)
                    if style=='Waves':angle=s*(.025+1.31*f)-.24
                    if style=='Lob':angle=s*(.38+1.04*f)+.13
                    end=21+16*f-36*f**4+4*sin(10*f+s)
                end+=random.uniform(-10,8)
                root=part*.83+s*.05
                paths=[]
                for j in range(10):
                    t=j/9
                    y=(123+volume)-(123+volume-end)*(.185+.815*t)**1.7
                    a=root+(angle-root)*(.25+.75*t)+s*.083*sin(5*t+f)
                    if style=='Waves':a+=.17*sin(8*t+f*3)
                    if style=='Lob':a-=.19*sin(pi*t)
                    if style=='Resident':a+=.065+.087*sin(pi*t)-.066*sin(5*f)*t
                    if style=='Curtains':a+=.068*sin(pi*t)*s-.101*t+.039*sin(8*f)
                    lift=(7+random.uniform(-1,1))*sin(pi*t)-2+4*t
                    if style=='Silver' or style=='Crop':lift*=.65
                    radial=math.sqrt(max(.001,1-(max(0,y-23)/(100+volume))**2))
                    rx=79+volume+lift
                    rz=(101 if female else 111)+volume+lift
                    paths.append((rx*sin(a)*radial+part*28*(1-radial),y+lift*(1-t), (8 if female else 1)+rz*cos(a)*radial))
                lock(paths,w,.22,(sin(angle*.75),.2,cos(angle*.75)))
                if i<32:
                    # An irregular fine extension follows the sweep of each bang.
                    dx=fuzz.uniform(-7,7)
                    dy=fuzz.uniform(-10,2)
                    def feather(u,t):
                        p=spline(paths,.43+.57*t)
                        offset=dx*t*t+(u-.5)*4.1*(1-.79*t)
                        return p+Vector((offset*cos(angle),dy*t*t,1.9*sin(pi*t)-offset*sin(angle)))
                    sheet(feather,1,8,width=0)
    if not tied:
        # Wispy roots on the inside edge of each parting. End above the
        # mask openings, following each hairstyle's natural sweep.
        for s in (-1,1):
            for i in range(14):
                start=part*.65+s*fuzz.uniform(.015,.13)
                finish=s*fuzz.uniform(.02,.31)
                if style=='Lob':finish+=.13
                if style=='Curtains':finish-=.09
                if style=='Resident':finish+=.095
                fringeY={'Resident':21,'Lob':45,'Curtains':45,'Waves':38}.get(style,61)
                end=fringeY+fuzz.uniform(-8,8)
                bend=s*fuzz.uniform(.04,.15)
                def parting(u,t):
                    y=110+(end-110)*t
                    a=start+(finish-start)*t+bend*sin(pi*t)+.018*(u-.5)*(1-.71*t)
                    r=math.sqrt(1-((y-23)/(100+volume))**2)
                    stand=volume+7*sin(t*pi)+2*t
                    return ((79+stand)*r*sin(a)+part*28*(1-r),y,
                            (8 if female else 1)+(101+stand if female else 111+stand)*r*cos(a))
                sheet(parting,1,10,width=0)
    if length or tied:
        for s in (-1,1):
            for i in range(32 if length else 12):
                w=random.uniform(.45,6.8 if length else 1.65)
                k=random.uniform(-6,6)
                lock([(s*50,88,84),(s*69,54,77+k),(s*(76+k),7,60+k),
                      (s*(78+k),-36,53+k),(s*(61+k),random.uniform(-151,-97) if length else random.uniform(-82,-31),63+k)],w)
    if length:
        # Wisps curving in towards the jaw instead of the rigid outer silhouette.
        for s in [-1,1]:
            for i in range(14):
                k=random.uniform(-7,7)
                lock([(s*56,82,77),(s*(71+k),28,69),(s*(74+k),-39,66),
                      (s*(68+k),-89,67),(s*(51+k),-119+k,58)],random.uniform(.7,5.3))
    # Long locks overlap the blunt lower cap and curl back under the jaw.
    if length:
        for i in range(76):
            a=.94+(2*pi-1.88)*(i+detail.random())/76
            curl=detail.uniform(-.094,.094)
            end=1.002+hem(a)+detail.uniform(-.025,.018)
            def fall(u,t):
                x,y,z=scalp(a+curl*t+.104*(u-.5)*(1-.68*t**4),.66+(end-.66)*t,6*sin(pi*t)-1)
                return x*(1-.072*t**4),y,z+10*t**3
            sheet(fall,2,12)
    if length:
        # Secondary, swept layers. Each clump fans out from a common
        # root, with both curling-under and kicked-out ends.
        strands=random.Random('tips'+style)
        for i in range(88):
            az=.93+(2*pi-1.86)*(i+strands.random())/88
            start=strands.uniform(.32,.69)
            end=1.002+hem(az)+strands.uniform(-.021,.017)
            lean=strands.uniform(-.072,.072)
            fan=strands.uniform(.028,.066)
            bend=strands.uniform(-4,5)
            def ends(u,t):
                a=az+lean*t+.038*sin(5*t+az*3)*t+fan*(2*u-1)*(1-.90*t**2)
                return scalp(a,start+(end-start)*t, -1.6+6*sin(pi*t)+bend*t*t+1.4*sin(pi*u))
            sheet(ends,2,10)
    else:
        # Taper the temple and neckline undercut in small overlapping tufts.
        endsRng=random.Random('nape'+style)
        for i in range(98):
            az=.79+(2*pi-1.58)*(i+endsRng.random())/98
            sweep=endsRng.uniform(-.09,.09)
            fall=1+hem(az)+endsRng.uniform(-.017,.019)
            def crop(u,t):
                a=az+sweep*(1-t)+.087*(u-.5)*(1-.62*t**3)
                return scalp(a,.74+(fall-.74)*t,3.7*sin(pi*t)-1.6)
            sheet(crop,1,6)
    # Split ends follow the lower silhouette with a slight lateral flick.
    for i in range(104 if length else 62):
        a=air.uniform(1.12,2*pi-1.12)
        flick=air.uniform(-.153,.153)
        end=1+hem(a+flick)+air.uniform(-.002,.053 if length else .034)
        kick=air.uniform(-5,8)
        def split(u,t):
            q=a+flick*t*t+.011*(u-.5)*(1-.84*t*t)
            return scalp(q,.81+(end-.81)*t,4*sin(pi*t)-1+kick*t*t)
        sheet(split,1,7,width=0)
    if tied:
        # Face-framing tendrils under the tie, deliberately offset left/right.
        for s in [-1,1]:
            for j in range(9):
                drop=43+29*sin(10*j+3*s)
                lock([(s*65,56,28),(s*(77+j*.6),21,29+j),(s*(83+j*.4),-7,36+j),
                      (s*(82+5*cos(j)),-drop,29+7*sin(j))],.58+j*.17,.36)
    if style=='Pony':
        for i in range(50):
            a=i*pi/25
            x=19*sin(a);z=18*cos(a)
            lock([(0,60,-69),(x,56,-118+z*.4),(x*1.5,19,-145+z),
                  (x*1.42,-76,-147+z),(x*1.15+16,-142,-131+z),
                  (x+41,random.uniform(-171,-146),-145+z)],random.uniform(6,17),.55,(0,0,-1))
        for i in range(38):
            a=i*2*pi/38
            x,z=sin(a),cos(a)
            lock([(0,55,-98),(27*x,37,-126+17*z),(36*x,2,-146+28*z),
                  (36*x,-73,-148+26*z),(20+30*x,-138,-131+24*z),
                  (44+22*x,air.uniform(-180,-143),-145+24*z)],air.uniform(.5,1.6),.25,(x,0,z))
        # A lock wrapped around the gathering point of the ponytail.
        for j in range(9):
            a=j*.22
            lock([((22+1.5*sin(a))*sin(t),52+(20+j*.35)*cos(t),-108-j*.95-3*sin(t+a))
                  for t in [i*pi/8 for i in range(19)]],4,.65,(0,0,-1))
    if style=='Bun':
        def bun(u,t):
            b=(t-.5)*pi;a=u*2*pi+b
            r=(52+2*sin(13*a))*cos(b)
            return r*sin(a)+13,104-53*sin(b),-83+r*cos(a)
        sheet(bun,64,25,0,23)
        for i in range(26):
            def wrap(u,t):
                b=(t-.49)*2.66
                a=i*2*pi/26+b*1.75+(u-.5)*.32
                r=(51+5*sin(t*pi))*cos(b)
                return 13+r*sin(a),104-54*sin(b),-83+r*cos(a)
            sheet(wrap,2,12)
        for i in range(38):
            az=i*2*pi/38
            def coil(u,t):
                b=(t-.5)*2.8
                a=az+b*1.65+(u-.5)*.026
                r=(50+10*sin(pi*t))*cos(b)
                return 13+r*sin(a),104-55*sin(b),-83+r*cos(a)
            sheet(coil,1,14)
emit()
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Hair.blend'))
for obj in scene.objects:obj.select_set(obj.type=="MESH")
bpy.ops.export_scene.gltf(use_selection=True,filepath=str(here/'Hair.glb'),export_format='GLB')
