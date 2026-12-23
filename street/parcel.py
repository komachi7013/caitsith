"""First chapter shelter, in world coordinates. Executed by details.py."""
kraft=material('Folded kraft',tex='kraft.jpg',rough=.89)
liner=material('Cut paper','c99562',rough=.94)
corr=material('Flute shadow','593921',rough=.95)
tape=material('Brown packing tape','a96d39',rough=.31)
worn=material('Worn edges','d3a672',rough=.84)
# The front stays open. Keep the original 1.46 m footprint and .57 m rim.
box(kraft,0,.004,72.45,1.46,.01,1.7)
box(kraft,0,.285,73.27,1.46,.57,.044,.004)
box(tape,0,.284,73.293,.101,.562,.002)
decal(shipping,-.314,.324,73.296,.435,.217,(0,0,2048,2048))
for x in [.346,.512]:
    box(dark,x,.321,73.295,.016,.174,.003)
    for k in [-1,1]:pipe(dark,[(x,.406,73.295),(x+.047*k,.341,73.295)],.009,4)
box(dark,.43,.222,73.295,.28,.013,.003)
for s in [-1,1]:
    box(kraft,s*.715,.28,72.45,.037,.56,1.67,.004)
    box(tape,s*.734,.284,72.82,.002,.55,.15)
    box(corr,s*.697,.016,72.45,.009,.014,1.65)
    box(liner,s*.715,.56,72.45,.035,.003,1.666)
    # Split tabs, bent at the scored fold. The outer edge has two paper
    # skins around a darker corrugated strip, with a crush at one end.
    for start,end,rise in [(71.625,72.114,.021),(72.124,73.24,.067)]:
        def point(u,v,dy=0):
            tip=math.exp(-((v-(.23 if s>0 else .79))/.052)**2)
            bend=.019*sin(v*5.1+s)+.012*cos(v*11.5)+.011*sin(v*21+s)
            x=.715+u*(.352-.019*tip-.02*v**7)
            h=.559+rise*u+(bend-.029*tip)*u*u+.018*sin(u*pi)
            return (s*x,h+dy,start+v*(end-start)+.007*u*sin(v*9))
        for j in range(24):
            a,b=j/24,(j+1)/24
            for k in range(5):
                u,v=k/5,(k+1)/5
                for side in [-1,1]:
                    vs=[point(i,t,.006*side) for i,t in [(u,a),(u,b),(v,b),(v,a)]]
                    geom(kraft,vs,[(0,1,2,3) if s==side else (3,2,1,0)],smooth=True)
            for u in [1]:
                for lo,hi,m in [(-.006,-.004,liner),(-.004,.004,corr),(.004,.006,liner)]:
                    geom(m,[point(u,a,lo),point(u,a,hi),point(u,b,hi),point(u,b,lo)],[(0,1,2,3) if s>0 else (3,2,1,0)])
        for v in [0,1]:
            for k in range(5):
                vs=[point(u,v,h) for u,h in [(k/5,-.006),((k+1)/5,-.006),((k+1)/5,.006),(k/5,.006)]]
                geom(liner,vs,[(0,1,2,3),(3,2,1,0)])
        pipe(corr,[point(.035,i/20,.006) for i in range(21)],.002,4)
        count=round((end-start)/.015)
        pipe(worn,[point(1,i/count,(-1)**i*.004) for i in range(count+1)],.0018,4)
        if end>73:
            for offset in [.39,.74]:
                # Tape residue follows the crease.
                for k in range(5):
                    vs=[point(u,v,.0069) for u,v in [(k/5,offset),(k/5,offset+.067),((k+1)/5,offset+.067),((k+1)/5,offset)]]
                    geom(tape,vs,[(0,1,2,3) if s>0 else (3,2,1,0)])
    # Floor flap, a raised seam and shadows pressed into the inside corners.
    box(kraft,s*.35,.0105,72.45,.692,.003,1.67)
    box(corr,s*.349,.013,72.98,.689,.002,.003)
    for j in range(5):
        box(worn,s*(.17+.053*j),.0126,71.79,.002,.001,.125)
    for j in range(2):
        box(liner,s*.715,.28,71.615+j*.006,.033,.559,.003)
box(corr,0,.01,72.45,.007,.003,1.666)
box(tape,0,.013,72.45,.078,.001,1.666)
# A shared CC0 mesh for the three deliveries, retaining authored UVs and PBR.
def parcels():
    library=Path(os.getenv('CAITSITH_ASSET_DIR','~/work/assets')).expanduser()
    path=library/'polyhaven/cardboard_box_01/1k/cardboard_box_01_1k.gltf'
    bpy.ops.import_scene.gltf(filepath=str(path))
    src=next(o for o in bpy.context.selected_objects if o.type=='MESH')
    low=[min(v.co[i] for v in src.data.vertices) for i in range(3)]
    high=[max(v.co[i] for v in src.data.vertices) for i in range(3)]
    for v in src.data.vertices:
        v.co=Vector([((v.co[i]-low[i])/(high[i]-low[i])-(.5 if i<2 else 0))*span for i,span in enumerate([.74,.89,.588])])
    src.data.update()
    for n in src.active_material.node_tree.nodes:
        if n.type=='TEX_IMAGE' and n.image and not n.image.packed_file:n.image.pack()
    for i,(x,z) in enumerate([(1.49,71.62),(1.55,70.85),(-1.51,67.37)]):
        o=src if i==0 else src.copy()
        if i:bpy.data.collections['Parcel'].objects.link(o)
        o.name='Parcel_Delivery%d'%i
        o.location=xyz((x,0,z))
        o.rotation_mode="XYZ"
        o.rotation_euler=(0,0,pi/2+i*pi)
