"""Post-freeze perturbation study on the first 25 held-out images per class."""
import base64,json,os,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
data=json.loads(Path('results/features.json').read_text(encoding='utf8'))
samples=[]
for truth in ['fire','water','bolt','unknown']:
 samples.extend([r for r in data if r['split']=='test' and r['truth']==truth][:25])
results=[]
with sync_playwright() as pw, zipfile.ZipFile('tests/cache/rps.zip') as z:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page()
 p.add_init_script("window.requestAnimationFrame=()=>0")
 p.goto(Path('手势魔法师.html').absolute().as_uri())
 p.context.set_offline(True)
 p.evaluate("async()=>{window.net=new Detector('CPU','IMAGE');await net.ready}")
 for r in samples:
  src='data:image/jpeg;base64,'+base64.b64encode(z.read(r['name'])).decode()
  row=p.evaluate("""async src=>{
   const im=new Image();im.src=src;await im.decode();
   const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;
   const g=cv.getContext('2d'),out={};
   for(const [key,k,alpha] of [['normal',1,1],['dim',1,.30],['small',.45,1]]){
    g.fillStyle=key==='dim'?'black':'#888';g.fillRect(0,0,cv.width,cv.height);
    g.globalAlpha=alpha;
    g.drawImage(im,im.width*(1-k)/2,im.height*(1-k)/2,im.width*k,im.height*k);
    g.globalAlpha=1;
    const {hands,ms}=await net.detect(await createImageBitmap(cv),0);
    const h=hands.map(a=>handInfo(a,im.width,im.height)).sort((a,b)=>b.box[2]*b.box[3]-a.box[2]*a.box[3])[0];
    out[key]={pred:h?.pred||'miss',ms};
   }
   return out;
  }""",src)
  results.append(dict(name=r['name'],truth=r['truth'],**row))
  if len(results)%25==0:print(len(results),flush=True)
 b.close()
counts={k:{'correct':sum(r[k]['pred']==r['truth'] for r in results),'miss':sum(r[k]['pred']=='miss' for r in results)} for k in ['normal','dim','small']}
print(counts)
Path('results/conditions.json').write_text(json.dumps(dict(counts=counts,rows=results),indent=2),encoding='utf8')
