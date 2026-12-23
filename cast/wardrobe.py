"""Spine-local garments fitted to the MakeHuman cast. Run in Blender background mode."""
from pathlib import Path
from math import exp
exec((Path(__file__).resolve().parents[1]/'primitives.py').read_text())
tiles=tar=wall=None
wool=material('Wool','8c4032',rough=.94)
trim=material('Selvedge','dca56b',rough=.84)
jersey=material('Rib','ab4935',rough=.91)
brass=material('Snap','b38a59',.68,.31)
denim=material('Twill','253046',rough=.89)
ink=material('Enamel','74b1af',.25,.33)
# Loops around the neck. Dip and skew the folds independently towards the chest.
def loop(m,fn,segments,rows):
    vertices=[fn(2*pi*i/segments,j/rows) for i in range(segments) for j in range(rows+1)]
    faces=[]
    for i in range(segments):
        for j in range(rows):
            a=i*(rows+1)+j
            b=(i+1)%segments*(rows+1)+j
            faces.append((a,b,b+1,a+1))
    # UV follows the lifted and twisted stitches around the collar.
    uvs=[[(u/segments,v/rows) for u,v in [(i,j),(i+1,j),(i+1,j+1),(i,j+1)]]
         for i in range(segments) for j in range(rows)]
    geom(m,vertices,faces,uvs,smooth=True)
assembly('Walk')
def scarf(a,t):
    front=max(0,cos(a))
    phase=t*6*pi+.73*sin(2*a+3*t)+.4*sin(a*5)
    r=.129-.035*t+.009*sin(phase)+.004*sin(7*a+4*t)+.009*sin(pi*t)
    # Alternate raised cable strands and recessed ribbing along each fold.
    u=14*a
    weave=sin(2*pi*t*2.5+.3*sin(u))
    r+=.0011*cos(98*a)+.0026*(exp(-4*(1-cos(u-weave)))+exp(-4*(1-cos(u+weave))))
    return r*sin(a),1.421+.126*t-front**3*(.127-.104*t)+.018*sin(a+4*t),r*cos(a)+.022*front-.009
loop(wool,scarf,256,48)
for t,r in [(.022,.0022),(.064,.0009),(.925,.0009),(.996,.0024)]:
    pipe(trim,[scarf(2*pi*i/256,t) for i in range(256)],r,6,True)
for s in [-1,1]:
    for x,y,z in [(.103,1.211,.148),(.112,1.026,.135)]:
        ring(brass,s*x,y,z,.009,.0017,18)
        pipe(brass,[(s*x,y,z-.016),(s*x,y,z+.001)],.007,16)
assembly('Home')
def collar(a,t):
    r=.082-.018*t+.004*sin(t*pi*3)+.0016*cos(64*a)
    # Flared ribbing follows the trapezius as the head turns.
    flare=(1-t)**1.45
    r+=.024*flare+.008*(1-t)
    # Roll the lower opening back into the shirt instead of ending in a lip.
    r-=.043*max(0,1-t/.38)**2
    return r*sin(a),1.416+t*.095-.020*cos(a)*(1-t)+.003*sin(3*a),r*cos(a)-.011
loop(jersey,collar,192,12)
for t in [0,1]:
    pipe(jersey,[collar(2*pi*i/96,t) for i in range(96)],.003,6,True)
# A curved patch pocket, two pen clips and the fish stall's embroidered emblem.
assembly('Cook')
def pocket(x,y):
    return x,y,.131-1.83*x*x+.003*sin(88*x+13*y)
pts=[pocket(.008+.083*i/16,1.096+.104*j/8+.012*(1-j/8)*abs(i/8-1)) for j in range(9) for i in range(17)]
geom(denim,pts,[(k,k+1,k+18,k+17) for k in range(136) if k%17<16],smooth=True)
pipe(denim,pts[-17:],.004)
pipe(trim,pts[-17:],.0012)
pipe(trim,pts[136::-17]+pts[1:17]+pts[33::17],.0011,6)
for x,h,m in [(.032,1.246,brass),(.051,1.236,ink)]:
    pipe(m,[(x,1.191,.121),(x,h,.125)],.005,12)
    pipe(m,[(x,h-.003,.125),(x,h-.007,.134),(x,1.173,.135)],.002)
for s in [-1,1]:
    pipe(trim,[(-.092+.077*i/24,1.171+s*.013*sin(pi*i/19),.131-1.7*(-.092+.077*i/24)**2) for i in range(25)],.0018,7)
ring(trim,-.075,1.173,.122,.002,.0013,12)
emit()
for obj in scene.objects:
    for v in obj.data.vertices:
        v.co.z-=1
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Wardrobe.blend'))
bpy.ops.export_scene.gltf(filepath=str(here/'Wardrobe.glb'),export_format='GLB',export_apply=True)
