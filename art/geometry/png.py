"""Batch rasterize the transparent SVGs directly in offline Chromium."""
from pathlib import Path
import os,sys,base64
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
(out/'PNG').mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page()
 p.context.set_offline(True)
 for i,src in enumerate(sorted((out/'SVG').glob('*.svg'))+sorted((out/'Geometry').glob('*.svg'))):
  png=p.evaluate("""async xml=>{
  const img=new Image();const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));img.src=url;
  await img.decode();const cv=document.createElement('canvas');cv.width=cv.height=1024;
  const ctx=cv.getContext('2d');ctx.drawImage(img,0,0);URL.revokeObjectURL(url);
  return cv.toDataURL().split(',')[1];
  }""",src.read_text(encoding='utf-8'))
  (out/'PNG'/(src.stem+'.png')).write_bytes(base64.b64decode(png))
  if i%10==0:print(i,src.name,flush=True)
 b.close()
