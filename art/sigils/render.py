"""Export exact vector renderings offline using Chromium. Usage: python render.py OUT"""
from pathlib import Path
import os,sys,subprocess
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parent
dest=Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
subprocess.run(['node',str(base/'build.cjs'),str(dest)],check=True)
(dest/'PNG').mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1480,'height':900})
 page.context.set_offline(True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 for name,hashval in [('SigilAtlas',''),('SigilParts','#parts')]:
  page.goto('about:blank')
  page.goto((base/'plates.html').as_uri()+hashval)
  page.evaluate('document.fonts.ready')
  page.screenshot(path=str(dest/(name+'.png')),full_page=True,timeout=60000)
  print(name,flush=True)
 page.set_viewport_size({'width':1024,'height':1024})
 for f in sorted((dest/'SVG').glob('*.svg')):
  page.set_content('<style>body{margin:0}svg{display:block}</style>'+f.read_text(encoding='utf-8'))
  page.screenshot(path=str(dest/'PNG'/(f.stem+'.png')),omit_background=True,timeout=60000)
  print(f.stem,flush=True)
 assert not errors,errors
 b.close()
