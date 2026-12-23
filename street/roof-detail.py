"""Rooftop fixtures. Loaded by skyline.py in the same metre-based space."""
bronze=material('Aged copper','a4784c',.63,.42)
iron=material('Galvanized iron','647782',.58,.41)
rubber=material('Rubber isolators','16212b',rough=.81)
tankskin=material('Cistern enamel','cbc5af',.18,.39)
service=material('Utility plate',tex='roofworks.png',rough=.41,light=.19)
stripe=material('Exit lettering',tex='roofworks.png',light=.95)
def placard(x,y,z,w,h,index,side=0,lit=False):
 decal(stripe if lit else service,x,y,z,w,h,(0,index*512,2048,512),side)
def anchor(x,y,z,r=.013):
 rod(metal,x,y,z,1.48*r,.005,10)
 rod(bronze,x,y+.005,z,r,r,6)
def flange(x,y,z,r=.119):
 for dy,m,h in [(-.032,iron,.026),(-.006,rubber,.012),(.006,iron,.026)]:
  rod(m,x,y+dy,z,r,h,20)
 for k in range(6):
  a=k*pi/3
  X=x+r*.8*cos(a);Z=z+r*.8*sin(a)
  rod(bronze,X,y-.045,Z,.011,.09,6)
  rod(metal,X,y+.032,Z,.016,.014,6)

def tank_fittings(x,y,z):
 # Foot plates, anchored ladder rails, landing brackets and cage ties.
 for s in [-1,1]:
  for q in [-1,1]:
   X=x+s*.73;Z=z+q*.73
   box(iron,X,y+.238,Z,.327,.022,.329)
   for a in [-.122,.122]:
    for b in [-.122,.122]:anchor(X+a,y+.249,Z+b,.018)
   box(iron,X,y+1.404,Z,.246,.19,.176)
  X=x+s*.239
  box(wall,X,y+.05,z+1.29,.22,.10,.206)
  box(iron,X,y+.106,z+1.29,.196,.012,.178)
  for a in [-.068,.068]:anchor(X+a,y+.112,z+1.29)
  for h in [1.51,2.38,3.55]:
   pipe(iron,[(X,y+h,z+1.29),(X,y+h,z+(.73 if h<1.6 else 1.1))],.021)
  for j in range(5):
   box(yellow,x+s*.307,y+2+j*.52,z+1.258,.18,.031,.089)
  # Each side has a shutoff, a gasketed spool and a supported outlet.
  A=x+s*1.386
  for h in [.65,1.031,1.946]:flange(A,y+h,z)
  rod(iron,A,y+.743,z,.112,.192,16)
  for a in [pi/3,2*pi/3]:
   pipe(red,[(A+q*.149*cos(a),y+.84+q*.149*sin(a),z+.17) for q in [-1,1]],.01,6)
  pipe(bronze,[(A,y+.84,z+.145),(A,y+.84,z+.203)],.035,8)
  for d in [.48,1.52]:
   box(wall,A,y+.034,z-d,.215,.068,.19)
   pipe(metal,[(A+.08*cos(k*pi/12),y+.142+.08*sin(k*pi/12),z-d) for k in range(13)],.011,6)
   for q in [-1,1]:rod(metal,A+q*.08,y+.067,z-d,.01,.079,6)
  rod(iron,A,y,z-2.04,.109,.085,16)
  box(iron,x+s*.267,y+1.456,z+.82,.062,.116,.15)
 # Hatch, vents, seam brackets and a second line of ID plates.
 for j in range(12):
  a=pi*j/6
  anchor(x+.349*cos(a),y+4.155,z+.349*sin(a),.022)
 for s in [-1,1]:
  rod(iron,x+s*.65,y+4.019,z-.32,.064,.23)
  rod(dark,x+s*.65,y+4.226,z-.32,.105,.065)
  rod(metal,x+s*.65,y+4.285,z-.32,.127,.025)
  for j in range(6):
   for a in [pi/3,pi/6]:
    X=x+s*1.142*cos(a);Z=z+1.142*sin(a)
    pipe(iron,[(X,y+1.8+j*.386,Z),(X+s*.035*cos(a),y+1.8+j*.386,Z+.035*sin(a))],.024,6)
 box(iron,x,y+1.509,z+.826,1.031,.249,.032)
 placard(x,y+1.509,z+.844,.988,.222,0)
 # Drain underneath with bolted unions into the slab.
 rod(blue,x,y,z,.093,1.61,20)
 for h in [.15,1.31]:flange(x,y+h,z,.159)

