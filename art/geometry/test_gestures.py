"""Validate mapped poses on locally cached MediaPipe fixtures, including a negative example."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,base64
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page();p.context.set_offline(True);p.goto(Path(sys.argv[1]).absolute().as_uri())
 p.evaluate("async()=>{window.model=new Detector('CPU','IMAGE');await model.ready}")
 for name,target in [('fist',4),('victory',1),('pointing_up',3),('thumb_up',-1),('left_hands',0),('right_hands',0)]:
  data=base64.b64encode((Path(sys.argv[2])/(name+'.jpg')).read_bytes()).decode()
  result=p.evaluate("""async url=>{
   const img=new Image();img.src=url;await img.decode();
   const res=await model.detect(await createImageBitmap(img),1);
   return res.hands.map(h=>elementPose(handInfo(h,img.width,img.height)));
  }""",'data:image/jpeg;base64,'+data)
  print(name,'expected',target,'observed',result,flush=True)
  assert len(result)==(2 if name.endswith('hands') else 1) and all(k==target for k in result)
 print('PASS fixed photo checks for light, grass, fire, earth and thumbs-up rejection. No water photo.',flush=True)
 b.close()
