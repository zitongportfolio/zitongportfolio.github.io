"""List every file of the published site for the offline copy (offline.json).

The page downloads this list into the browser's offline cache when the portfolio runs as a
home-screen app (or is opened with ?offline), so it keeps working without a connection.
"""
import hashlib
import json
import sys
from pathlib import Path

SKIP_NAMES = {"offline.json", "sw.js", ".nojekyll"}
SKIP_SUFFIXES = {".txt", ".md", ".py"}


def main(root):
    root = Path(root)
    files = []
    for path in sorted(root.rglob("*")):
        if not path.is_file() or path.name in SKIP_NAMES or path.suffix.lower() in SKIP_SUFFIXES:
            continue
        if any(part.startswith(".") for part in path.relative_to(root).parts):
            continue
        rel = path.relative_to(root).as_posix()
        url = "/" + (rel[: -len("index.html")] if rel.endswith("index.html") else rel)
        data = path.read_bytes()
        files.append([url, len(data), hashlib.sha1(data).hexdigest()[:12]])
    version = hashlib.sha1(json.dumps(files).encode()).hexdigest()[:12]
    out = {"version": version, "bytes": sum(f[1] for f in files), "files": files}
    (root / "offline.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
    return out


if __name__ == "__main__":
    o = main(sys.argv[1])
    print(f"offline.json: {len(o['files'])} files, {o['bytes'] / 1e6:.1f} MB, version {o['version']}")
