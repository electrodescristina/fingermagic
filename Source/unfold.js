// A single visible stroke becomes a real generating curve, then a rotational orbit.
// For a preset the transition illustrates the matched template. Free ink uses
// exactly the same polar mapping, reflection and rotations as the game renderer.
function motifFor(r){
 const {e,form:f}=r,n=S.repeats[e][f],v=(x,y)=>({x,y});
 const samples=fn=>Array.from({length:113},(_,i)=>fn(i/112));
 const arc=(a,b,c,d)=>samples(t=>{
  const u=1-t;
  const fn=j=>u*u*u*a[j]+3*u*u*t*b[j]+3*u*t*t*c[j]+t*t*t*d[j];
  return v(fn(0),fn(1))
 });
 let path,mirror=false,companion=null,kind;
 if(f===3){
  path=S.personalSeed(r.sample,r.box,e).map(q=>v(...q));mirror=true;kind='自由纹';
 }else if(f===1){
  path=[[53,0],[115,-18],[231,-45],[316,0]].map(q=>v(...q));
  mirror=true;kind='晶矢';
 }else if(e===1&&f===2){
  path=arc([56,0],[142,-20],[244,-118],[315,0]);mirror=true;kind='莲瓣'
 }else if(e===0&&f===2){
  path=samples(t=>{const a=TAU*t/n;return v(192*cos(a)+122*cos((1-n)*a),192*sin(a)+122*sin((1-n)*a))});
  kind='日冕弧'
 }else if(e===2){
  const ang=TAU*(f===0?2:3)/n,d=f===0?312:311;
  path=[v(d,0),v(d*cos(ang),d*sin(ang))];kind=n===5?'五芒星弦':'七芒星弦'
 }else if(e===0){
  path=arc([51,0],[109,90],[178,-28],[306,4]);
  companion=arc([51,0],[143,-117],[248,-168],[306,4]);kind='火羽'
 }else{
  path=arc([-85,0],[83,-78],[221,-135],[306,0]);mirror=true;kind='潮弧'
 }
 const seed=I.resample(path,112);
 if(mirror)companion=seed.map(q=>v(q.x,-q.y));
 return {seed,companion:companion&&I.resample(companion,112),kind,n};
}
function unfolding(canvas,r){
 const c=canvas.getContext('2d'),cx=canvas.width/2,cy=canvas.height/2;
 const {e,form:f}=r,colors=S.colors[e],{seed,companion,kind,n}=motifFor(r);
 const raw=fitPath(I.resample(r.raw,112),0,0,474,333);
 const smooth=x=>x*x*(3-2*x);
 const ramp=(t,start,end)=>smooth(clamp((t-start)/(end-start)));
 const lerpPath=(one,two,u)=>one.map((q,i)=>({x:mix(q.x,two[i].x,u),y:mix(q.y,two[i].y,u)}));
 const toSize=(pts,k)=>pts.map(q=>({x:q.x*k,y:q.y*k}));
 const mainScale=.605;
 const goal=toSize(seed,mainScale),echo=companion&&toSize(companion,mainScale);
 const layers=Array.from({length:4},(_,k)=>S.get(e,f,k,r.custom));
 const glow=(x,y,d,color,a)=>{
  if(a<.001||d<=0)return;
  c.save();c.globalAlpha*=a;
  const halo=c.createRadialGradient(x,y,0,x,y,d);halo.addColorStop(0,color+'af');halo.addColorStop(.43,color+'40');halo.addColorStop(1,color+'00');
  c.fillStyle=halo;c.fillRect(x-d,y-d,2*d,2*d);c.restore()
 };
 const starAt=(x,y,d,color,alpha=1)=>{
  if(d<.2||alpha<=0)return;
  c.save();c.translate(x,y);c.globalAlpha*=alpha;c.fillStyle=color;
  c.beginPath();for(let k=0;k<8;k++){
   const a=TAU*k/8,s=d*(k%2?.21:1);c.lineTo(s*cos(a),s*sin(a));
  }
  c.closePath();c.fill();c.restore()
 };
 function stroke(pts,col,a,width=1,beads=false){
  if(a<=0||pts.length<2)return;
  const p=new Path2D();p.moveTo(pts[0].x,pts[0].y);
  for(const pt of pts)p.lineTo(pt.x,pt.y);
  c.save();c.lineJoin=c.lineCap='round';
  for(const [w,b,color] of [[17,.08,colors[4]],[8,.35,colors[1]],[3,.89,col],[1.26,1,colors[3]]]){
   c.strokeStyle=color;c.lineWidth=w*width;c.globalAlpha=a*b;c.stroke(p);
  }
  if(beads){c.fillStyle='#fff8c9';c.globalAlpha=a;
   for(let j=0;j<pts.length;j+=6){c.beginPath();c.arc(pts[j].x,pts[j].y,2.4*width,0,TAU);c.fill()}
  }
  c.restore()
 }
 const bg=S.cv(canvas.width,canvas.height),b=bg.getContext('2d');
 const grad=b.createRadialGradient(cx,cy,5,cx,cy,cx);
 grad.addColorStop(0,'#122046');grad.addColorStop(.62,'#08132d');grad.addColorStop(1,'#040b1b');
 b.fillStyle=grad;b.fillRect(0,0,bg.width,bg.height);
 for(let k=1;k<=138;k++){
  const x=(k*71.438%1)*bg.width,y=(k*33.6115%1)*bg.height;
  b.fillStyle=k%6?'#bbcfff65':'#ffda87';b.fillRect(x,y,k%8?1.45:2.55,k%8?1.45:2.55)
 }
 function layer(k,scale,rot,opacity){
  if(opacity<.001||scale<=0)return;
  c.save();c.rotate(rot);c.globalAlpha=opacity;
  const d=1024*scale;c.drawImage(layers[k],-d/2,-d/2,d,d);c.restore()
 }
 const stages=[
  [0,'重绘笔迹',f===3?'沿着你的线等距取点，保留弯曲的位置。':'沿笔迹等距取点，识别出'+FORM[f]+'。'+E[e]+'系的这一式对应「'+S.names[e][f]+'」。'],
  [1.14,f===3?'折入扇区':'贴合主纹',f===3?'每一点离中心的距离和角度都来自你的笔迹。弯折越不一样，形成的花纹也越不同。':'这是一式预设阵纹。动画把你的'+FORM[f]+'逐点移到「'+kind+'」上，显示这一式从哪条线开始。'],
  [2.64,echo?(f===0&&e===0?'合拢火羽':'镜像成瓣'):'定位阵心',echo?(f===0&&e===0?'火羽的第二道弧线向外展开，与第一道弧线首尾相接。':'沿着穿过阵心的轴线，展开另一半。金色光点标出最初那一笔。'):'阵心是旋转的支点。金色光点标出最初那一笔。'],
  [3.46,'旋转铺开','绕阵心每次转过一圈的 1/'+n+'，一共排出 '+n+' 份。第一份仍由金色光点标记。'],
  [5.34,'点亮细纹',f===3?'每条线再向内缩一圈，略微转动，就有了第二层细纹。':'在重复的'+kind+'之间补上这式法阵特有的细线与星饰。'],
  [6.31,'合阵','阵心、符文外环和星饰依次归位。回到星庭，它们会以不同速度转动。']
 ];
 function draw(t){
  t=clamp(t,0,8.2);
  const u=ramp(t,1.14,2.62),m=ramp(t,2.64,3.45),grow=ramp(t,3.46,5.45),details=ramp(t,5.34,6.22),finish=ramp(t,6.31,7.62);
  const size=mix(mainScale,.466,finish);
  const pts=lerpPath(raw,goal,u);
  c.drawImage(bg,0,0);c.save();c.translate(cx,cy);
  c.globalCompositeOperation='lighter';
  glow(0,0,240,colors[0],.08+.16*grow);
  const orbit=ramp(t,1.85,2.8)*(1-ramp(t,5.35,6.25));
  if(orbit>0){
   c.save();c.strokeStyle=colors[2];c.setLineDash([4,8]);c.lineWidth=1;
   c.globalAlpha=.30*orbit;
   c.beginPath();c.arc(0,0,193,0,TAU);c.stroke();
   for(let j=0;j<n;j++){c.rotate(TAU/n);c.beginPath();c.moveTo(0,0);c.lineTo(193,0);c.stroke();starAt(193,0,7,'#ffdda3',1)}
   c.restore();starAt(0,0,8,'#fffad1',orbit);glow(0,0,20,colors[2],orbit);
  }
  if(t<6.23){
   const alpha=1-details;
   const path=t<1.14?pts.slice(0,Math.max(2,Math.ceil(112*ease(t/.99)))):pts;
   stroke(path,colors[2],alpha,1.34-.47*u,true);
   if(t<1.14){
    const q=path.at(-1);glow(q.x,q.y,24,colors[1],1);starAt(q.x,q.y,11,'#fffeeb');
   }
   if(echo&&m>0)stroke(lerpPath(goal,echo,m),colors[2],alpha*m,.82);
   if(t>=3.46){
    // Copies travel along circular arcs from the source instead of fading in at their destinations.
    for(let j=1;j<n;j++){
     const delay=(j-1)/(n-1),q=ramp(t,3.46+.70*delay,4.36+1.07*delay);
     if(!q)continue;
     c.save();c.rotate(q*j*TAU/n);
     stroke(goal,colors[2],alpha*q,.76);
     if(echo)stroke(echo,colors[2],alpha*q,.76);
     const v=goal.at(-1);starAt(v.x,v.y,7,colors[3],alpha*q);
     c.restore()
    }
   }
   const pt=pts[0];
   glow(pt.x,pt.y,16,'#ffc86e',alpha);starAt(pt.x,pt.y,7,'#fff0b5',alpha);
   for(let j=5;j<pts.length;j+=15)starAt(pts[j].x,pts[j].y,3.6,'#ffdd87',alpha);
  }
  c.globalCompositeOperation='source-over';
  layer(1,size,0,details);
  for(const [j,at,spin] of [[2,6.31,1.16],[0,6.64,-.78],[3,7.09,.64]]){
   const a=ramp(t,at,at+.9);layer(j,size*(j===2?.24+.76*a:1+(1-a)*.23),spin*(1-a),a);
  }
  const spark=ramp(t,7.05,7.54)*(1-ramp(t,7.54,8.2));
  c.globalCompositeOperation='lighter';
  glow(0,0,78,colors[1],.74*spark);starAt(0,0,32*spark,colors[3]);
  c.restore();
  return stages.filter(s=>s[0]<=t).at(-1);
 }
 return {draw,seed,n,kind,raw,goal,echo}
}
function reveal(){
 const r=lastImprint||{e:1,form:2,raw:pathPreset(2,200,0,0),custom:null};
 const name=S.names[r.e][r.form],col=S.colors[r.e][2];
 if(lastImprint){wisp.inspected=true;saveWisp()}
 popup(`<div id="observatory" style="--gem:${col}"><h1>一笔成阵</h1>
 <div class="reading"><span>${lastImprint?'你的上一笔':'水系示例'}　·　<strong>${name}</strong></span><span>${E[r.e]}系　${FORM[r.form]}</span></div>
 <div class="explode"><canvas id="diagram" width="940" height="510" aria-label="从笔迹到完整阵纹的逐点变换"></canvas>
 <span id="phase"></span><div id="parts"><button>Ⅰ　笔迹</button><button>Ⅱ　主纹</button><button>Ⅲ　合阵</button></div></div>
 <div id="timeline"><button id="playInk">暂停</button><input aria-label="成阵动画进度" id="seekInk" type="range" min="0" max="820" step="1" value="0"><output id="elapsed"></output><button id="replayInk">重播</button></div>
 <p id="artNotes" aria-live="polite"></p><div class="btns"><button id="artHelp">玩法说明</button><button id="tryArt" class="major">回到庭中</button></div></div>`);
 panel.classList.add('explaining');
 const cv=$('diagram'),movie=unfolding(cv,r),tabs=[...$('parts').children],seek=$('seekInk');
 let t=motion?8.2:0,running=false,rev=0,limit=8.2;
 const current=()=>cv.isConnected&&panel.open;
 function renderFrame(){
  const st=movie.draw(t),part=t<1.14?0:t<6.31?1:2;
  tabs.forEach((b,i)=>{b.classList.toggle('on',part===i);b.setAttribute('aria-pressed',String(part===i))});
  setText('phase',st[1]);setText('artNotes',st[2]);setText('elapsed',t.toFixed(1)+' / 8.2 s');
  seek.value=Math.round(t*100);seek.style.setProperty('--pct',(t/8.2)*100+'%');
  setText('playInk',running?'暂停':t>=8.19?'再看':'播放')
 }
 function pause(){running=false;rev++;renderFrame()}
 function play(at=0,end=8.2){
  const revision=++rev;limit=end;running=true;t=at;let last=performance.now();renderFrame();
  function frame(now){
   if(!current()||revision!==rev||!running)return;
   if(!document.hidden)t=Math.min(limit,t+clamp((now-last)/1000,0,.125));
   last=now;if(t>=limit){pause();return}
   renderFrame();requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 }
 seek.oninput=()=>{t=+seek.value/100;pause()};
 $('playInk').onclick=()=>running?pause():play(t>=8.19?0:t);
 $('replayInk').onclick=()=>play(0);
 tabs[0].onclick=()=>play(0,1.11);
 tabs[1].onclick=()=>play(1.14);
 tabs[2].onclick=()=>play(6.31);
 $('artHelp').onclick=displayHelp;$('tryArt').onclick=dismiss;
 if(motion)renderFrame();else play();
}
