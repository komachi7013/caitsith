"""Create a separate GLB candidate without rewriting the source model."""
import argparse
import os
from pathlib import Path
import subprocess
import tempfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("input", type=Path)
parser.add_argument("output", type=Path)
parser.add_argument("--size", type=int, default=2048)
parser.add_argument("--ktx2", action="store_true", help="requires KTX2Loader at runtime")
args = parser.parse_args()
if args.size < 1 or any(p.suffix.lower() != ".glb" for p in (args.input, args.output)):
    parser.error("Expected GLB paths and a positive texture limit.")
if not args.input.is_file() or args.output.exists():
    parser.error("Input must exist, output must be new.")
args.output.parent.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory(dir=args.output.parent) as tmp:
    resized = Path(tmp) / "resized.glb"
    result = Path(tmp) / "candidate.glb"
    subprocess.run(["gltf-transform", "resize", args.input, resized, "--width",
                    str(args.size), "--height", str(args.size)], check=True)
    if args.ktx2:
        subprocess.run(["gltf-transform", "uastc", resized, result], check=True)
    else:
        # Keep named materials and rig resources distinct for game scripts.
        subprocess.run(["gltf-transform", "dedup", resized, result, "--materials",
                        "false", "--meshes", "false", "--skins", "false"], check=True)
    if result.stat().st_size > 25 * 1024**2:
        parser.error("Above the 25 MiB deployment limit. Reduce --size or split the model.")
    os.link(result, args.output)
print(args.output, args.output.stat().st_size, "bytes")
