from pathlib import Path
import base64,gzip,json,sys
src=Path(__file__).resolve().parent
base=src.parents[1]
out=Path(sys.argv[1] if len(sys.argv)>1 else 'dist')
out.mkdir(exist_ok=True,parents=True)
def read(p):return p.read_text(encoding='utf-8')
def pack(name):return base64.b64encode(gzip.compress((base/'assets'/name).read_bytes(),6,mtime=0)).decode()
assets={k:pack(n) for k,n in zip(['lib','loader','wasm','model'],['vision_bundle.cjs','vision_wasm_internal.js','vision_wasm_internal.wasm','hand_landmarker.task'])}
js='\n'.join(read(d/(n+'.js')) for d,files in [(base/'src',['vision','core']),(src,['geometry','magic','weave','input','practice','app'])] for n in files)
lic=read(base/'assets/来源与版本.txt')+'\n'+read(base/'assets/LICENSE.txt')
html=read(src/'studio.html').replace('/*CSS*/',read(src/'style.css')).replace('/*JS*/',js).replace('/*ASSETS*/',json.dumps(assets,separators=(',',':'))).replace('/*LICENSE*/',lic)
(out/'Fivefold.html').write_text(html,encoding='utf-8')
print(len(html.encode()))
