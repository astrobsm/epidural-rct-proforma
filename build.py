#!/usr/bin/env python3
"""Build index.html (PWA) and EpiduralRCT_Offline.html (single file) from src/."""
import base64, pathlib
root = pathlib.Path(__file__).parent
app = (root/'src/app.html').read_text()
app = app.replace('/*@@STATS@@*/', (root/'src/stats.js').read_text())
app = app.replace('/*@@RECOVER@@*/', (root/'src/recover.js').read_text())
app = app.replace('/*@@ANALYSIS@@*/', (root/'src/analysis.js').read_text())
assert '@@' not in app
(root/'index.html').write_text(app)
ic = 'data:image/png;base64,' + base64.b64encode((root/'icon-192.png').read_bytes()).decode()
off = app.replace('<link rel="manifest" href="manifest.webmanifest">\n', '').replace('href="icon-192.png"', f'href="{ic}"').replace('href="icon-180.png"', f'href="{ic}"')
off = off.replace("if('serviceWorker'in navigator&&location.protocol!=='file:')", "if(false)")
(root/'EpiduralRCT_Offline.html').write_text(off)
print('built', len(app), len(off))
