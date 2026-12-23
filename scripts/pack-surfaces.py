"""uv run --with pillow scripts/pack-surfaces.py. RGB data, no gamma conversion at runtime."""
from pathlib import Path
import hashlib, json, os
from PIL import Image, ImageStat

root = Path(__file__).resolve().parents[1]
catalog = json.loads((root / 'assets-manifest.json').read_text())
library = Path(os.environ.get("CAITSITH_ASSET_DIR", "~/work/assets")).expanduser()
for name, output, size in [
    ("asphalt_02", "aggregate", 1024), ("concrete_wall_004", "castwall", 1024),
    ("oak_veneer_01", "oakgrain", 768), ("rusty_metal_02", "oxidation", 768),
    ("grass_ground", "meadow", 1024), ("denim_fabric", "weave", 512),
]:
    channels = []
    for role in ("diffuse", "rough", "displacement"):
        source = catalog[f"{name}-{role}"]
        path = library / source["path"]
        assert hashlib.sha256(path.read_bytes()).hexdigest() == source["sha256"], path
        im = Image.open(path).convert("L").resize((size, size), Image.Resampling.LANCZOS)
        stats = ImageStat.Stat(im)
        # Preserve authored colours and mean reflectance. Store signed residuals around 128.
        gain = min(4, 38 / max(1, stats.stddev[0]))
        channels.append(im.point(lambda v: 128 + gain * (v - stats.mean[0])))
    dest = root / "street/maps" / (output + ".jpg")
    Image.merge("RGB", channels).save(dest, quality=87, subsampling=0, optimize=True)
    print(dest.name, dest.stat().st_size)
