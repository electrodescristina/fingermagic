"""Extract keypoint features offline after one public dataset download. No images in output."""
from pathlib import Path
from urllib.request import urlretrieve
from playwright.sync_api import sync_playwright
import os, json, base64, hashlib, zipfile,random
cache=Path('tests/cache')
cache.mkdir(exist_ok=True)
file=cache/'rps.zip'
if not file.exists():urlretrieve('https://storage.googleapis.com/mediapipe-tasks/gesture_recognizer/rps_data_sample.zip',file)
assert hashlib.sha256(file.read_bytes()).hexdigest()=='869156b6e40854d508b016c0da22b7899f08d3cefb115c4de0d12a07b7a3afd6'
res=[]
with zipfile.ZipFile(file) as z, sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 page=browser.new_page()
 page.goto(Path('手势魔法师.html').absolute().as_uri())
 page.context.set_offline(True)
 page.evaluate("async()=>{window.net=new Detector('CPU','IMAGE');await net.ready}")
 rng=random.Random(20261217)
 for name,truth in [('paper','water'),('rock','fire'),('scissors','bolt'),('none','unknown')]:
  files=sorted(k for k in z.namelist() if '/'+name+'/' in k and k.endswith('.jpg'))
  rng.shuffle(files)
  for i,k in enumerate(files):
   data='data:image/jpeg;base64,'+base64.b64encode(z.read(k)).decode()
   row=page.evaluate("""async src=>{
    const im=new Image();im.src=src;await im.decode();
    const {hands,ms}=await net.detect(await createImageBitmap(im),0);
    const a=hands.map(h=>handInfo(h,im.width,im.height)).sort((p,q)=>q.box[2]*q.box[3]-p.box[2]*p.box[3])[0];
    if(!a)return {ms,n:0};
    const {base,bends,flat,thumb,reach}=a;
    return {ms,n:hands.length,base,bends,flat,thumb,reach};
   }""",data)
   res.append(dict(name=k,split='dev' if i<len(files)//5 else 'test',truth=truth,**row))
   if (i+1)%25==0:print(name,i+1,flush=True)
  Path('results/features.json').write_text(json.dumps(res,indent=1),encoding='utf8')
 browser.close()
