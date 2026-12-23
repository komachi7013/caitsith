"""Counter-scale details in the market.py namespace. z is local to the market."""
linen=material('Printed linen',tex='shopfront.jpg',rough=.94)
washi=material('Backlit washi',tex='shopfront.jpg',rough=.91,light=1.38)
printstock=material('Counter paper',tex='shopfront.jpg',rough=.72,light=.23)
rice=material('Steamed rice','fff6cb',rough=.68)
sear=material('Roast glaze','b34a19',rough=.26)
tuna=material('Akami','dd4b37',rough=.29)
salmon=material('Salmon','ff9056',rough=.28)
celadon=material('Celadon porcelain','84b7a8',rough=.19)
char=material('Charcoal','21130f',rough=.91)
chrome=material('Brushed kitchen steel','acacaa',.73,.27)
glaze=material('Cafe glazing','85bec6',.15,.15)
bs=glaze.node_tree.nodes.get('Principled BSDF')
bs.inputs['Alpha'].default_value=.105
glaze.surface_render_method='BLENDED'

def curved(m,rect,nu,nv,point):
    # U right, V up, from the street looking in.
    x,y,w,h=rect
    verts=[];uv=[];faces=[]
    for j in range(nv+1):
        for k in range(nu+1):
            u=k/nu;v=j/nv
            verts.append(point(u,v))
            uv.append(((x+2+(w-4)*u)/2048,1-(y+2+(h-4)*(1-v))/2048))
            if j and k:
                a=len(verts)-1
                faces.append((a-nu-2,a-nu-1,a,a-1))
    geom(m,verts,faces,[[uv[k] for k in f] for f in faces],smooth=True)

def lampion(i,s,x,y,z,r):
    # Two printed faces on one rounded shade, with pressed bamboo hoops.
    for side in [s,-s]:
        def shade(u,v):
            a=pi*(u-.5)
            d=r*(.64+.36*max(0,sin(pi*v))**.55)
            return (x-side*d*cos(a),y+2.94*r*(v-.5),z+side*d*sin(a))
        curved(washi,(256*i,1024,256,512),12,12,shade)
    for q in [-1,1]:
        cyl(black,x,y+q*r*1.49,z,.68*r,.042,20)
        cyl(brass,x,y+q*r*1.39,z,.72*r,.009,20)
    cyl(dark,x,(y+1.49*r+2.7)/2,z,.009,2.7-y-1.49*r,6)

