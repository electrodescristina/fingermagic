"""Offline browser integration. Synthetic inputs, no physical camera required."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1366,'height':854})
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(Path('手势魔法师.html').absolute().as_uri())
    page.context.set_offline(True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def js(q):return page.evaluate(q)
    js("""()=>{
      window.assertOK=(v,msg)=>{if(!v)throw Error(msg)};
      window.draw=(pts,element='fire')=>{
       el=element;
       const result=recognize(pts,Math.min(view.width,view.height),3);
       cast({...result,points:pts,lock:el});
      };
      window.stroke=(x,y,len,vertical=false)=>Array.from({length:24},(_,i)=>({x:x+(vertical?0:(i/23-.5)*len),y:y+(vertical?(i/23-.5)*len:0),t:i*40}));
      window.circleAt=(x,y,r)=>Array.from({length:33},(_,i)=>({x:x+r*Math.cos(i*Math.PI/16),y:y+r*Math.sin(i*Math.PI/16),t:i*30}));
      draw(stroke(194,370,360));draw(stroke(290,355,210,true),'water');draw(circleAt(1000,356,190),'bolt');
      assertOK(formations.length===3,'3 marks');
      assertOK(formations[0].r===180&&formations[0].x===194&&formations[0].y===370,'size/location');
      assertOK(formations[1].r===105&&formations[2].r===190,'scale');
      assertOK(events.some(e=>e.type==='resonate'),'overlap');
      draw(stroke(410,660,310).reverse());
      assertOK(formations[3].spin===-1,'direction');
      $('thread').checked=true;draw(stroke(417,400,411).map((a,i)=>({...a,y:a.y+103*Math.sin(i*.4)})),'water');
      assertOK(formations[4].shape&&formations[4].glyph==='free','custom');
      $('petal').value=13;$('petal').onchange();assertOK(formations[4].n===13&&formations[0].n===8,'reshape last');
      animate(700);animate(790);
      window.vSign={id:1,pred:'bolt',state:'1100',pinch:1};
      for(let t=0;t<=1000;t+=50)checkHold(vSign,t);
      assertOK(paused,'V pause');const prev=clock;animate(900);assertOK(prev===clock,'freeze time');
      for(let t=1050;t<2000;t+=50)checkHold(vSign,t);
      assertOK(paused,'debounce');checkHold(null,2500);
      for(let t=2600;t<=3400;t+=100)checkHold(vSign,t);
      assertOK(!paused,'resume');
      $('holdAction').value='undo';checkHold(null,4000);
      for(let t=4050;t<=5000;t+=50)checkHold(vSign,t);
      assertOK(formations.length===4,'undo');
      for(let i=0;i<12;i++)draw(stroke(520,400+i*10,380));
      assertOK(formations.length===12,'cap');editBoard('clear');assertOK(!formations.length,'clear');
      go('lab');draw(stroke(610,480,300).map((a,i)=>({...a,y:a.y+122*Math.sin(i*.4)})));
      assertOK(!labMarks.length,'lab rejects unknown');
    }""")
    print('PASS stroke size, position, multiple, resonance, spin, free weave, resize, pause/hold, undo, cap, reset, strict lab',flush=True)
    js("""()=>{
      go('studio');assertOK(!$('fight'),'no battle');
      clock=2;draw(stroke(400,400,330));clock=5;draw(stroke(400,400,310),'water');
      clock=9;renderMarks(1400,1000);
      assertOK(opacity(formations[0])===.5&&opacity(formations[1])===1,'fade');
      clock=10;renderMarks(1400,1000);assertOK(formations.length===1&&formations[0].el==='water','expiry');
      $('life').value=0;draw(stroke(250,300,305));clock=200;renderMarks(1400,1000);
      assertOK(formations.length===1&&formations[0].el==='fire','permanent');
      editBoard('clear');$('fixed').checked=true;live=true;cameraUI();choose('water');
      assertOK(fixedMode()&&el==='water','single hand');
      $('swap').checked=true;assertOK(penName()==='左侧手','left pen');
      $('calibrate').click();
      const anchor=calibration.start;
      for(let i=0;i<=60;i++)sampleCalibration({pinch:i<30?.96:.26},anchor+100*i);
      assertOK(!calibration&&config().pinch===.4&&caster.options.pinch===.4,'calibration');
      $('calibrate').click();sampleCalibration(null,calibration.start+6100);
      assertOK(config().pinch===.4,'invalid samples keep prior threshold');
      $('swap').checked=false;$('swap').onchange();
      assertOK(config().pinch===.32,'reset calibration on hand change');
      go('lab');assertOK(!fixedMode(),'lab dual hand');live=false;go('studio');
    }""")
    print('PASS independent fading, persistence, fixed element, left pen, calibration and lab isolation')
    for w,h in [(1366,768),(1024,768),(390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        assert js('document.body.scrollWidth<=innerWidth+1'),(w,js('document.body.scrollWidth'))
    assert not errors,errors
    print('PASS desktop & narrow viewports')
    b.close()
