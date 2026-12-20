"""After Rain / 路地のアンコール. Original 32-bar fingerstyle piece.
Render with Python, NumPy, SciPy and ffmpeg. No external recordings."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from functools import lru_cache
sr=44100
beat=.75
length=int(sr*128*beat)
out=np.zeros((length,2))
rng=np.random.default_rng(4093)
def band(x,lo,hi):
 return sosfilt(butter(2,[lo,hi],btype='band',fs=sr,output='sos'),x)
def mix(start,x,amp,pan):
 j=round((start+rng.normal(0,.006))*sr)%length
 a=x[:,None]*amp*rng.uniform(.9,1.07)*np.sqrt([1-pan,1+pan])
 cut=min(len(x),length-j)
 out[j:j+cut]+=a[:cut]
 out[:len(x)-cut]+=a[cut:]
@lru_cache(None)
def string(note,variant,kind):
 t=np.arange(0,3.5 if kind==0 else 2.7,1/sr)
 f=440*2**((note-69+rng.normal(0,.017))/12)
 pick=(.164,.208,.13)[variant]
 a=np.zeros(len(t))
 # The harmonics of a plucked string decay at different rates. Give the
 # bridge a small attack transient and couple two string polarisations.
 phase=2*np.pi*f*(t+.00028*(1-np.exp(-t*24)))
 if kind==2:phase+=.036*np.sin(2*np.pi*5.3*t)*np.minimum(1,t*2)
 for n in range(1,min(23,int(8300/f))):
  gain=np.sin(np.pi*n*pick)/n**1.32
  if kind==0:gain/=n**.47
  h=n*f
  gain*=.74+.48*np.exp(-((h-194)/43)**2)+.35*np.exp(-((h-416)/86)**2)
  p=phase*(n*np.sqrt(1+.000027*n*n))
  a+=gain*np.exp(-t*(1.02+n*.32+h/2100))*(.8*np.sin(p)+.2*np.sin(p*1.0018))
 a*=1-np.exp(-t*470)
 a+=band(rng.normal(size=len(t)),650,5400)*.042*np.exp(-t*94)
 return a
def pluck(at,note,vel,dur,kind=1,pan=-.23):
 wave=string(note,int(rng.integers(3)),kind)
 wave=wave[:int(sr*dur)].copy()
 end=min(len(wave),int(sr*.083))
 wave[-end:]*=np.linspace(1,0,end)**2
 mix(at,wave,vel,pan)
from score import chords,form,melody
def drum(at,kind,v):
 t=np.arange(0,.35,1/sr)
 noise=rng.normal(size=len(t))
 if kind==0:x=np.sin(2*np.pi*(77*t+1.9*(1-np.exp(-t*41))))*np.exp(-t*19)+.23*band(noise,220,1350)*np.exp(-t*70)
 if kind==1:x=(band(noise,580,6500)*.56+np.sin(t*1320)*.19)*np.exp(-t*30)
 if kind==2:x=band(noise,5700,11200)*np.exp(-t*38)*(1-np.exp(-t*450))
 mix(at,x,v,.28 if kind else 0)
for i,key in enumerate(form):
 start=4*i*beat
 notes=chords[key]
 def time(q):return start+beat*(q*.5+.065*(q%2))
 for q,k in [(0,1),(1,2),(3,4),(4,2),(5,3),(7,4)]:
  if i==31 and q>1:break
  pluck(time(q),notes[k],.31 if k==1 else .185,.94)
 for q in ([0,3,6] if i%4==2 else [0,5] if i%4==1 else [0,3] if i<31 else [0]):
  for j,n in enumerate(notes[2:]):
   pluck(time(q)+.016*j,n,.122 if q else .14,.39 if q else 1.22,1,-.37)
 phrase=[tuple(map(int,t.split(':'))) for t in melody[i].split()]
 for j,(q,n) in enumerate(phrase):
  end=time(phrase[j+1][0]) if j+1<len(phrase) else time(8)
  pluck(time(q)+.021,n,.43 if q%2==0 else .35,min(2.36,end-time(q)+.075),2,.24)
 if 3<i<31:
  pluck(start,notes[0],.48,1.3,0,0)
  pluck(time(4),notes[0]+(7 if i%2 else 12),.32,1.19,0,0)
  if i%4==3:pluck(time(7),chords[form[i+1]][0]-1,.26,.29,0,0)
  drum(start,0,.13)
  drum(time(4),0,.081)
  for q in (2,6):drum(time(q)+.017,1,.117)
  if i>=8:
   for q in range(8):drum(time(q),2,.029 if q%2 else .016)
# Circular room response keeps the reflections audible across the loop.
for c in (0,1):
 t=np.arange(0,1.1,1/sr)
 ir=band(rng.normal(size=len(t)),240,5700)*np.exp(-t*6)
 ir[:1200]=0
 ir*=.19/np.linalg.norm(ir)
 for ms,g in [(23,.11),(41,.09),(87,.062),(159,.039)]:ir[int((ms+c*3)*sr/1000)]+=g
 wet=fftconvolve(out[:,c],ir)
 out[:,c]+=wet[:length]
 out[:len(wet)-length,c]+=wet[length:]
out=np.tanh(out*.97)
out*=.84/np.abs(out).max()
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ac','2','-ar',str(sr),'-i','-','-b:a','160k','-metadata','title=路地のアンコール',str(Path(__file__).with_name('after-rain.mp3'))],input=out.astype('<f4').tobytes(),check=True)
