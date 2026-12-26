#!/usr/bin/env python3
"""Bundle template.html + styles.css + data.js + app.js + cover-anime.jpg into a single self-contained index.html."""
import base64
from pathlib import Path

root = Path(__file__).resolve().parent
html = (root / "template.html").read_text(encoding="utf-8")
css = (root / "styles.css").read_text(encoding="utf-8")
data_js = (root / "data.js").read_text(encoding="utf-8")
i18n_js = (root / "i18n_packs.js").read_text(encoding="utf-8")
app_js = (root / "app.js").read_text(encoding="utf-8")
img_b64 = base64.b64encode((root / "assets" / "cover-anime.jpg").read_bytes()).decode("ascii")

html = html.replace(
    '  <link rel="stylesheet" href="styles.css" />',
    f"  <style>\n{css}\n  </style>",
)
html = html.replace(
    'src="assets/cover-anime.png"',
    f'src="data:image/jpeg;base64,{img_b64}"',
)
html = html.replace(
    '  <script src="data.js"></script>\n  <script src="i18n_packs.js"></script>\n  <script src="app.js"></script>',
    f"  <script>\n{data_js}\n{i18n_js}\n{app_js}\n  </script>",
)

out = root / "index.html"
out.write_text(html, encoding="utf-8")
print(f"BUNDLED_OK: {out} ({out.stat().st_size} bytes)")
