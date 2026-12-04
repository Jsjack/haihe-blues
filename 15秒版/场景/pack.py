"""Build a portable, offline player from the Three.js composition."""
import base64
import json
import re
import sys
from pathlib import Path

source = Path(__file__).resolve().parent
output = Path(sys.argv[1]) if len(sys.argv) > 1 else source.parent / "海河蓝调_15秒.html"

def image_uri(path):
    content = base64.b64encode(path.read_bytes()).decode("ascii")
    return "data:image/webp;base64," + content

def inline_script(match):
    name = match.group(1)
    code = (source / name).read_text(encoding="utf-8").replace("</script", "<\\/script")
    return "<script>\n/* " + name + " */\n" + code + "\n</script>"

images = {p.stem: image_uri(p) for p in sorted((source / "assets").glob("*.webp"))}
arcade = images.pop("arcade")
settings = "<script>window.HARBOR_STANDALONE=true;window.HARBOR_ASSETS=" + json.dumps(images, separators=(",", ":"))
settings += ";window.ARCADE_TEXTURE=" + json.dumps(arcade) + ";</script>\n  "
html = (source / "index.html").read_text(encoding="utf-8")
html = html.replace('<script src="assets/three.min.js">', settings + '<script src="assets/three.min.js">', 1)
html = re.sub(r'<script src="([^"]+)"></script>', inline_script, html)
output.write_text(html, encoding="utf-8")
