// Geometry in a local unit disk. Cache intricate layers so rotation only needs drawImage.
const TAU=Math.PI*2;
const tones={fire:['#ffc46e','#fff2bc','#ff7236'],water:['#70dcff','#e0ffff','#338dff'],bolt:['#c59aff','#ffe7ff','#9258ff']};
const cache=new Map();
function strokePath(g,pts,closed=false){
 g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
 if(closed)g.closePath();g.stroke();
}
function star(g,x,y,r){
 g.save();g.translate(x,y);g.beginPath();
 for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.moveTo(0,-r);g.quadraticCurveTo(0,0,r*.72,0);g.lineTo(0,0);g.fill()}
 g.restore();
}
function layer(el,form,part){
 const key=el+(part===1?form:'')+part;
 if(cache.has(key))return cache.get(key);
 const cv=document.createElement('canvas');cv.width=cv.height=900;
 const g=cv.getContext('2d'),[gold,light,deep]=tones[el];
 g.translate(450,450);g.scale(375,375);g.lineCap='round';g.lineJoin='round';
 const style=(w=1,c=gold,alpha=1)=>{g.strokeStyle=c;g.fillStyle=c;g.lineWidth=w/220;g.globalAlpha=alpha};
 function circle(r,x=0,y=0){g.beginPath();g.arc(x,y,r,0,TAU);g.stroke()}
 function orbit(n,draw,offset=0){g.save();g.rotate(offset);for(let i=0;i<n;i++){draw(i);g.rotate(TAU/n)}g.restore()}
 function diamond(x,r,ratio=1,fill=false){
  strokePath(g,[[x-r,0],[x,-r*ratio],[x+r,0],[x,r*ratio]],true);
  if(fill)g.fill();
 }
 if(part===0){
  const haze=g.createRadialGradient(0,0,0,0,0,1.19);
  [0,.27,.61,.83,.95,1].forEach((k,i)=>haze.addColorStop(k,deep+['44','0c','18','2b','08','00'][i]));
  g.fillStyle=haze;g.fillRect(-1.2,-1.2,2.4,2.4);
  style(.65,gold,.45);circle(1.045);circle(.785);circle(.68);
  style(1.3);circle(.976);circle(.81);
  style(.7,light,.85);circle(.95);circle(.831);
  orbit(144,i=>{
   style(i%6?.75:1.4,i%6?gold:light,i%6?.72:1);
   strokePath(g,[[.95,0],[i%6?.937:.915,0]]);
  });
  orbit(12,i=>{
   style(1.3,light);diamond(.977,.046,.78,true);
   style(.7,gold);diamond(.977,.073,.8);diamond(.785,.02,1,true);
   style(1.1,light);
   g.save();g.rotate(TAU/24);
   // Construct a mirrored ornament in the band, alternating shape every sector.
   strokePath(g,[[.925,-.03],[.88,0],[.925,.03]]);
   strokePath(g,[[.91,0],[.855,0]]);
   if(i%2)diamond(.886,.022,1.7);else strokePath(g,[[.885,-.022],[.885,.022]]);
   g.restore();
  });
  orbit(72,i=>{if(i%3){style(.7,gold);circle(.004,.885,0);g.fill()}});
  style(.85,gold,.72);
  orbit(6,()=>{g.beginPath();g.arc(0,0,1.09,0,.52);g.stroke();star(g,1.09,0,.034)});
 }else if(part===1){
  const n=el==='bolt'?8:el==='fire'?10:12;
  style(1.1,gold,.9);
  if(form==='line'){
   orbit(n,()=>{
    strokePath(g,[[-.65,-.31],[.65,-.31]]);
    style(.9,light,.87);strokePath(g,[[-.445,.19],[.445,.19]]);
   });
   style(.8);circle(.31);circle(.727);
  }else if(form==='pillar'){
   orbit(n,()=>{
    strokePath(g,[[.76,0],[.215,.175],[-.39,0],[.215,-.175]],true);
    style(.95,light,.9);diamond(.63,.129,.31);
   });circle(.39);
  }else{
   orbit(n,()=>{circle(.305,.413,0);circle(.195,.269,0)});
   style(1,light);circle(.723);circle(.189);
  }
  style(.7,gold,.82);
  orbit(n,()=>{diamond(.747,.025,1,true);circle(.022,.537,0)});
 }else{
  const points=[],k=el==='fire'?5:el==='water'?7:9;
  for(let i=0;i<=540;i++){
   let t=TAU*i/540;
   points.push([.49*Math.cos(t)+.125*Math.cos((1-k)*t),.49*Math.sin(t)+.125*Math.sin((1-k)*t)]);
  }
  style(.83,light,.73);strokePath(g,points,true);
  style(1,gold);circle(.158);circle(.125);
  g.fillStyle='#12172b';g.fill();
  style(1.4,light);star(g,0,0,.105);circle(.026);g.fill();
  orbit(k,()=>{star(g,.615,0,.041);diamond(.246,.025,.62,true)});
 }
 // Precompute bloom at source resolution; avoid three full-canvas blurs every frame.
 const out=document.createElement('canvas');out.width=out.height=900;
 const og=out.getContext('2d');og.shadowBlur=14;og.shadowColor=deep;og.drawImage(cv,0,0);
 cache.set(key,out);return out;
}
function sigil(g,x,y,r,el,form,t,glow=true){
 const [gold,light,deep]=tones[el];
 g.save();g.translate(x,y);g.scale(r,r);
 if(glow){
  const haze=g.createRadialGradient(0,0,0,0,0,1.48);
  haze.addColorStop(0,deep+'44');haze.addColorStop(.7,deep+'1b');haze.addColorStop(1,deep+'00');
  g.fillStyle=haze;g.fillRect(-1.5,-1.5,3,3);
 }
 for(let part=0;part<3;part++){
  g.save();g.rotate(t*[.055,-.128,.188][part]);
  const cv=layer(el,form,part);

  g.drawImage(cv,-1.2,-1.2,2.4,2.4);g.restore();
 }
 if(glow){
  g.fillStyle=light;
  for(let i=0;i<36;i++){
   const a=i*13.38+t*(.04+i%4*.014),d=1.015+.31*((i*.628+t*.075)%1);
   g.globalAlpha=.55+.42*Math.sin(t*1.7+i*4);star(g,d*Math.cos(a),d*Math.sin(a),i%5?.008:.024);
  }
 }
 g.restore();
}
function sky(w,h){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const g=cv.getContext('2d');g.translate(w/2,h/2);
 let seed=506;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 g.fillStyle='#070c1d';g.fillRect(-w/2,-h/2,w,h);
 for(let i=0;i<48;i++){
  const x=(rand()-.5)*w,y=(rand()-.5)*h*.37-x*.4,r=h*(.08+rand()*.62);
  const b=g.createRadialGradient(x,y,0,x,y,r);b.addColorStop(0,i%2?'#32438528':'#60559d17');b.addColorStop(1,'#10182c00');
  g.fillStyle=b;g.fillRect(x-r,y-r,2*r,2*r);
 }
 for(let i=0;i<1250;i++){
  const x=w*(rand()-.5),y=h*(rand()-.5),r=rand();
  g.fillStyle=i%3?'#bfdeff':'#ffe0ac';g.globalAlpha=.15+rand()*.77;
  if(i%47===0)star(g,x,y,r*4+2);
  else{g.beginPath();g.arc(x,y,r*r*1.4+.14,0,TAU);g.fill()}
 }
 g.globalAlpha=.22;g.strokeStyle='#becffd';g.lineWidth=1;
 for(let i=0;i<7;i++){
  g.beginPath();g.ellipse(0,0,h*(.65+i*.116),h*(.49+i*.083),-.38,0,TAU);g.stroke();
 }
 for(const sign of [1,-1]){
  g.save();g.scale(sign,sign);
  const path=[[.33,-.26],[.39,-.15],[.45,-.18],[.42,-.05],[.36,.04],[.41,.17]];
  strokePath(g,path.map(([x,y])=>[x*w,y*h]));
  g.fillStyle='#efcf9d';g.globalAlpha=.9;path.forEach(([x,y])=>star(g,x*w,y*h,6));g.restore();
 }
 return cv;
}
function skeleton(g,h){
 const color=h.role==='Left'?'#ffe09d':'#71ecff';
 g.save();g.strokeStyle=g.fillStyle=color;g.lineWidth=2;
 for(const ids of [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]){
  strokePath(g,ids.map(i=>[h.xy[i].x,h.xy[i].y]));
 }
 for(const q of h.xy){g.beginPath();g.arc(q.x,q.y,3.5,0,TAU);g.fill()}
 const [x,y,w,b]=h.box;g.lineWidth=1;g.strokeRect(x-w/2,y-b/2,w,b);
 g.font='bold 16px sans-serif';g.fillText((h.role==='Left'?'L':'R')+' #'+h.id,x-w/2,Math.max(18,y-b/2-5));g.restore();
}
