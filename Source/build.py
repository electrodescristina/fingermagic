"""Build a single-file offline experience. Requires Python 3.9+."""
from pathlib import Path
from base64 import b64encode
import gzip,json,re,sys
src=Path(__file__).resolve().parent
assets=src/'assets'
def inline(p):return b64encode(p.read_bytes()).decode()
def read(f):return (src/f).read_text(encoding='utf-8')
def compact(f):return b64encode(gzip.compress((assets/f).read_bytes(),compresslevel=6,mtime=0)).decode()
bundle=dict(zip(['lib','loader','wasm','model'],map(compact,['vision_bundle.cjs','vision_wasm_internal.js','vision_wasm_internal.wasm','hand_landmarker.task'])))
layers={p.stem:inline(p) for p in sorted((assets/'plates').glob('*.webp'))}
assert len(layers)==22
items={'STYLE':read('style.css').replace('FONT_DATA',inline(assets/'ink.woff')),'SKY':inline(assets/'sky.png'),'LICENSE':read('assets/OFL.txt')+'\n'+read('assets/来源与版本.txt')+'\n'+read('assets/LICENSE.txt'),'PLATES':json.dumps(layers),'BUNDLE':json.dumps(bundle),'APP':'\n'.join(read(n+'.js') for n in ['vision','input','sigil','audio','scene','main','camera','explore','rite','studio','unfold','rotor','projection','resonance','orbit','mentor','panel'])}
output=Path(sys.argv[1]) if len(sys.argv)>1 else src.parent/'Astra-09.2.html'
output.write_text(re.sub(r'/\*(\w+)\*/',lambda m:items[m[1]],read('index.html')),encoding='utf-8')
print(output.name, output.stat().st_size)
