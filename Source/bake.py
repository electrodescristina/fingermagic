from pathlib import Path
from playwright.sync_api import sync_playwright
import os,base64
src=Path(__file__).resolve().parent
dest=src/'assets'/'plates'
dest.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-gpu'])
 w=b.new_page()
 for f in ['input','sigil']:w.add_script_tag(path=src/(f+'.js'))
 for e in [1,0,2,3]:
  for k in range(4):
   for f in range(3 if k==1 and e<3 else 1):
    name=f'{e}{f}{k}.webp'
    res=w.evaluate('''([e,f,k])=>Sigils.get(e,f,k).toDataURL('image/webp',.943).split(',')[1]''',[e,f,k])
    (dest/name).write_bytes(base64.b64decode(res))
    print(name,len(res),flush=True)
 b.close()
