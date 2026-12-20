"""Original sound beds and two synchronized arrangements. Run with NumPy, SciPy and ffmpeg."""
import subprocess
from pathlib import Path
from functools import lru_cache
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from score import chords, form, melody

sr = 24000
rng = np.random.default_rng(1805)
rand = rng.uniform
tau = 2*np.pi
folder = Path(__file__).parent
def axis(sec):
    return np.arange(round(sec*sr))/sr

def noise(t, low, high, order=2):
    x = sosfilt(butter(order,[low,high],btype='band',fs=sr,output='sos'),rng.normal(size=len(t)))
    return x/x.std()

def add(x, start, y):
    i = round(start*sr)%len(x)
    end = min(len(x)-i,len(y))
    x[i:i+end] += y[:end]
    if end < len(y):
        x[:len(y)-end] += y[end:]

def save(name, x, reverb=0):
    if reverb:
        t=axis(2.5)
        ir=noise(t,140,5100)*np.exp(-3.45*t)
        ir[:620]=0
        ir*=reverb/np.linalg.norm(ir)
        wet=fftconvolve(x,ir)
        add(x,0,wet[:len(x)])
        add(x,0,wet[len(x):])
    assert np.isfinite(x).all() and x.std()>0
    x=np.tanh(x*(.112/x.std()))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ac','1','-ar',str(sr),'-i','-','-b:a','64k',str(folder/f'{name}.mp3')],input=x.astype('<f4').tobytes(),check=True)

@lru_cache(None)
def key(n,voice):
    t=axis(5)
    f=440*2**((n-69)/12)
    phase=tau*t*f
    if voice=='bow':
        return (np.sin(phase+.15*np.sin(31*t))+.43*np.sin(phase*2.002)+.22*np.sin(phase*3.001))*np.minimum(1,t*1.8)*np.exp(-t*.46)
    if voice=='felt':
        amps=[1,.48,.24,.11,.048,.026]
        decay=.9
    else:
        amps=[1,.68,.32,.16,.09,.045,.02,.015]
        decay=1.48
    x=np.zeros_like(t)
    for i,g in enumerate(amps,1):
        p=phase*i*(1+.000043*i*i)
        x+=g*(.7*np.sin(p)+.3*np.sin(p*1.0016))*np.exp(-t*(decay+.44*(i-1)))
    x*=1-np.exp(-t*(155 if voice=='felt' else 415))
    return x+.025*noise(t,500,4300)*np.exp(-t*61)

for bright in [False,True]:
    x=np.zeros(sr*96)
    def note(at,n,amp,kind='felt',dur=3.3):
        wave=key(n,kind)[:int(sr*dur)].copy()
        fade=min(len(wave)//2,int(sr*.42))
        wave[-fade:]*=np.linspace(1,0,fade)**2
        add(x,at+rand(-.012,.012),wave*amp*rand(.92,1.08))
    for i,c in enumerate(form):
        b=i*3
        v=chords[c]
        note(b,v[0]+12,.56,dur=3.5)
        for j in [2,3,4]:
            note(b+.026*j,v[j],.14 if bright else .19,'bow',3.65)
        if bright:
            for k,j in enumerate([1,2,4,3,2,4,3,4]):
                if i%8==7 and k>3: break
                note(b+.375*k+.049*(k%2),v[j]+(12 if k==7 else 0),.32,'harp',1.86)
            for token in melody[i].split():
                q,n=map(int,token.split(':'))
                note(b+.375*q+.049*(q%2),n+12,.34,'felt',2.1)
        else:
            for j in [2,4]:
                note(b+.04*j,v[j],.29)
            for token in melody[i].split()[:2]:
                q,n=map(int,token.split(':'))
                note(b+.375*q+.049*(q%2),n,.46,'felt',2.9)
    save('daybreak' if bright else 'nocturne',x,.42 if bright else .6)

# Human murmur: short voiced syllables with independently moving vowel resonances.
t=axis(23)
x=noise(t,190,1120)*.12
for _ in range(105):
    start=rand(0,23)
    base=rand(98,235)
    speed=rand(.75,1.3)
    for j in range(rng.integers(3,13)):
        u=axis(rand(.085,.25)*speed)
        f0=base*rand(.83,1.2)
        phase=tau*np.cumsum(f0*(1+rand(-.18,.18)*u/u[-1])+rng.normal(size=len(u))*5)/sr
        f1,f2=rand(300,820),rand(980,2240)
        y=np.zeros_like(u)
        for h in range(1,17):
            hz=h*f0
            g=.19/h+np.exp(-((hz-f1)/135)**2)*.31+np.exp(-((hz-f2)/198)**2)*.085
            y+=g*np.sin(h*phase)
        y+=noise(u,2400,5300)*rand(0,.055)
        add(x,start,y*abs(np.sin(np.pi*u/u[-1]))**.65*rand(.3,1))
        start+=u[-1]+rand(-.022,.065)
save('voices',x,.31)

# Passing tyres, damp pavement and receding engines.
t=axis(29)
x=.28*noise(t,66,376)+.074*noise(t,600,1850)
for j in range(8):
    u=axis(6)
    d=u-3
    pos=np.sqrt(1+(d*rand(.7,2.3))**2)
    ph=tau*rand(68,121)*(u-.07*pos)
    y=.32*np.sin(ph)+.18*np.sin(2*ph)+noise(u,145,625)*.6+noise(u,1150,6300)*.24
    add(x,rand(0,29),y*rand(.3,1.4)*np.sin(np.pi*u/6)**2/pos)
save('traffic',x)

for name,sec in [('wind',31),('leaves',19),('rain',17),('current',21),('kitchen',27)]:
    t=axis(sec)
    gust=.63+.18*np.sin(tau*t*3/sec)+.14*np.sin(tau*t*5/sec)+.055*np.sin(tau*t*13/sec)
    if name=='wind':
        x=gust*noise(t,56,321)+gust**2*(noise(t,430,1380)*.36+noise(t,473,500,4)*.091)+.13*noise(t,120,900)
    if name=='leaves':
        x=gust**2*noise(t,640,4240)+.72*noise(t,127,568)
        for _ in range(360):
            u=axis(rand(.03,.23))
            add(x,rand(0,sec),rand(.13,.72)*noise(u,2350,7000)*np.sin(np.pi*u/u[-1])**2)
    if name in ('rain','current'):
        water=name=='current'
        x=noise(t,154,660)*.7+noise(t,630,2980)*.72+noise(t,3100,8500)*(.12 if water else .44)
        for _ in range(4800):
            u=axis(rand(.012,.072))
            f=rand(370,2560) if water else rand(1150,5500)
            pitch=tau*f*u*(1+(3.8 if water else -.9)*u)
            y=np.sin(pitch)*(.85 if water else .23)+rng.normal(size=len(u))*.55
            add(x,rand(0,sec),y*(1-np.exp(-u*2400))*np.exp(-u*rand(74,230))*rand(.2,3))
        x*=.68+.33*gust
    if name=='kitchen':
        x=.39*noise(t,115,380)+.14*noise(t,1660,6900)+.11*np.sin(tau*100*t)
        for _ in range(12):
            at=rand(0,sec)
            for j in range(rng.integers(2,5)):
                u=axis(.48)
                f=rand(720,1750)
                y=sum(np.sin(tau*f*r*u)*np.exp(-u*r*rand(11,42)) for r in (1,1.54,2.82))
                add(x,at,y*rand(.32,1.2)*(1-np.exp(-1100*u)))
                at+=rand(.055,.36)
    save(name,x,.19 if name=='kitchen' else 0)
