"""Menu-only regression tests. Simulated observations use the shipped UI, ink filter and button positions."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
source=Path(__file__).resolve().parents[1]/'Astra-09.2.html'
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-gpu'])
 p=browser.new_page()
 p.context.set_offline(True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(source.as_uri());p.wait_for_function('ready')
 p.evaluate("""()=>{
  window.fakeSetup=(mode)=>{
   if(run)setMode(false);
   leaveRite();clearStage();resetInput();cam.live=true;
   config.single=mode==='single';config.swap=mode==='swap';config.real=false;
   config.sensitivity=mode==='single'?0:mode==='swap'?100:50;
   syncCameraUI();choose(0,'silent');enterRite('trace');
   complete(pathPreset(2,150,W*.42,H*.55),0,'camera');
   time+=3.1;render();paintRite();
   window.testTime=performance.now()
  };
  window.feed=(id,dist,frames=1,tid=1)=>{
   let b=$(id||'ways').getBoundingClientRect();
   const tip={x:(config.single?.5:.31)+((b.left+b.width/2)/W-.5)/(config.single?1.12:1.42),
       y:.10+((b.top+b.height/2)/H-.10)/1.62};
   const h={id:tid,tip,pinch:dist};
   const roles=config.single?{pen:h}:config.swap?{select:h,pen:null}:{pen:h,select:null};
   for(let j=0;j<frames;j++){
    if(rite.step!=='welcome')return;
    chooseByHand(dist==null?null:menuHand(roles),testTime+=43)
   }
  }
 }""")
 for width,height,mode in [(1120,720,'normal'),(390,844,'swap'),(800,390,'single'),(360,640,'normal')]:
  p.set_viewport_size({'width':width,'height':height});p.wait_for_timeout(220)
  p.evaluate('mode=>fakeSetup(mode)',mode)
  assert p.evaluate("""()=>{
   feed('trialWay',.15,9);if(choice.focus||rite.step!=='welcome')return false;
   feed('',.9,8);feed('',.1,8);if(rite.step!=='welcome'||choice.focus)return false;
   feed('exploreWay',.9,10);feed('exploreWay',.16,2);feed('exploreWay',.94,8);
   if(!choice.focus||rite.step!=='welcome'||choice.press)return false;
   feed('exploreWay',.12,1);feed('exploreWay',null,3);feed('exploreWay',.13,9);
   if(choice.focus||rite.step!=='welcome'||!wayStar.hidden)return false;
   feed('exploreWay',.89,12);feed('trialWay',.15,12,9);
   if(choice.focus||rite.step!=='welcome')return false;
   feed('exploreWay',.88,10);feed('trialWay',.91,19);
   return choice.focus==='trialWay'&&wayStar.classList.contains('locked')&&pen.state==='idle'
  }""")
  p.wait_for_timeout(1750)
  if os.getenv('CAPTURE'):p.screenshot(path=str(Path(os.environ['CAPTURE'])/('menu'+str(width)+'.jpg')),quality=89)
  assert p.evaluate("""()=>{
   const b=$('trialWay').getBoundingClientRect(),c=$('wayStar').getBoundingClientRect();
   if(c.y>b.top||b.right>W||b.bottom>H||$('exploreWay').getBoundingClientRect().left<0)return false;
   const n=events.filter(e=>e.event==='menu-pinch').length;
   feed('exploreWay',.14,9);
   return run?.level===0&&pen.state==='idle'&&needsOpen&&wayStar.hidden&&events.filter(e=>e.event==='menu-pinch').length===n+1
  }""")
  print('PASS',width,height,mode,'unarmed / between buttons / brief pinch / hand loss / ID change / retarget / confirmation',flush=True)
 p.set_viewport_size({'width':1120,'height':720})
 for id in ('exploreWay','trialWay'):
  p.evaluate("fakeSetup('normal')");p.click('#'+id)
  assert p.evaluate("rite.step==='elements'&&!run" if id=='exploreWay' else "run?.level===0&&!rite.step")
 assert not errors,errors
 print('PASS direct pointer selection for both menu items',flush=True)
 browser.close()
