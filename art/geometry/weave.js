(function(root){
'use strict';
const node=typeof module!=='undefined';
const G=node?require('./geometry'):root.Geo,M=node?require('./magic'):root.Magic;
const tau=Math.PI*2,P=(r,a)=>[r*Math.sin(a),-r*Math.cos(a)];
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i,i/n));
const poly=(n,r,a=0)=>seq(n,(_,t)=>P(r,a+tau*t));
const arc=(r,a,b)=>seq(1+Math.ceil((b-a)*30),(i,u)=>P(r,a+(b-a)*i/Math.ceil((b-a)*30)));
const rot=([x,y],a)=>[Math.cos(a)*x-Math.sin(a)*y,Math.sin(a)*x+Math.cos(a)*y];
const move=(p,q)=>[p[0]+q[0],p[1]+q[1]];
const fade=x=>Math.max(0,Math.min(1,x));
function icon(e){
 const close=ps=>[...ps,ps[0]];
 switch(e){
  case 0:return [close(seq(8,(i,u)=>P(i%2?5:16,tau*u))),...seq(4,(_,u)=>[P(10,tau*u+tau/8),P(14,tau*u+tau/8)])];
  case 1:return [[[0,15],[0,2],[-5,-6],[-15,-9],[-13,0],[-7,4],[0,4],[1,0],[5,-9],[15,-13],[14,-4],[8,2],[0,4]]];
  case 2:return [close([[0,-16],[8,-5],[11,2],[10,8],[6,13],[0,15],[-6,13],[-10,8],[-11,2],[-8,-5]]),[[-5,4],[-3,8],[1,9]]];
  case 3:return [close([[0,-16],[9,-4],[12,5],[9,11],[3,15],[4,6],[0,2],[-4,8],[-3,15],[-9,11],[-12,4],[-10,-7],[-5,-1],[0,-8]])];
  case 4:return [close([[0,-15],[15,10],[-15,10]]),[[-9,0],[9,0]],[[-8,15],[8,15]]];
 }
}
function simple(c){
 const cfg=G.options(c),pal=G.palette[cfg.hue].slice(1);
 return Object.entries(G.scene(cfg)).flatMap(([layer,items])=>items.map(x=>({...x,pal,layer})));
}
function build(spells,opt={}){
 const result=M.resolve(spells);
 if(!result)throw Error('元素组合无效');
 const {kind,key}=result,n=spells.length,els=spells.map(s=>s.el);
 const code=els.reduce((s,e)=>s+e*3,0),index=opt.index??(n===1?M.base[els[0]][kind]:kind===1?(key.includes('12')?4:[3,8,4][code/3%3]):kind===0?[0,2,5,7][code%4]:[8,4,3][code/3%3]);
 const c=G.options({...G.preset(index),rim:'arc',runes:6,heart:'void',shape:opt.shape??G.preset(index).shape,spread:opt.spread??1,density:opt.density??(kind===2?0:1),weight:opt.weight??1});
 const lines=[],progress=c.spread;
 function line(layer,pts,w,el,tone=2,closed=false,alpha=1){
  if(alpha>.001)lines.push({layer,pts,width:w*c.weight,pal:M.colors[el],tone,closed,alpha});
 }
 const live=kind===1&&key.includes('12')&&opt.index==null;
 if(live){
  // A shared flower. Water forms the moving outer teardrops, grass the unfolding inner leaves.
  const s=c.shape;
  for(let i=0;i<6;i++){
   const f=fade(progress*1.7-i*.14),a=i*tau/6*f;
   const w=27+s*18;
   const petal=(r,b,k)=>seq(52,(_,u)=>rot([b*Math.sin(tau*u)*(1+.32*Math.cos(tau*u)),-k-(r-k)*Math.pow(Math.cos(Math.PI*u),2)],a));
   line('figure',petal(153,w,46),5.2,2,i%2?3:2,true,i?f:1);
   line('figure',petal(109,16+s*6,36).map(p=>rot(p,tau/12)),5,1,2,true,f);
   if(n===3)line('figure',[P(119,a+tau/12),P(151,a+tau/12)],6,els.find(e=>e!==1&&e!==2),3,false,f);
  }
  line('heart',poly(6,25),4.5,1,2,true,progress);
  line('heart',poly(4,13),4,2,3,true,progress);
 }else{
  const body=G.scene(c).figure;
  body.forEach((s,i)=>{
   const scale=kind===2?.75:1;
   line('figure',s.pts.map(p=>[p[0]*scale,p[1]*scale]),s.width/c.weight*(kind===2?.78:1),els[i%n],kind===2?1:s.tone,s.closed,s.alpha*(kind===2?.76:1));
  });
  const r=index===0?9:13;
  if(index!==6)line('heart',seq(8,(i,u)=>P(i%2?r*.45:r,tau*u)),4,els[0],3,true,progress);
 }
 if(kind===2){
  const ps=poly(5,163);
  for(let i=0;i<5;i++){
   const a=ps[i],b=ps[(i+2)%5],t=fade(progress*1.6-i*.15);
   line('sky',[a,[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]],5.8,els[i%n],i%2?2:3,false,t);
  }
 }
 // The same frame grows into two or three sectors. Each bears the actual element and gesture.
 const span=tau/n,alpha=fade((progress-.18)/.82);
 for(let i=0;i<n;i++){
  const el=els[i],a=span*i,at=P(207,a),start=a+.16,end=a+span-.16;
  line('rim',arc(207,start,end),5.3,el,2,false,alpha);
  line('rim',arc(219,start+.085,end-.085),2.9,el,1,false,alpha);
  line('rim',poly(36,24).map(p=>move(p,at)),4,el,2,true,alpha);
  for(const ps of icon(el))line('icons',ps.map(p=>move(p,at)),3.6,el,3,false,alpha);
  const count=6/n;
  for(let j=0;j<count;j++){
   const b=a+span*(j+.5)/count;
   const len=spells[i].form;
   const rune=len===0?[[-6,7],[6,-7]]:len===1?poly(12,6):seq(10,(k,u)=>P(k%2?3.6:9,tau*u));
   line('runes',rune.map(([x,y])=>rot([x,y-184],b)),3.2,el,3,len!==0,alpha);
   if(opt.detail!==false){
    for(const sign of [-1,1])line('runes',arc(184,b+sign*.20-.082,b+sign*.20+.082),3.1,el,1,false,alpha);
   }
  }
 }
 return lines;
}
function svg(lines,opts={}){
 const size=opts.size||1024,k='w'+String(opts.id||'art').replace(/\W/g,''),glow=opts.glow??.86;
 const layer=(halo=0)=>lines.filter(s=>!opts.only||opts.only===s.layer).map(({layer,pts,width,pal,tone,closed,alpha})=>{
  const f=closed?'polygon':'polyline',points=pts.map(p=>p.map(n=>+n.toFixed(2)).join(',')).join(' ');
  return '<'+f+' data-layer="'+layer+'" points="'+points+'" stroke="'+(opts.flat?'#ffffff':pal[halo?halo-1:tone])+'" stroke-width="'+(+width.toFixed(2))+'" opacity="'+(+alpha.toFixed(3))+'"/>';
 }).join('');
 const defs=opts.flat||!glow?'':[10,3].map((r,j)=>'<filter id="'+k+j+'" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="-256" y="-256" width="512" height="512"><feGaussianBlur stdDeviation="'+(r*(.8+glow*.2)).toFixed(2)+'"/></filter><g filter="url(#'+k+j+')" opacity="'+Math.min(1,glow)+'">'+layer(j+1)+'</g>').join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="-256 -256 512 512" fill="none" stroke-linecap="round" stroke-linejoin="round">'+defs+layer()+'</svg>';
}
const pool=new Map();
function paint(ctx,lines,x,y,size,{glow=.85,opacity=1,angle=0}={}){
 if(!size)return;
 const res=Math.max(128,Math.min(1024,Math.ceil(size/64)*64));
 if(!pool.has(res)){
  const cv=document.createElement('canvas');cv.width=cv.height=res;pool.set(res,cv);
 }
 const cv=pool.get(res),pen=cv.getContext('2d'),scale=res/512;
 pen.setTransform(scale,0,0,scale,res/2,res/2);pen.lineCap=pen.lineJoin='round';
 const paths=lines.map(s=>{
  const p=new Path2D();
  s.pts.forEach(([u,v],i)=>i?p.lineTo(u,v):p.moveTo(u,v));
  if(s.closed)p.closePath();return p;
 });
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 for(const j of (glow?[0,1,2]:[2])){
  pen.clearRect(-256,-256,512,512);
  lines.forEach((s,i)=>{
   pen.globalAlpha=s.alpha;pen.lineWidth=s.width;pen.strokeStyle=s.pal[j===2?s.tone:j];pen.stroke(paths[i]);
  });
  ctx.filter=j===2?'none':'blur('+((j?3:10)*size/512*(.8+.2*glow)).toFixed(2)+'px)';
  ctx.globalAlpha=opacity*(j===2?1:Math.min(1,glow));
  ctx.drawImage(cv,-size/2,-size/2,size,size);
 }
 ctx.restore();
}
const api={icon,simple,build,svg,paint};
if(node)module.exports=api;else root.Weave=api;
})(globalThis);
