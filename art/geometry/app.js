(()=>{
'use strict';
const M=Magic,G=Geo,W=Weave,$=id=>document.getElementById(id),board=$('view'),ctx=board.getContext('2d'),video=document.querySelector('video');
const ritual=new M.Ritual(),demo=[{el:2,form:1},{el:1,form:1}],events=[];
let mode='mix',el=2,example=true,live=false,loading=false,paused=false,clock=0,history=[],undoInk=[],drawing=false,locked=0,serial=0;
let geo=G.preset(8),phase=0,showTime=0,replay=null,notice=0,timer,activePick,filter=1;
let stream,detector,tracker,tracked={},fists=new TwoFists(),votes=[],handLast=0,lastLive=0,token=0,ready=false;
const cameraInput=document.createElement('canvas'),bg=cameraInput.getContext('2d',{alpha:false});
const caster=new Casting(event,{pinch:.34,win:3});
function log(type,detail={}){
 events.push({time:new Date().toISOString(),type,detail});
 if(events.length>3000)events.shift();
}
function text(id,s){if($(id).textContent!==s)$(id).textContent=s}
function toast(s){text('toast',s);$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2300)}
function download(name,content,mime){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:mime}));a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
function btn(host,html,title,action){
 const b=document.createElement('button');b.innerHTML=html;b.title=title;b.setAttribute('aria-label',title);b.onclick=action;$(host).append(b);return b;
}
function chosen(host,i){
 [...$(host).children].forEach((b,j)=>{b.classList.toggle('on',j===i);b.setAttribute('aria-pressed',j===i)});
}
function icon(paths){
 return '<svg width="32" height="32" viewBox="-20 -20 40 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'+paths.map(p=>'<polyline points="'+p.map(a=>a.join(',')).join(' ')+'"/>').join('')+'</svg>';
}
function firstCenter(){return {x:.5,y:.47,s:.58}}
function toggle(){
 if(mode!=='mix'||$('help').open||$('detail').open)return;
 if(paused)setPause(false);
 if(ritual.active){
  if(drawing||caster.state==='drawing'){toast('请先松开画笔');return}
  const s=ritual.seal();
  if(s){
   history.push({...s,start:clock,id:++serial});
   if(history.length>6)history.shift();
   log('seal',s);
  }else log('closeEmpty');
 }else{ritual.open();log('open')}
 example=false;caster.reset();sync();
}
function add(e,form,center=firstCenter()){
 if(!ritual.active)toggle();
 if(paused)setPause(false);
 const message=ritual.add(e,form,center);
 if(message){toast(message);log('reject',{message,e,form});return}
 example=false;showTime=clock;log('add',{e,form,center:ritual.center,skill:M.resolve(ritual.spells).title});sync();
}
function cancelInk(){drawing=false;undoInk=[];caster.reset()}
function undo(){
 cancelInk();
 if(ritual.active)ritual.undo();else history.pop();
 example=false;log('undo');sync();
}
function load(ss){
 switchMode('mix');cancelInk();history=[];ritual.clear();ritual.open();example=false;
 for(const s of ss)ritual.add(s.el,s.form,firstCenter());
 el=ss.at(-1).el;showTime=clock;log('load',{ss});sync();
}
function select(i){
 if(i===el||i<0||i>4)return;
 el=i;log('element',{el});sync();
}
function current(){
 if(mode==='geo')return null;
 if(ritual.active)return M.resolve(ritual.spells);
 if(example)return M.resolve(demo);
 return history.at(-1)||null;
}
function sync(){
 const geoMode=mode==='geo',s=current();
 document.body.style.setProperty('--tone',geoMode?G.palette[geo.hue][3]:M.colors[el][2]);
 if(geoMode){
  const info=G.schemes[geo.index];
  text('title',info[0]);text('desc',info[2]);text('status','G0'+(geo.index+1)+'　'+info[1]);text('readout','拖动「变形」改变线条走向，或播放一次完整的展开过程。');
  return;
 }
 chosen('elements',el);
 $('slots').innerHTML=Array.from({length:3},(_,i)=>{
  const part=ritual.spells[i];
  return part?'<div class="has" style="--color:'+M.colors[part.el][2]+'"><b>'+M.elements[part.el]+' · '+M.book[part.el][part.form]+'</b><small>'+M.kinds[part.form]+'</small></div>':'<div>'+(i===0?'主阵':'叠加 '+i)+'</div>';
 }).join('');
 text('seal',ritual.active?(ritual.spells.length?'封阵释放':'关闭空阵'):'开阵');
 $('undo').disabled=ritual.active?!ritual.spells.length:!history.length;
 text('tip',!ritual.active?'双拳靠拢保持半秒开阵，或按空格。':ritual.spells.length===3?'三种元素已齐，再次双拳靠拢封阵。':ritual.spells.length?'换一种元素继续画，或再次双拳靠拢封阵。':'第一笔决定位置、大小和用途。');
 text('poseHelp',M.elements[el]+'系手势　·　'+M.poses[el]);
 [...$('spells').children].forEach((b,i)=>b.querySelector('b').textContent=M.book[el][i]);
 text('result',s?(example?'示例　':ritual.active?'预览　':'已释放　')+s.title+'　·　'+M.kinds[s.kind]+' '+s.seconds+' 秒':'等待第一笔');
 text('effect',s?s.text:'一笔直线攻击，画圆辅助，一笔五角星改变天气。');
 text('title',s?s.title:ritual.active?'阵门已开':'待开阵');
 text('desc',s?s.source:ritual.active?'画一笔，或点右侧技能试放':'试试把水系润泽与草系徒长画进同一个阵');
 text('status',example?'融合示例':ritual.active?'绘阵中　'+ritual.spells.length+' / 3':s?'已封阵':'待开阵');
 text('cam',loading?'取消启动':live?'关闭摄像头':'开启摄像头');
 if(!live)text('readout','鼠标拖画或点击技能。图鉴里可以直接载入配方。');
}
M.elements.forEach((n,i)=>{
 const b=btn('elements',icon(W.icon(i))+n,n+' · '+M.poses[i],()=>select(i));
 b.style.setProperty('--tone',M.colors[i][2]);
});
const glyphIcons=['<path d="M5 30L31 6"/>','<circle cx="18" cy="18" r="13"/>','<path d="M18 2L28 31 3 13 33 13 8 31Z"/>'];
M.kinds.forEach((n,i)=>btn('spells','<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round">'+glyphIcons[i]+'</svg><b></b><small>'+n+' · '+M.shapes[i]+'</small>',M.shapes[i]+n,()=>add(el,i)));
$('seal').onclick=toggle;$('undo').onclick=undo;$('example').onclick=()=>load(demo);
$('clear').onclick=()=>{cancelInk();ritual.clear();example=false;history=[];sync();log('clear')};
$('how').onclick=()=>{cancelInk();$('help').showModal()};
$('logs').onclick=()=>download('GestureMage-events.json',JSON.stringify(events,null,2),'application/json');
function finish(points,e,why){
 const h=Math.min(board.width,board.height),shape=readShape(points,h),b=points.length?bounds(points):null;
 log('stroke',{e,shape,why,points,box:b});
 if(shape<0||!b){toast('请画大一些，圆和五角星尽量闭合');return}
 add(e,shape,{x:b.x/board.width,y:b.y/board.height,s:b.size/h});
}
function pointer(e){
 const b=board.getBoundingClientRect();
 return {x:(e.clientX-b.left)*board.width/b.width,y:(e.clientY-b.top)*board.height/b.height,t:performance.now()};
}
board.onpointerdown=e=>{
 if(mode!=='mix'||live||!e.isPrimary||e.button!==0)return;
 if(!ritual.active){toast('先按空格或点「开阵」');return}
 board.setPointerCapture(e.pointerId);locked=el;drawing=true;undoInk=[pointer(e)];
};
board.onpointermove=e=>{if(drawing&&e.isPrimary&&undoInk.length<1200)undoInk.push(pointer(e))};
board.onpointerup=e=>{
 if(!drawing||!e.isPrimary)return;
 drawing=false;undoInk.push(pointer(e));finish(undoInk,locked,'mouse');undoInk=[];
};
board.onpointercancel=cancelInk;
document.addEventListener('keydown',e=>{
 if(mode!=='mix'||e.repeat||document.querySelector('dialog[open]')||/INPUT|SELECT/.test(e.target.tagName))return;
 if(e.code==='Space'){e.preventDefault();toggle()}
 if(e.code==='KeyZ')undo();
 if(/^[1-5]$/.test(e.key))select(+e.key-1);
});
function event(type,d){
 log(type,type==='finish'?{lock:d.lock,end:d.endReason,recoveries:d.recovered}:d);
 if(type==='finish')finish(d.points,Number(d.lock),d.endReason);
 if(type==='cancel')toast(d.reason);
}
function stop(){
 token++;live=loading=false;detector?.close();detector=null;stream?.getTracks().forEach(x=>x.stop());stream=null;
 video.srcObject=null;tracked={};votes=[];cancelInk();sync();log('cameraOff');
}
function processHands(raw,t){
 tracked=raw;const a=raw.Left,b=raw.Right;
 if(document.querySelector('dialog[open]')){fists=new TwoFists();return}
 if(fists.step(a,b,t)){
  cancelInk();toggle();tracker=new Tracker();votes=[];ready=false;log('cross');return;
 }
 $('hold').style.width=(fists.ratio*100)+'%';
 if(together(a,b)||fists.latch){
  text('readout',fists.latch?'已触发，请分开双手并张开手掌':'保持双拳靠拢，等待触发');return;
 }
 if(!ready&&b?.pinch>.56)ready=true;
 if(!ritual.active){text('readout','双拳靠拢并保持约半秒，或点「开阵」');return}
 if(caster.state!=='drawing'&&$('handMode').checked){
  const i=elementPose(a);
  votes.push(i);votes=votes.slice(-5);
  if(i>=0&&votes.filter(v=>v===i).length>=3&&t-handLast>250){select(i);handLast=t}
 }
 if(ready)caster.step(raw,t,Math.min(board.width,board.height),String(el));
 const msg=caster.missing?'等待接回画笔':caster.release?'确认收笔':caster.state==='drawing'?'正在画，松开两指结束':caster.armed?'捏合起笔':'请先分开画笔手两指';
 text('readout',($('swap').checked?'左侧':'右侧')+'画笔　'+(b?'捏合比 '+b.pinch.toFixed(2):'未入镜')+'　·　'+M.elements[el]+'系　·　'+msg);
}
$('swap').onchange=()=>{tracker=new Tracker();ready=false;votes=[];cancelInk()};
$('handMode').onchange=()=>{votes=[]};
$('cam').onclick=async()=>{
 if(live||loading)return stop();
 const id=++token;loading=true;cancelInk();sync();
 try{
  const s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720}},audio:false});
  if(id!==token){s.getTracks().forEach(x=>x.stop());return}
  stream=s;video.srcObject=s;await video.play();if(id!==token)return;
  s.getVideoTracks()[0].onended=()=>{if(id===token)stop()};
  detector=new Detector('CPU');await detector.ready;if(id!==token)return;
  const w=cameraInput.width=640,h=cameraInput.height=Math.round(640*video.videoHeight/video.videoWidth);
  tracker=new Tracker();fists=new TwoFists();ready=false;votes=[];live=true;loading=false;example=false;sync();log('cameraOn',{w,h});
  let prev=-1;
  const tick=async()=>{
   if(id!==token||!live)return;
   if(prev===video.currentTime||document.hidden){requestAnimationFrame(tick);return}
   prev=video.currentTime;
   try{
    const t=performance.now();
    bg.setTransform(-1,0,0,1,w,0);bg.drawImage(video,0,0,w,h);
    const image=await createImageBitmap(cameraInput);if(id!==token){image.close();return}
    const res=await detector.detect(image,t);if(id!==token)return;
    const raw=tracker.step(res.hands,t,w,h,false,$('swap').checked?'left':'right');
    const v=Math.min(board.width/w,board.height/h),x=(board.width-w*v)/2,y=(board.height-h*v)/2;
    const map=q=>({x:x+q.x*v,y:y+q.y*v});
    for(const hand of Object.values(raw)){hand.xy=hand.xy.map(map);hand.pos=map(hand.pos)}
    processHands(raw,t);
    if(t-lastLive>170){
     lastLive=t;log('sample',{t,select:elementPose(raw.Left),pen:raw.Right?.pinch,state:caster.state,cross:together(raw.Left,raw.Right),id:raw.Right?.id});
    }
    requestAnimationFrame(tick);
   }catch(e){if(id===token){stop();toast('相机中断，请重试');log('error',String(e))}}
  };tick();
 }catch(e){if(id===token){stop();toast('请允许摄像头访问，或使用鼠标试画');log('error',String(e))}}
};
window.addEventListener('pagehide',()=>{if(loading||live)stop()});
// The geometry controls and spell book share the same vector scene and PNG renderer.
function setPause(v){
 paused=v;text('pause',v?'▷':'Ⅱ');$('pause').title=v?'继续':'暂停';
}
$('pause').onclick=()=>setPause(!paused);
function chooseGeo(i){
 geo=G.preset(i);replay=null;phase=0;geoAngle=0;setPause(false);geoSync();
}
G.schemes.forEach((s,i)=>{
 const cfg=G.preset(i);
 btn('patterns',G.svg({...cfg,glow:0,rim:'none',runes:0,weight:1.6},{id:'g'+i,size:80})+'G0'+(i+1)+' '+s[0],s[1],()=>chooseGeo(i));
});
Object.entries(G.palette).forEach(([k,p])=>{const b=btn('palette','',p[0],()=>{geo.hue=k;geoSync()});b.style.setProperty('--swatch',p[3])});
for(const [k,n,min,max] of [['shape','变形',0,100],['weight','线宽',55,170],['glow','发光',0,150]]){
 const l=document.createElement('label');
 l.innerHTML=n+'<input id="'+k+'" type="range" min="'+min+'" max="'+max+'"><output id="'+k+'Out"></output>';
 $('sliders').appendChild(l);
 $(k).oninput=()=>{
  if(k==='shape'){$('evolve').checked=false;phase=0}
  geo[k]=+$(k).value/100;text(k+'Out',$(k).value+'%');
 };
}
function geoSync(){
 chosen('patterns',geo.index);chosen('palette',Object.keys(G.palette).indexOf(geo.hue));
 for(const id of ['rim','heart','runes','density'])$(id).value=String(geo[id]);
 for(const k of ['shape','weight','glow']){$(k).value=Math.round(geo[k]*100);text(k+'Out',$(k).value+'%')}
 $('spread').value=Math.round(geo.spread*100);sync();
}
for(const id of ['rim','heart','runes','density'])$(id).onchange=()=>{geo[id]=['runes','density'].includes(id)?+$(id).value:$(id).value};
$('restore').onclick=()=>chooseGeo(geo.index);
$('again').onclick=()=>{setPause(false);replay=clock;geo.spread=0};
$('spread').oninput=()=>{replay=null;geo.spread=+$('spread').value/100};
$('evolve').onchange=()=>{if(!$('evolve').checked){geo.shape=+CURRENT.shape;phase=0;geoSync()}};
$('saveCode').onclick=()=>download('Geometry.json',JSON.stringify({...CURRENT,angle:geoAngle},null,2),'application/json');
let CURRENT={...geo},geoAngle=0;
function catalog(){
 chosen('filters',filter-1);$('library').replaceChildren();
 for(const key of Object.keys(M.book).filter(k=>k.length===filter).sort()){
  const els=key.split('').map(Number);
  for(let form=0;form<3;form++){
   const ss=els.map(el=>({el,form})),r=M.resolve(ss);
   const mark=W.svg(W.build(ss),{size:160,id:'s'+key+form,glow:0});
   const card=btn('library',mark+'<b>'+r.title+'</b><small>'+els.map(i=>M.elements[i]).join(' ＋ ')+'　·　'+M.kinds[form]+'</small>',r.text,()=>{
    activePick=ss;
    $('details').innerHTML=W.svg(W.build(ss),{id:'info',size:300})+'<h2>'+r.title+'　·　'+M.kinds[form]+'</h2><p>'+r.source+'</p><p>'+r.text+'　·　'+r.seconds+' 秒</p>';
    $('detail').showModal();
   });card.className='skill';
  }
 }
}
['单系 · 15','双系 · 30','三系 · 30'].forEach((n,i)=>btn('filters',n,n,()=>{filter=i+1;catalog()}));
$('load').onclick=()=>{$('detail').close();load(activePick)};
function csv(){
 const rows=[['元素','主类','技能名','同类配方','效果','持续秒数']];
 for(const k of Object.keys(M.book).sort((a,b)=>a.length-b.length||a.localeCompare(b)))for(let form=0;form<3;form++){
  const r=M.resolve(k.split('').map(el=>({el:+el,form})));
  rows.push([k.split('').map(i=>M.elements[i]).join('＋'),M.kinds[form],r.title,r.source,r.text,r.seconds]);
 }
 return '\ufeff'+rows.map(r=>r.map(k=>'"'+k+'"').join(',')).join('\r\n');
}
$('catalogue').onclick=()=>download('五相技能表.csv',csv(),'text/csv;charset=utf-8');
function switchMode(dest){
 if(mode===dest)return;
 if(loading||live)stop();
 cancelInk();mode=dest;setPause(false);
 for(const b of document.querySelectorAll('nav button'))b.classList.toggle('on',b.dataset.mode===dest);
 $('work').hidden=mode==='book';$('book').hidden=mode!=='book';$('geo').hidden=$('geoBar').hidden=mode!=='geo';
 $('mix').hidden=$('cameraBar').hidden=mode!=='mix';
 $('hold').style.width='0%';
 if(mode==='book')catalog();else if(mode==='geo')geoSync();else sync();
 text('hint',mode==='mix'?'左键拖画 · 空格开阵或封阵 · Z 撤回':mode==='book'?'图鉴展示同类配方，异类搭配可在绘阵页尝试。':'线条与发光均可调整　·　导出保留当前形状');
}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>switchMode(b.dataset.mode);
let out=[],outName='',last=0,latest=0;
function imageOut(ext){
 if(!out.length)return toast('请先完成一笔');
 const xml=W.svg(out,{glow:mode==='geo'?geo.glow:.86});
 const name=outName+'.'+ext;
 if(ext==='svg')return download(name,xml,'image/svg+xml');
 const img=new Image(),url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));
 img.onload=()=>{
  const cv=document.createElement('canvas');cv.width=cv.height=1024;
  cv.getContext('2d').drawImage(img,0,0,1024,1024);
  cv.toBlob(b=>download(name,b,'image/png'));URL.revokeObjectURL(url);
 };
 img.onerror=()=>{URL.revokeObjectURL(url);toast('请尝试导出 SVG')};img.src=url;
}
$('png').onclick=()=>imageOut('png');$('svg').onclick=()=>imageOut('svg');
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){cancelInk();fists=new TwoFists()}});
function fit(){
 const b=board.getBoundingClientRect();if(b.width<5)return;
 const sc=Math.min(1.5,devicePixelRatio||1,1200/b.width);
 const w=Math.round(b.width*sc),h=Math.round(b.height*sc);
 if(board.width!==w||board.height!==h){board.width=w;board.height=h;cancelInk()}
}
new ResizeObserver(fit).observe(board);
const stars=Array.from({length:144},(_,i)=>[(Math.sin(i*245)+1)/2,(Math.sin(17+i*57.29)+1)/2,.4+(i%4)*.22]);
// Store the settled frames only. Drawing the same six glow filters per frame
// competes with camera inference, especially on laptops without a discrete GPU.
const cache=new Map();
function visible(ss,center,age,life,inProgress=false){
 const x=center.x*board.width,y=center.y*board.height;
 const size=center.s*Math.min(board.width,board.height)*512/420;
 const opacity=life?Math.min(1,Math.max(0,(life-age)/Math.min(2,life*.35))):1;
 const key=ss.map(s=>s.el+'-'+s.form).join('_');
 if(inProgress&&age<.5){
  out=W.build(ss,{spread:Math.min(1,.45+age*1.8)});
  W.paint(ctx,out,x,y,size*(.92+.08*Math.min(1,age*2)),{opacity});
 }else{
  if(!cache.has(key)){
   const cv=document.createElement('canvas');cv.width=cv.height=640;
   const ink=W.build(ss);W.paint(cv.getContext('2d'),ink,320,320,640);
   if(cache.size>=8)cache.delete(cache.keys().next().value);
   cache.set(key,{cv,ink});
  }
  const v=cache.get(key);out=v.ink;
  ctx.save();ctx.globalAlpha=opacity;ctx.drawImage(v.cv,x-size/2,y-size/2,size,size);ctx.restore();
 }
 outName=M.resolve(ss).title;
}
function render(t){
 requestAnimationFrame(render);
 if(document.hidden||mode==='book'||t-latest<1000/32)return;
 latest=t;
 const dt=last?Math.min(.5,(t-last)/1000):0;last=t;
 const running=!paused&&!document.querySelector('dialog[open]');
 if(running)clock+=dt;
 const w=board.width,h=board.height,m=Math.min(w,h);ctx.clearRect(0,0,w,h);
 ctx.fillStyle='#a4c8ef';
 for(const [x,y,r] of stars){ctx.globalAlpha=.24+r*.22;ctx.fillRect(x*w,y*h,r,r)}
 ctx.globalAlpha=1;out=[];
 if(mode==='geo'){
  if(running){phase+=dt*.88;if($('spin').checked)geoAngle+=dt*.17}
  if(replay!=null){geo.spread=Math.min(1,(clock-replay)/2.8);$('spread').value=geo.spread*100;if(geo.spread>=1)replay=null}
  CURRENT={...geo,shape:$('evolve').checked?clamp(geo.shape+.29*Math.sin(phase),0,1):geo.shape};
  if($('evolve').checked){$('shape').value=Math.round(CURRENT.shape*100);text('shapeOut',$('shape').value+'%')}
  out=W.simple(CURRENT);outName=G.schemes[geo.index][0];
  if(geoAngle!==0){
   const a=geoAngle,c=Math.cos(a),s=Math.sin(a);
   out=out.map(p=>({...p,pts:p.pts.map(([x,y])=>[x*c-y*s,x*s+y*c])}));
  }
  W.paint(ctx,out,w/2,h*.461,m*.8,{glow:geo.glow});return;
 }
 if(live&&$('video').checked&&video.readyState>=2){
  const k=Math.min(w/video.videoWidth,h/video.videoHeight),a=video.videoWidth*k,b=video.videoHeight*k;
  ctx.save();ctx.globalAlpha=.68;ctx.translate((w+a)/2,(h-b)/2);ctx.scale(-1,1);ctx.drawImage(video,0,0,a,b);ctx.restore();
 }
 const count=history.length;
 history=history.filter(s=>clock-s.start<s.seconds);
 if(history.length!==count)sync();
 for(const s of history)visible(s.spells,s.center,clock-s.start,s.seconds);
 if(example){
  out=W.build(demo,{shape:.47+.22*Math.sin(clock*1.12)});outName='生机';
  W.paint(ctx,out,w/2,h*.46,m*.8);
 }else if(ritual.spells.length)visible(ritual.spells,ritual.center,clock-showTime,0,true);
 if(!ritual.active&&history.length){
  const s=history.at(-1);text('status','已封阵　'+Math.ceil(s.seconds-clock+s.start)+' 秒');
 }
 const path=live?caster.stroke:undoInk;
 if(path.length){
  ctx.save();ctx.strokeStyle=ctx.shadowColor=M.colors[el][2];ctx.shadowBlur=9;ctx.lineWidth=4;ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();
  for(const q of path)ctx.lineTo(q.x,q.y);ctx.stroke();ctx.restore();
 }
 if(live)for(const [key,hand] of Object.entries(tracked)){
  const q=key==='Right'?hand.xy[8]:hand.pos;
  ctx.save();ctx.strokeStyle='#fff';ctx.shadowColor='#000';ctx.shadowBlur=6;ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(q.x,q.y,7,0,6.29);ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='14px sans-serif';ctx.fillText(key==='Right'?'画笔':'选系',q.x+10,q.y-7);ctx.restore();
 }
}
fit();sync();requestAnimationFrame(render);
})();
