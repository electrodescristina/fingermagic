"""Test the stop sequence from actual model outputs on two static fixture photographs."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,os
samples={k:'data:image/jpeg;base64,'+base64.b64encode(Path('tests/cache/'+k+'.jpg').read_bytes()).decode() for k in ['victory','pointing_up']}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page()
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.goto(Path('手势魔法师.html').absolute().as_uri())
 p.context.set_offline(True)
 print(p.evaluate("""async samples=>{
  const d=new Detector('CPU','IMAGE');await d.ready;
  const r=[];
  for(const [i,k] of ['victory','pointing_up'].entries()){
   const im=new Image();im.src=samples[k];await im.decode();
   const res=await d.detect(await createImageBitmap(im),0);
   const h=handInfo(res.hands[0],im.width,im.height);
   if(h.side!=='Right')throw Error('Unexpected hand '+h.side);
   h.id=1;const t=2000*i;
   $('holdPose').value=i?'point':'bolt';
   for(let j=0;j<12;j++)checkHold(h,t+100*j);
   if(paused!==(i===0))throw Error('Hold failed on '+k);
   checkHold(null,t+1700);
   r.push({photo:k,side:h.side,code:h.state,paused});
  }
  d.close();return r;
 }""",samples))
 b.close()
print('PASS static hand photos with simulated hold timestamps')
