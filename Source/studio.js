let studio=null;
function stylusSmooth(p){
 if(p.length<3)return p;
 const k=config.smoothing/100;
 const relax=(points,strength)=>{
  const softened=I.smooth(points);
  return points.map((q,j)=>({x:mix(q.x,softened[j].x,strength),y:mix(q.y,softened[j].y,strength)}));
 };
 return relax(relax(p,clamp(k*2)),clamp((k-.5)*2))
}
function setupPad(){
 const bar=(k,name,l,r)=>`<label class="scale"><span>${name}<output id="${k}Value"></output></span><input type="range" min="0" max="100" step="1" id="${k}" value="${config[k]}"><small>${l}<em>${r}</em></small></label>`;
 $('tuning').innerHTML=`<div id="sliders">${bar('sensitivity','识别灵敏度','稳妥','灵敏')}${bar('smoothing','线条平滑度','跟手','平滑')}</div>
 <div id="testBoard"><canvas width="1080" height="206" id="testPad" aria-label="试笔区域，按住拖动画线"></canvas><span id="padText"></span></div>
 <div class="padFoot"><small><i></i>原始位置　<i></i>实际笔迹</small><button id="padReset">恢复手感</button></div>
 <p id="feel"></p>`;
 const st=studio={pad:$('testPad'),sample:[],raw:[],held:false,last:0,preview:new I.Pen((kind,p)=>{
  if(kind==='begin'){st.sample=[];st.from='hand';st.raw=st.preview.path.map(q=>({...q}))}
  if(kind==='end'){st.sample=p.pts.map(v=>({...v}));st.from='done';st.last=performance.now()}
 }),voter:new I.Vote(),e:school,aspect:1};
 const update=()=>{
  for(const key of ['sensitivity','smoothing']){
   config[key]=Number($(key).value);setText(key+'Value',config[key]+'');
   $(key).style.setProperty('--amount',config[key]+'%')
  }
  const sens=config.sensitivity<35?'手势需要停得更久，捏合需更紧':config.sensitivity>65?'切换更快，轻捏就能起笔':'选系速度与防误触较均衡';
  const feel=config.smoothing<35?'转弯更跟手，也会留下细微手抖':config.smoothing>65?'慢画更稳，急转时略有延迟':'慢画压抖，快画跟手';
  setText('feel',sens+'。'+feel+'。');
  if(st.sample.length)st.last=performance.now()
  st.voter.reset();storeConfig();st.lastDraw=0;previewPad(performance.now())
 };
 for(const key of ['sensitivity','smoothing'])$(key).oninput=update;
 $('padReset').onclick=()=>{$('sensitivity').value=$('smoothing').value='50';update()};
 const point=ev=>{
  const r=st.pad.getBoundingClientRect();return {x:(ev.clientX-r.left)/r.width,y:(ev.clientY-r.top)/r.height,t:performance.now()}
 };
 st.pad.onpointerdown=ev=>{
  if(!ev.isPrimary||ev.button!==0)return;
  st.held=true;st.from='mouse';st.pad.setPointerCapture(ev.pointerId);st.sample=[point(ev)];st.preview.reset();
 };
 st.pad.onpointermove=ev=>{if(st.held&&ev.isPrimary){st.sample.push(point(ev));if(st.sample.length>500)st.sample.shift()}};
 st.pad.onpointerup=st.pad.onpointercancel=()=>{st.held=false;st.last=performance.now()};
 update()
}
function studioFrame(pick,h,t){
 const st=studio;if(!st||st.held)return;
 const e=st.voter.step(pick,t,I.response(config).delay);
 if(e>=0&&st.preview.state!=='ink')st.e=e;
 st.detected=!!h;st.pinched=h?.pinch;
 const wasInk=st.preview.state==='ink';
 st.preview.step(h,t,cam.aspect,st.e,config);
 if(wasInk&&st.preview.state==='ink'&&h&&!st.preview.up.length){
  st.raw.push({...h.nib,t});if(st.raw.length>280)st.raw.shift();
 }
 if(st.preview.state==='ink'){
  st.sample=st.preview.path.slice(-200);st.from='hand';st.last=performance.now()
 }
}
function fitPath(p,x,y,w,h){
 const a=I.bounds(p),k=Math.min(w/Math.max(.001,a.w),h/Math.max(.001,a.h));
 return p.map(v=>({x:x+(v.x-a.x)*k,y:y+(v.y-a.y)*k}))
}
function ribbon(c,pts,color,width,glow=0){
 if(!pts.length)return;
 c.save();c.strokeStyle=color;c.lineWidth=width;c.lineJoin=c.lineCap='round';c.shadowColor=color;c.shadowBlur=glow;
 c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(const q of pts)c.lineTo(q.x,q.y);c.stroke();c.restore()
}
function previewPad(stamp){
 const st=studio;if(!st||!st.pad.isConnected||stamp-st.lastDraw<30)return;
 st.lastDraw=stamp;const c=st.pad.getContext('2d'),w=st.pad.width,h=st.pad.height;
 c.clearRect(0,0,w,h);
 for(let i=20;i<w;i+=30)for(let j=15;j<h;j+=30){c.fillStyle='#a5ccff31';c.fillRect(i,j,2,2)}
 const col=S.colors[st.e][2];
 let pts=[],raw=[],msg;
 const demo=!st.sample.length||!st.held&&stamp-st.last>4200&&st.preview.state!=='ink';
 if(demo){
  const f=new I.InkFilter();
  for(let j=0;j<=145;j++){
   const y=.5+.212*sin(j*.080)+.068*sin(j*1.89)+.042*cos(j*2.91);
   const p={x:.055+.89*j/145,y};
   const r=f.put({x:p.x*.36,y:.35+y*.19},j*27,1.65,false,config.smoothing);
   raw.push({x:p.x*w,y:p.y*h+19});pts.push({x:r.x/.36*w,y:(r.y-.35)/.19*h+19});
  }
  msg=cam.live?st.detected?(st.preview.ready?'捏合试画':'先分开两指'):'画笔手未入镜':'模拟手抖 · 可在此拖动试画';
 }else if(st.from==='mouse'){
  raw=st.sample.map(p=>({x:p.x*w,y:p.y*h}));pts=stylusSmooth(raw);msg='鼠标 / 触屏试笔'
 }else{
  const filt=new I.InkFilter(),src=st.raw.length?st.raw:st.sample;
  const v=src.map(q=>filt.put(q,q.t,cam.aspect,false,config.smoothing));
  const ab=fitPath([...src,...v].map(q=>({x:q.x*cam.aspect,y:q.y})),w*.5,h*.57,w*.84,h*.66);
  raw=ab.slice(0,src.length);pts=I.straighten(I.smooth(ab.slice(src.length)),config.smoothing);msg=st.from==='hand'?'捏合中 · 松开结束试笔':'试笔完成，未计入游戏';
 }
 ribbon(c,raw,'#cfdaff65',2.5);ribbon(c,pts,col,5,14);ribbon(c,pts,'#faffff',1.65);
 const tip=pts[demo?motion?130:Math.floor(stamp/24)%pts.length:pts.length-1];
 if(tip){c.save();c.fillStyle='#fdfff5';c.shadowColor=col;c.shadowBlur=18;c.beginPath();c.arc(tip.x,tip.y,7,0,TAU);c.fill();c.restore()}
 setText('padText',E[st.e]+' · '+msg);
}
