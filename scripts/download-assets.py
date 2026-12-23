"""Fetch only requested source files into the shared, non-repository library."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

project = Path(__file__).resolve().parents[1]
library = Path(os.environ.get("CAITSITH_ASSET_DIR", "~/work/assets")).expanduser().resolve()
catalog = json.loads((project / "assets-manifest.json").read_text())


def check(file, entry):
    digest = hashlib.sha256()
    with file.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    if digest.hexdigest() != entry["sha256"]:
        raise SystemExit(f"SHA-256 mismatch: {entry['path']} (received {digest.hexdigest()})")


def fetch(entry, verify):
    target = (library / entry["path"]).resolve()
    if library not in target.parents or project in target.parents:
        raise SystemExit(f"Invalid external asset path: {target}")
    if target.exists():
        check(target, entry)
        print("Verified", target)
        return
    if verify:
        raise SystemExit(f"Missing: {target}")
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=target.parent) as temp:
        subprocess.run(["curl", "--proto", "=https", "--fail", "--location",
                        "--silent", "--show-error", "--retry", "2",
                        "--output", temp.name, entry["url"]], check=True)
        check(Path(temp.name), entry)
        os.link(temp.name, target)  # Never replace another project's file.
    print("Downloaded", target)


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("ids", nargs="*")
parser.add_argument("--verify", action="store_true", help="offline integrity check")
args = parser.parse_args()
if not args.ids:
    for name, asset in catalog.items():
        print(name, asset["license"], library / asset["path"])
for name in args.ids:
    if name not in catalog:
        parser.error(f"Unknown asset: {name}")
    fetch(catalog[name], args.verify)
