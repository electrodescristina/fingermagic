"""Exercise the built page with real Web Audio output, without trusting its icon."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
source = Path(__file__).resolve().parents[1] / 'Astra-09.2.html'
with sync_playwright() as pw:
 for policy in ['no-user-gesture-required','document-user-activation-required']:
  browser = pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-gpu','--disable-features=MediaEngagementBypassAutoplayPolicies,PreloadMediaEngagementData','--autoplay-policy='+policy])
  for first in (['auto'] if policy.startswith('no-') else ['sound','canvas','camera','touch','m']):
   page = browser.new_page(viewport={'width':390,'height':844} if first=='touch' else {'width':1100,'height':690},has_touch=first=='touch',reduced_motion='reduce' if first=='m' else 'no-preference')
   page.set_default_timeout(30000)
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.route('**/*',lambda r:r.fulfill(path=source,content_type='text/html') if r.request.resource_type=='document' else r.abort())
   page.add_init_script("""localStorage.setItem('astra.8.settings',JSON.stringify({quiet:true,real:true,smoothing:64}));
   localStorage.setItem('astra.8.guidance',JSON.stringify({enabled:false,taught:true,draws:8}));
   navigator.mediaDevices.getUserMedia=async()=>{
    const c=document.createElement('canvas');c.width=640;c.height=360;
    const g=c.getContext('2d');g.fillStyle='#00ff00';
    const draw=()=>g.fillRect(0,0,640,360);draw();setInterval(draw,80);return c.captureStream(12)
   };
   addEventListener('load',()=>{
    const check=setInterval(()=>{
     if(!ready)return;
     clearInterval(check);
     window.testNode=sound.ctx.createAnalyser();sound.out.connect(testNode);
     window.level=()=>{const data=new Float32Array(testNode.fftSize);testNode.getFloatTimeDomainData(data);return Math.max(...data.map(Math.abs))};
     setTimeout(()=>console.log('initial',sound.ctx.state,sound.on,!!sound.started,level()>.0001,navigator.userActivation.hasBeenActive,$('sound').getAttribute('aria-pressed'),$('sound').dataset.audio,rite.step,rite.last?.[0]?.alpha>.12,config.real,$('sound').querySelector('use').getAttribute('href'),demoMode),950);
    },50)
   })""")
   # Observe the initial state without evaluate(), which could grant activation.
   with page.expect_console_message(predicate=lambda m:m.text.startswith('initial ')) as observed:
    page.goto('https://synthetic.test/play')
   state=observed.value.text
   print(first,state,flush=True)
   if os.getenv('CAPTURE') and first in ('touch','sound'):
    page.screenshot(path=str(Path(os.environ['CAPTURE'])/(first+'.jpg')),quality=83)
   if first=='auto':
    assert state=='initial running true true true false true playing invite true false #soundI false'
   else:
    assert state=='initial suspended true false false false false waiting invite true false #soundI false'
    if first=='canvas':page.mouse.click(531,356)
    elif first=='touch':page.touchscreen.tap(195,370)
    elif first=='m':page.keyboard.press('m')
    else:page.click('#'+first)
   page.wait_for_function("sound.ctx.state==='running' && sound.started && level()>.002 && $('sound').getAttribute('aria-pressed')==='true'")
   assert page.evaluate("sound.on && sound.ready && config.smoothing===64")
   if first=='camera':
    page.wait_for_function("cam.live && rite.step==='lift' && $('mirror').getContext('2d').getImageData(20,70,1,1).data[1]>160")
    # A solid green source must be visible only in the preview before opt-in.
    page.evaluate("""window.greens=()=>{const d=g.getImageData(380,280,120,120).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+1]-d[i]>90&&d[i+1]-d[i+2]>90)n++;return n}""")
    assert page.evaluate("!config.real && greens()<10 && getComputedStyle($('video')).display==='none'")
    page.click('#setup');assert not page.is_checked('#opt-real')
    page.check('#opt-real');page.click('#close')
    page.wait_for_function("config.real && greens()>13000")
    assert page.evaluate("!JSON.parse(localStorage.getItem('astra.8.settings')).real")
    page.click('#camera');page.wait_for_function("!cam.live && !config.real && greens()<10")
    page.click('#camera');page.wait_for_function("cam.live && rite.step==='lift' && !config.real && greens()<10")
    page.click('#camera')
    print('PASS synthetic green stream, real detector, preview only, opt-in, stop, reopen with sky',flush=True)
   else:
    assert page.evaluate("!cam.live && !demoMode && !manual && rite.step==='invite'")
   page.keyboard.press('m')
   page.wait_for_function("!sound.on && sound.out.gain.value<.0001 && level()<.0002")
   page.click('#help');page.click('#close')
   assert page.evaluate("!sound.on && $('sound').querySelector('use').getAttribute('href')==='#muteI' && $('sound').dataset.audio==='muted' && level()<.0002")
   page.click('#sound')
   page.wait_for_function("sound.on && level()>.0001 && $('sound').dataset.audio==='playing'")
   assert not errors,errors
   print('PASS',first,'audio signal, deliberate mute retained and one-click resume',flush=True)
   page.close()
  browser.close()
