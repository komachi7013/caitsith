"""Prefilter three CC0 panoramas for one linear, RGB square-root encoded atlas."""
from pathlib import Path
import json, os, subprocess
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1]
library = Path(os.getenv("CAITSITH_ASSET_DIR", "~/work/assets")).expanduser()
catalog = json.loads((root / "assets-manifest.json").read_text())
names = ["modern_evening_street", "lythwood_lounge", "meadow_2"]
decoder = """
import {readFileSync} from 'node:fs';
import {FloatType} from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
const h=new HDRLoader().setDataType(FloatType).parse(Uint8Array.from(readFileSync(process.argv[1])).buffer);
if(h.width!==1024 || h.height!==512) throw Error('Expected a 1K HDR');
process.stdout.write(Buffer.from(h.data.buffer));
"""
y,x = np.mgrid[0:128,0:256].astype('f')
lat, lon = np.pi*((y+.5)/128-.5), 2*np.pi*((x+.5)/256-.5)
N = np.stack([np.cos(lat)*np.cos(lon),np.sin(lat),np.cos(lat)*np.sin(lon)],-1)
T = np.stack([-np.sin(lon),0*x,np.cos(lon)],-1)
B = np.cross(N,T)

def convolve(img, roughness):
    # GGX half vectors for V=N, deterministic low-discrepancy quadrature.
    total = np.zeros_like(N)
    weight = 0
    count = 128 if roughness < .5 else 384
    for i in range(count):
        u = (i+.5)/count
        z = 2*(1-u)/(1+(roughness**4-1)*u)-1
        if z <= 0: break
        phi = i*2.39996323
        d = z*N+(1-z*z)**.5*(np.cos(phi)*T+np.sin(phi)*B)
        row = np.clip((.5-np.arcsin(np.clip(d[:,:,1],-1,1))/np.pi)*512,0,511).astype(int)
        col = ((.5+np.arctan2(d[:,:,2],d[:,:,0])/(2*np.pi))*1024).astype(int)%1024
        total += z*img[row,col]
        weight += z
    return total/weight

tiles=[]
for name in names:
    path = library/catalog[name+'-hdr']['path']
    raw = subprocess.check_output(['node','--input-type=module','-e',decoder,str(path)],cwd=root)
    rgb = np.frombuffer(raw,'<f4').reshape(512,1024,4)[:,:,:3]
    luma = rgb @ [0.2126,0.7152,0.0722]
    rgb = rgb*(.18/np.mean(luma*np.cos(np.pi*((np.arange(512)[:,None]+.5)/512-.5))))
    # Bound isolated bulbs and the solar disc, preserving their chromaticity.
    rgb /= 1+rgb.max(axis=2,keepdims=True)/14
    tiles.extend(convolve(rgb,r) for r in [.10,.32,.54,.76])
atlas = np.concatenate(tiles)
Image.fromarray(np.rint(255*np.sqrt(np.clip(atlas/9,0,1))).astype('uint8')).save(root/'street/maps/radiance.png')
