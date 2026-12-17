from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
out=Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1500,'height':900})
 p.context.set_offline(True)
 errors=[]
 p.on('pageerror',lambda x:errors.append(str(x)))
 for name,h in [('Fivefold-Fusion',''),('Fivefold-Spells','#base'),('Fivefold-Geometry','#geo')]:
  p.goto('about:blank')
  p.goto(Path(__file__).with_name('atlas.html').resolve().as_uri()+h)
  p.evaluate('document.fonts.ready')
  p.screenshot(path=str(out/(name+'.png')),full_page=True,timeout=60000)
  print(name,flush=True)
 assert not errors,errors
 b.close()
