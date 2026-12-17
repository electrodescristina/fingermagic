"""Run from project root. Requires playwright, chromium; fetch 6 public fixtures once."""
from pathlib import Path
from urllib.request import urlretrieve
from playwright.sync_api import sync_playwright
import os, json, base64, hashlib, statistics
out=Path('results')
cache=Path('tests/cache')
cache.mkdir(exist_ok=True)
sources={}
hashes={}
for name in ['fist','victory','pointing_up','thumb_up','left_hands','right_hands']:
 f=cache/(name+'.jpg')
 if not f.exists():urlretrieve('https://storage.googleapis.com/mediapipe-assets/'+f.name,f)
 sources[name]='data:image/jpeg;base64,'+base64.b64encode(f.read_bytes()).decode()
 hashes[name]=hashlib.sha256(f.read_bytes()).hexdigest()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 page=browser.new_page()
 page.add_init_script("window.requestAnimationFrame=()=>0")
 page.on('pageerror',lambda m:print(m))
 page.goto(Path('手势魔法师.html').absolute().as_uri())
 page.context.set_offline(True)
 res=page.evaluate(Path('tests/sequence.js').read_text(encoding='utf8'),sources)
 res.update(browser=browser.version,sha256=hashes)
 browser.close()
# Exhaustive one-to-one assignment at IoU >= 0.50. Count ID switches vs last matched.
def iou(a,b):
 x,y,w,h=a
 u,v,c,d=b
 inter=max(0,min(x+w/2,u+c/2)-max(x-w/2,u-c/2))*max(0,min(y+h/2,v+d/2)-max(y-h/2,v-d/2))
 return inter/(w*h+c*d-inter)
def match(g,p):
 if not g:return []
 cand=[match(g[1:],p)]
 for j,pred in enumerate(p):
  s=iou(g[0]['box'],pred['box'])
  if s>=.5:cand.append([(g[0]['role'],pred['id'],s)]+match(g[1:],p[:j]+p[j+1:]))
 return max(cand,key=lambda q:(len(q),sum(z[2] for z in q)))
fn=fp=ids=total=0
last={};overlap=[]
for frame in res['frames']:
 gt,pred=frame['gt'],frame['pred']
 pairs=match(gt,pred);frame['matches']=pairs
 fn+=len(gt)-len(pairs);fp+=len(pred)-len(pairs);total+=len(gt)
 for role,i,s in pairs:
  if last.get(role,i)!=i:ids+=1
  last[role]=i;overlap.append(s)
ms=[a['ms'] for a in res['frames'][1:]]
res['metrics']=dict(GT=total,FN=fn,FP=fp,IDSW=ids,MOTA=1-(fn+fp+ids)/total,meanIoU=statistics.mean(overlap) if overlap else None,medianMs=statistics.median(ms),p95Ms=sorted(ms)[int(.95*len(ms))])
print(res['metrics'])
print([(a['name'],a['truth'],a['base'],a['pred']) for a in res['static']])
(out/'model.json').write_text(json.dumps(res,indent=2),encoding='utf8')
