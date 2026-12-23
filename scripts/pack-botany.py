"""Prepare near-field foliage and a linear hair fibre tile. Run via uv run --with pillow."""
from pathlib import Path
import hashlib, json, os, shutil, subprocess, tempfile
from PIL import Image, ImageOps, ImageFilter, ImageChops

root = Path(__file__).resolve().parents[1]
library = Path(os.environ.get("CAITSITH_ASSET_DIR", "~/work/assets")).expanduser()
catalog = json.loads((root / 'assets-manifest.json').read_text())

def pack(src, nodes, out, size):
    # The catalogue glTF uses JPEG even for masked leaves. Restore the
    # separate opacity map before mip generation. Retain normal and ARM data.
    for key, entry in catalog.items():
        if key.startswith(src + '-'):
            data = (library / entry['path']).read_bytes()
            if hashlib.sha256(data).hexdigest() != entry['sha256']:
                raise ValueError(entry['path'])
    folder = library / "polyhaven" / src / "1k"
    doc = json.loads((folder / (src+'.gltf')).read_text())
    doc['scenes'][0]['nodes'] = nodes
    doc['materials'][-1].update(alphaMode='MASK',alphaCutoff=.39)
    with tempfile.TemporaryDirectory() as temp:
        base = Path(temp)
        (base/'textures').mkdir()
        shutil.copy(folder / doc['buffers'][0]['uri'], base)
        for ref in doc['images']:
            name = ref['uri']
            im = Image.open(folder / name).convert('RGB')
            if '_diff_' in name and '_pot_' not in name:
                im.putalpha(Image.open(folder/'textures/opacity.jpg').convert('L'))
                ref['mimeType'] = 'image/png'
                ref['uri'] = name[:-3] + 'png'
                im.resize((size,size),Image.Resampling.LANCZOS).save(base/ref['uri'])
            else:
                im.thumbnail((512,512))
                im.save(base/name, quality=88)
        (base/'plants.gltf').write_text(json.dumps(doc))
        dest=root/'journey'/(out+'.glb')
        subprocess.run(['gltf-transform','prune',base/'plants.gltf',base/'subset.glb'],check=True)
        subset=base/'subset.glb'
        if src=='dandelion_01':
            subprocess.run(['gltf-transform','simplify',subset,base/'reduced.glb','--ratio','0.23','--error','0.004'],check=True)
            subset=base/'reduced.glb'
        subprocess.run(['gltf-transform','tangents',subset,base/'ready.glb'],check=True)
        subprocess.run(['gltf-transform','validate',base/'ready.glb'],check=True,stdout=subprocess.DEVNULL)
        shutil.copyfile(base/'ready.glb', dest)

pack('fern_02',[2,3],'Ferns',768)
pack('grass_medium_01',[0,4],'Grasses',768)
pack('dandelion_01',[0,2],'Dandelions',768)
# Use the existing glazed pots and soil meshes in room 203.
pack('potted_plant_02',[1],'Houseplant',768)

# Sample the crown-to-fringe section of the CC0 MakeHuman bob02 atlas.
im=Image.open(root/'cast/source/bob02_diffuse.png').convert('RGBA')
im=im.crop(tuple(round(v*im.width) for v in (.054,.428,.371,.755))).resize((384,512))
luma=ImageOps.grayscale(im)
grain=ImageChops.subtract(luma,luma.filter(ImageFilter.GaussianBlur(4)),scale=.55,offset=128)
Image.merge('RGB',(grain,im.getchannel('A'),luma)).save(root/'cast/maps/locks.jpg',quality=94,subsampling=0)