def stair_flight(f):
 n=f['steps'];start=f['edge'];run=(start-f['foot'])/n;rise=f['y']/(n+1)
 # Each tread and its folded riser sit on a pair of channel stringers.
 def level(z):return (z-f['foot'])*rise/run+rise/2
 for j in range(n):
  y=(n-j)*rise;z=start-(j+.5)*run
  box(iron,0,y-.024,z,4.92,.048,run-.002)
  box(steel,0,y+.5*rise,z+run/2-.009,4.91,rise,.018)
  box(yellow,0,y-.009,z-run/2+.018,4.912,.024,.035)
  for k in range(3):box(rubber,0,y+.001,z-.042+k*.048,4.885,.002,.018)
  for s in [-1,1]:
   X=s*2.27
   anchor(X-s*.149,y,z)
   box(steel,X,y-.091,z,.105,.144,.198)
   for k in range(4):
    box(metal,s*(.319+.56*k),y+rise/2,z+run/2-.02,.012,.012,.012)
   if j%2==0:
    box(blue,X,y+.012,z,.155,.024,.164)
    for q in [-1,1]:anchor(X+q*.053,y+.024,z)
    rod(blue,X,y,z,.027,1.039)
   if j%6==1:
    box(dark,X,y+.144,z,.129,.288,.124)
    box(ice,X-s*.066,y+.154,z,.012,.146,.084)
    for k in range(3):box(iron,X-s*.074,y+.1+.053*k,z,.016,.009,.105)
   if j in (3,21) and (j==3)==(s==1):
    box(iron,X-s*.072,y+.682,z,.026,.208,.731)
    box(blue,X,y+.607,z,.135,.101,.053)
    placard(X-s*.087,y+.682,z,.694,.174,1,-s,True)
 for s in [-1,1]:
  X=s*2.27
  for h,r,m in [(-.157,.109,steel),(.168,.02,blue),(.575,.019,blue),(1.039,.039,blue)]:
   pipe(m,[(X,level(t)+h,t) for t in [start,f['foot']]],r,10)
  for t in [start,f['foot']]:
   base=f['y'] if t==start else 0
   rod(blue,X,base,t,.042,level(t)+1.04-base)
   box(iron,X,base+.012,t,.207,.026,.22)
  for j in range(6):
   t=start-.44-j*1.01
   rod(steel,X,-.04,t,.082,level(t)-.06,8)
   box(iron,X,.02,t,.23,.05,.245)
   if j<5:pipe(iron,[(X,level(t)-.15,t),(X,.067,t-1.01)],.035)
 box(steel,0,rise/2,f['foot'],4.914,rise,.023)

def antenna_base(x,y,z):
 box(iron,x,y+.304,z,.458,.028,.458)
 for s in [-1,1]:
  for q in [-1,1]:anchor(x+s*.171,y+.318,z+q*.171,.027)
  X=x+s*.8;Z=z+s*1.41
  box(iron,X,y+.017,Z,.175,.034,.189)
  for dz in [-.067,.067]:anchor(X,y+.034,Z+dz)
 for h in [.35,1.37,2.32,2.99,3.53,4.55]:
  rod(iron,x,y+h-.038,z,.074,.076)
  box(metal,x+.069,y+h,z,.066,.02,.034)
 # Dish back, receiver mount, and coax loop clamped to the mast.
 pipe(iron,[(x,y+1.4,z),(x,y+1.7,z+.161),(x,y+1.88,z)],.044)
 pipe(rubber,[(x+.076,y+3.42,z),(x+.16,y+3.51,z),(x+.141,y+3.54,z+.04),(x,y+3.54,z)],.016)
 box(dark,x,y+.938,z+.076,.262,.32,.132)
 placard(x,y+.946,z+.144,.224,.069,2)

