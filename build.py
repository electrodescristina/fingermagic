"""Build a fully local, single-file version. Python 3.9+, standard library."""
from pathlib import Path
import json, base64, gzip
base=Path(__file__).resolve().parent
def text(file):
    return (base/file).read_text(encoding='utf-8')
def pack(file):
    return base64.b64encode(gzip.compress((base/'assets'/file).read_bytes(),6,mtime=0)).decode()
assets={k:pack(f) for k,f in zip(['lib','loader','wasm','model'],['vision_bundle.cjs','vision_wasm_internal.js','vision_wasm_internal.wasm','hand_landmarker.task'])}
html=text('src/index.html').replace('/*STYLE*/',text('src/style.css')).replace('/*APP*/','\n'.join(text('src/'+n+'.js') for n in ['vision','core','art','lab','battle','app']))
html=html.replace('/*LICENSE*/',text('assets/来源与版本.txt')+'\n'+text('assets/LICENSE.txt'))
html=html.replace('/*ASSETS*/',json.dumps(assets,separators=(',',':')))
(base/'手势魔法师.html').write_text(html, encoding='utf-8')
print('Built',len(html.encode()),'bytes')