def curtains(i,s,z,b):
    b(black,-.204,2.56,0,.036,.037,3.22)
    for k in range(6):
        mid=(k-2.5)*.516
        for u in [-.177,.177]:b(blue if i in [1,2,5] else red,-.204,2.532,s*mid+u,.03,.092,.079)
        def drape(u,v):
            fold=sin(u*12.56+.55*k+v*.9)+.31*sin(25*u+v)
            x=4.656-.024*fold-(1-v)**2*(.042+.022*sin(k*5))
            h=2.508-(1-v)*(.693+.02*sin(k*1.53)+.009*fold+.018*sin(4*u+k))
            return (s*x,h,z+s*(mid+.504*(u-.5)+.009*(1-v)*sin(k)))
        curved(linen,(1024*(i%2)+170*k,256*(i//2),170,256),16,5,drape)

def vessel(m,x,y,z,profile,n=16):
    verts=[];faces=[]
    for j,(h,r) in enumerate(profile):
        for k in range(n):
            a=2*pi*k/n
            verts.append((x+r*cos(a),y+h,z-r*sin(a)))
            if j:
                p=(j-1)*n+k;q=(j-1)*n+(k+1)%n
                faces.append((p,q,q+n,p+n))
    geom(m,verts,faces,smooth=True)

def grille(i,s,z,b):
    # Coals under the grate, handles and a rolled lip on the stockpot.
    for k in range(18):
        b(ruby if k%4 else char,-.76,1.08,-1.36+k*.057,.51,.018,.05)
    for k in range(13):b(chrome,-.99+k*.039,1.104,-.88,.008,.009,1.015)
    for k in range(4):b(chrome,-.756,1.098,-1.365+k*.333,.51,.012,.012)
    if i==1:
        for j in range(3):
            t=-1.22+j*.296
            broil(s,z,t,j)
    else:
        for t in [-1.111,-.663]:
            cyl(black,s*4.1,1.124,z+t,.212,.034,24)
            for k in range(7):
                a=2*pi*k/7
                x=s*(4.1+.133*cos(a));zz=z+t+.133*sin(a)
                vessel(rice,x,1.139,zz,[(0,.047),(.026,.056),(.049,.032),(.066,.009),(.068,0)],12)
                for n in range(4):cyl(paper,x+.011*sin(n*1.57),1.195,zz+.011*cos(n*1.57),.007,.017,5)
            for h in [1.159]:
                vessel(paper,s*4.1,h,z+t,[(-.042,.208),(.028,.208),(.028,.195),(-.042,.195)],28)

    vessel(chrome,s*4.1,1.46,z+.055,[(0,.255),(.018,.265),(.026,.261),(.026,.231),(.011,.226)],32)
    cyl(amber,s*4.1,1.477,z+.055,.229,.004,32)
    for q in (-1,1):
        pipe(chrome,[(s*(4.1+q*r),y,z+.055+d) for r,y,d in [(.246,1.38,-.065),(.318,1.39,-.06),(.318,1.39,.06),(.246,1.38,.065)]],.012,8)

def counter(i,s,z,b):
    # Oak counter apron and brass foot rail
    for k in range(25):b(wood,.106,.543,-1.5+.125*k,.037,.792,.117)
    b(brass,.02,.253,0,.028,.028,3.05)
    for t in [-1.47,0,1.47]:b(brass,.065,.253,t,.147,.036,.041)
    b(wood,-.259,2.506,s*2.086,.172,.045,.969)
    for k in range(4):
        t=s*(1.748+.226*k)
        b(wood,-.313,2.289,t,.024,.45,.221)
        decal(printstock,4.532*s,2.289,z+t,.192,.407,(256*i+k*64,1792,64,256),-s)
    if i in [3,6,7]:
        # Recessed panes, espresso machine and stacked cups or bar glasses.
        b(glaze,-.128,1.669,0,.009,1.325,3.034)
        b(chrome,1.65,1.345,.69,.485,.497,.915,.034)
        b(black,1.397,1.317,.69,.03,.296,.819)
        for j in range(3):
            t=.42+j*.273
            b(brass,1.365,1.498,t,.107,.068,.114)
            b(black,1.237,1.47,t,.23,.031,.041)
            cyl(warm,s*6.229,1.542,z+t,.018,.009)
        for j in range(4):
            t=z-.48-.215*j
            vessel(ceramic if i!=7 else brass,s*6.46,1.09,t,[(0,.047),(.103,.082),(.112,.077),(.038,.035)])
        return
    if i in [1,4]:return
    for j in [-1,0,1]:
        t=j*.93
        if i==2:
            vessel(celadon,s*5.05,1.16,z+t,[(0,.077),(.026,.098),(.093,.162),(.108,.164),(.108,.154),(.056,.091)])
            cyl(amber,s*5.05,1.226,z+t,.136,.012,18)
            for k in range(7):cyl(leaf,s*(5+.013*k),1.235,z+t+.048*sin(k*2),.012,.008,7)
        else:
            b(wood,.23,1.111,t,.322,.037,.425,.009)
            for k in range(3):
                u=t+.106*(k-1)
                if i==5:
                    b(rice,.244,1.155,u,.151,.048,.075,.019)
                    b([tuna,salmon,ceramic][k],.241,1.186,u,.178,.027,.079,.012)
                    for n in range(3):b(rice,.21+n*.03,1.2,u,.003,.002,.069)
                else:
                    b(paper,.263,1.155,u,.315,.012,.011)
                    for n in range(4):b(leaf if n==2 else sear,.174+n*.059,1.16,u,.058,.059,.068,.018)

skin=material('Grilled mackerel','bd8950',.26,.43)
def broil(s,z,t,j):
    # Longitudinal rings flatten towards the tail. Score along the curved skin.
    def point(u,a):
        r=(.071+.004*j)*max(.001,sin(pi*u))**.66*(1.19-.64*u)
        return (s*(3.87+.392*u),1.151+.54*r*cos(a),z+t+r*sin(a)+.018*sin(pi*u+j))
    vs=[point(k/24,n*pi/8) for k in range(25) for n in range(16)]
    fs=[(k*16+n,k*16+(n+1)%16,(k+1)*16+(n+1)%16,(k+1)*16+n) for k in range(24) for n in range(16)]
    geom(skin,vs,[f if s==1 else f[::-1] for f in fs],smooth=True)
    for u in [.21,.38,.52,.66]:
        pipe(amber,[(x,y+.001,d) for x,y,d in [point(u+.003*n,.138*n) for n in range(-8,9)]],.003,5)
    x,y,d=point(.119,.28)
    cyl(brass,x,y,d,.011,.003)
    cyl(black,x,y+.002,d,.007,.004)
    for q in [-1,1]:
        fin=[point(.91,q*1.52),point(.94,0),(s*4.335,1.161,z+t+.018*sin(pi+j)+q*.058),(s*4.304,1.15,z+t+.018*sin(pi+j))]
        geom(amber,fin,[(0,1,2,3),(3,2,1,0)])

def backbar(i,s,z,b):
    if i in [0,1,4]:
        b(chrome,1.76,2.12,0,.824,.266,2.93,.016)
        b(dark,1.751,1.978,0,.753,.021,2.77)
        for t in [-.89,.89]:b(warm,1.474,1.965,t,.037,.019,.79)
        for j in range(36):b(steel,1.342,2.119,-1.36+j*.078,.028,.16,.024)
        b(chrome,1.77,2.404,0,.571,.313,1.05)
        b(black,1.65,1.107,0,.566,.04,2.65)
        for j in [-1,0,1]:
            t=j*.79
            if i==4:
                for k in range(3+j):
                    cyl(paper,s*6.493,1.193+k*.137,z+t,.233,.13,24)
                    cyl(wood,s*6.493,1.238+k*.137,z+t,.239,.013,24)
            else:
                cyl(chrome,s*6.49,1.252,z+t,.242,.25,20)
                cyl(steel,s*6.49,1.39,z+t,.258,.028,20)
                cyl(black,s*6.49,1.424,z+t,.044,.043)
                b(dark,1.635,1.322,t,.057,.033,.637)
    if i in [3,6]:
        for j in range(12):
            t=-1.72+j*.314
            for k in range(1+j%2):
                y=1.786+.126*k
                vessel(ceramic if (i+j)%2 else celadon,s*6.78,y,z+t,[(0,.058),(.096,.089),(.108,.084),(.072,.062)])
                pipe(brass,[(s*6.78,y+.061+.034*sin(n*pi/8),z+t+.076+.04*cos(n*pi/8)) for n in range(-4,5)],.008,5)
            cyl(amber,s*6.78,2.39,z+t,.105,.29)
            cyl(brass,s*6.78,2.545,z+t,.111,.024)
            decal(printstock,6.674*s,2.39,z+t,.115,.126,(768,1536,256,256),-s)
    if i==7:
        for t in [-1.32,1.32]:
            b(wood,1.592,1.63,t,.411,1.06,.656,.024)
            for h,r in [(1.478,.245),(1.921,.118)]:
                for x,k,m in [(6.242,1,brass),(6.231,.94,black),(6.219,.36,dark)]:
                    pipe(m,[(s*x,h,z+t),(s*(x+.023),h,z+t)],r*k,28)
    if i in [2,5]:
        for j in range(-3,4):
            for k in range(3+j%3):
                vessel(celadon if i==5 else ceramic,s*6.78,1.332+.045*k,z+j*.432,[(0,.064),(.078,.14),(.082,.134),(.04,.083)],12)
