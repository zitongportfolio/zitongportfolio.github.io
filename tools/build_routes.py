"""Generate static entry documents from the current portfolio content."""
import json
import re
import sys
from pathlib import Path

root = Path(sys.argv[1])
html = (root / "index.html").read_text(encoding="utf-8")
content = json.loads(re.search(
    r'<script id="content" type="application/json">(.*?)</script>', html, re.S
)[1])
pages = {"home", "collections", "about", *(s["id"] for s in content["series"])}
locales = {code for code, _ in content["langs"]}
entries = pages - {"home"} | {
    f"{page}-{locale}" for page in pages for locale in locales - {"en"}
}
entry_html = html
if '<base href="/" data-portfolio-routes>' not in html:
    entry_html = html.replace("<head>", '<head>\n<base href="/" data-portfolio-routes>', 1)
(root / "index.html").write_text(entry_html, encoding="utf-8")
for slug in sorted(entries):
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", slug):
        raise ValueError(f"Invalid portfolio route: {slug}")
    directory = root / slug
    directory.mkdir(exist_ok=True)
    route_html = entry_html.replace(
        'property="og:url" content="https://zitongportfolio.github.io/"',
        f'property="og:url" content="https://zitongportfolio.github.io/{slug}/"',
    )
    (directory / "index.html").write_text(route_html, encoding="utf-8")

# The list of files for the offline copy is built from the finished site, entries included.
import build_offline  # noqa: E402

build_offline.main(root)