def crowns(x,z,w,d,h,row,col):
 # Independent seed keeps the original tower footprints and balcony anchors.
 rng=random.Random(f'{x:.4f}:{z:.4f}')
 if row<3:
  for q in [-1,1]:
   box(iron,x,h+.074,z+q*(d/2-.066),w,.148,.105)
   box(iron,x+q*(w/2-.052),h+.074,z,.105,.148,d)
   for k in range(6):
    box(dark,x,h+.332+k*.123,z+q*(d*.26+.012),w*.408,.064,.045)
   box(steel,x+q*w*.25,h+.645,z,.082,1.31,d*.56)
  for k in range(3):
   X=x-w*.163+k*w*.164
   rod(iron,X,h+1.34,z,.189,.339,10)
   rod(dark,X,h+1.68,z,.218,.066,10)
 if row>0 and rng.random()<.68:
  height=rng.uniform(.91,3.98)
  box(dark,x,h+1.336+height/2,z,.369*w,height,.356*d)
  for j in range(2):
   box(steel,x,h+1.39+j*(height-.072),z,.377*w,.071,.37*d)
  # Louvred mechanical penthouses and a perimeter cap.
  for side in [-1,1]:
   for k in range(4):
    box(iron,x+side*(w*.185+.007),h+1.46+k*height*.20,z,.036,.049,.282*d)
   box(steel,x+side*w*.167,h+1.34+height*.5,z+d*.179,.062,height,.047)
  if col%3:
   box([ice,amber][col%2],x,h+1.338+height,z,.379*w,.057,.37*d)
 if row==0:
  for s in [-1,1]:
   for j in range(1,6):
    X=x+w*(j/6-.5)
    box(iron,X,(h-14)/2,z+s*(d*.5+.036),.047,h+14,.074)
   for j in range(5):
    Y=h-.23-1.75*j
    box(dark,x,Y,z+s*(d*.5+.091),w+.043,.171,.143)

def compressor(x,y,z):
 # Sealed panel seams, hinges, side service ports and rubber isolation pads.
 for s in [-1,1]:
  box(iron,x+s*.695,y+.662,z+.308,.019,.925,.012)
  box(iron,x+s*.729,y+.651,z-.248,.018,.872,.047)
  for dz in [-.221,.22]:
   anchor(x+s*.635,y+1.201,z+dz,.014)
  for j in range(4):
   pipe(iron,[(x+s*.716,y+.317+j*.216,z-.245),(x+s*.745,y+.317+j*.216,z-.245)],.012,6)
  box(rubber,x+s*.468,y+.175,z,.162,.025,.611)
  box(dark,x+s*.732,y+1.076,z,.02,.072,.206)
  box(metal,x+s*.746,y+1.099,z,.028,.022,.221)
 box(steel,x+.283,y+.658,z+.308,.011,.936,.009)
 box(iron,x+.489,y+.866,z+.313,.301,.068,.016)
 placard(x+.489,y+.866,z+.324,.279,.062,2)
 for q in [-1,1]:
  pipe(metal,[(x+.408+q*.068,y+.214,z+.305),(x+.408+q*.068,y+.214,z+.321)],.023,8)
 # Shield the return coil on the back face.
 box(dark,x,y+.68,z-.308,1.34,.781,.016)
 for k in range(23):box(iron,x-.626+k*.057,y+.68,z-.323,.009,.78,.015)
 for k in range(7):box(metal,x,y+.338+k*.112,z-.322,1.334,.012,.011)
