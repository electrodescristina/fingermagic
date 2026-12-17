/* Original procedurally constructed wire diagrams. Coordinates use a 512 square. */
(function(root){
'use strict';
const TAU=2*Math.PI,PI=Math.PI,{sin,cos,pow,abs}=Math;
const lin=(a,b,t)=>a+(b-a)*t, clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const P=(r,a=0)=>[r*sin(a),-r*cos(a)];
const R=([x,y],a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)];
const between=([x,y],[u,v],t)=>[lin(x,u,t),lin(y,v,t)];
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i,i/n));
const polygon=(n,r,a=0)=>list(n,(i,u)=>P(r,a+u*TAU));
const ease=t=>t*t*(3-2*t);
const palette={
 fire:['琥珀','#ff4818','#ff9054','#ffbe71','#fff1c8'],
 water:['冰川','#116aff','#19cfee','#65f5ff','#e4ffff'],
 bolt:['紫晶','#772aff','#ae64ff','#d19cff','#fff0ff'],
 mint:['薄荷','#00a589','#20e6b9','#82ffda','#f0fff3'],
 rose:['蔷薇','#e62167','#ff5191','#ff9fbb','#fff4ee'],
 moon:['月白','#507cdc','#94baff','#d4e4ff','#ffffff']
};
const schemes=[
 ['弦星','直线包络','沿两条相邻的半径反向移动线段端点，四组直线围出内凹的星。','fire','compass',0],
 ['回廊','方形迭代','逐层缩小正方形，每一层多转一个角度，形成向内延伸的回廊。','water','arc',6],
 ['星轨','交错连弦','在两圈等分点之间交叉连线，改变两圈的夹角来收放星芒。','bolt','plain',0],
 ['潮汐','圆环投影','让倾斜的圆环依次绕中心转动，改变投影宽度，产生交织的轨道。','water','plain',0],
 ['绽放','菱形折叠','把一只菱形沿圆周复制，向两边打开短对角线，交叠出花瓣。','bolt','arc',6],
 ['棱镜','等角投影','把两层六边形的对应顶点连起来，再转动内层，翻出立体棱面。','fire','compass',0],
 ['焰轮','三角递推','让三角形的顶点滑向相邻顶点，再用得到的三角形重复这个过程。','bolt','plain',6],
 ['日蚀','弦线旋绕','把一束线的两端放在同一圆上，逐组改变跨度，让弦线绕出旋臂。','fire','arc',0],
 ['涟漪','谐波叠线','沿圆周等距取点，以正弦波改变半径，再错开每条波纹的相位。','water','compass',0]
];
const names={plain:'星点',arc:'断弧',compass:'罗盘',none:'无',star:'星核',kite:'菱晶',void:'留空'};
function preset(index=4){
 const i=clamp(Math.round(+index||0),0,8),s=schemes[i];
 return {index:i,hue:s[3],rim:s[4],runes:s[5],heart:i===6?'void':[2,5,7].includes(i)?'kite':'star',
   shape:[.46,.61,.65,.46,.27,.67,.49,.54,.56][i],spread:1,density:1,weight:1,glow:.86};
}
function options(input={}){
 const d=preset(input.index),out={...d};
 for(const [k,l,h] of [['shape',0,1],['spread',0,1],['density',0,2],['glow',0,1.5],['weight',.55,1.7]]){
  if(Number.isFinite(input[k]))out[k]=clamp(input[k],l,h);
 }
 out.density=Math.round(out.density);
 if(Object.hasOwn(palette,input.hue))out.hue=input.hue;
 if(['plain','arc','compass','none'].includes(input.rim))out.rim=input.rim;
 if(['star','kite','void'].includes(input.heart))out.heart=input.heart;
 if([0,6,12].includes(input.runes))out.runes=input.runes;
 return out;
}
// Every layer is a collection of strokes. Coordinates are shared by Canvas and SVG.
function scene(input={}){
 const c=options(input),t=c.shape,d=c.density,e=ease(c.spread),L={rim:[],runes:[],figure:[],heart:[]};
 const push=(dest,pts,width=4,tone=2,closed=false,alpha=1)=>{
  if(alpha<=.001)return;
  L[dest].push({pts,width:width*c.weight,tone,closed,alpha});
 };
 // During unfolding, transform copies starting at the seed, one after another.
 const amount=(i,n)=>i===0?1:ease(clamp((c.spread-.51*(i-1)/Math.max(n-1,1))/.49));
 function add(points,w,color,closed=false,a=1){push('figure',points,w,color,closed,a)}
 const outer=c.rim==='none'&&!c.runes?198:c.runes?159:174;
 const r=outer;
 switch(c.index){
 case 0:{
  const n=[6,9,12][d],g=.42+t*1.33;
  for(let k=0;k<4;k++)for(let i=0;i<n;i++){
   const j=i*4+k,u=(i+.5)/n,b=amount(j,n*4);
   const f=lin(.1,u,b);
   const x=lin(8,r,pow(f,g)),y=lin(8,r,pow(1-f,g));
   const a=k*PI/2*b;
   add([P(x,a),P(y,a+PI/2)],i===0||i===n-1?4.2:3.1,i%3===0?3:2,false,b);
  }
  if(e>.05)for(let i=0;i<4;i++)add([P(r*.62,i*PI/2),P(r,i*PI/2)],4,2,false,e);
  break;
 }
 case 1:{
  const n=[5,7,10][d];
  for(let i=0;i<n;i++){
   const b=amount(i,n),u=i/(n-1)*b;
   const a=PI/4+u*lin(-1.38,2.54,t);
   add(polygon(4,r*pow(.215,u),a),i===0?6:4.15,i===0||i===n-1?3:i%2?2:1,true,b);
  }
  break;
 }
 case 2:{
  const n=[5,7,9][d],span=TAU/n;
  for(let i=0;i<n;i++){
   const b=amount(i,n),a=i*span*b,offset=span*lin(.5,1.44,t);
   const m=r*(.28+.17*t);
   add([P(m,a-offset),P(r,a),P(m,a+offset)],4.8,3,false,b);
   add([P(m,a-offset),P(m,a+offset-span)],3.6,1,false,e*b);
   add([P(m,a+offset-span),P(r*.78,a-span*.5),P(m,a-offset)],3.65,2,false,e*b);
  }
  break;
 }
 case 3:{
  const n=[4,6,9][d],q=.2+.45*t;
  for(let i=0;i<n;i++){
   const b=amount(i,n),a=i*PI/n*b;
   add(list(100,(_,u)=>R([r*cos(TAU*u),r*q*sin(TAU*u)],a)),i%2?3.8:4.6,i%3===0?3:2,true,b);
  }
  break;
 }
 case 4:{
  const n=[6,8,12][d];
  for(let i=0;i<n;i++){
   const b=amount(i,n),a=i*TAU/n*b,side=.23+.53*t;
   const pts=[[0,-r],[side*r,-.52*r],[0,-.18*r],[-side*r,-.52*r]];
   add(pts.map(p=>R(p,a)),d===2?3.6:4.45,i%2?2:3,true,b);
  }
  break;
 }
 case 5:{
  const n=[5,6,8][d],phi=lin(-.22,1.4,t)*e,ax=polygon(n,r),bx=polygon(n,r*lin(1,.56,e),phi);
  add(ax,5.6,3,true);add(bx,4.8,2,true,e);
  for(let i=0;i<n;i++){
   const b=amount(i,n)*e;
   add([ax[i],bx[i],ax[(i+1)%n]],4.2,i%2?1:2,false,b);
   add([bx[i],P(r*.22,TAU*i/n+phi*.5),bx[(i+1)%n]],3.2,3,false,b);
  }
  break;
 }
 case 6:{
  const n=[5,7,10][d],f=.105+t*.28;
  let p=polygon(3,r);
  for(let i=0;i<n;i++){
   const b=amount(i,n);
   add(p.map((pt,j)=>between(polygon(3,r)[j],pt,b)),i===0?6.3:4.1,i%3===0?3:2,true,b);
   p=p.map((pt,j)=>between(pt,p[(j+1)%3],f));
   if(Math.hypot(...p[0])<31)break;
  }
  break;
 }
 case 7:{
  const n=[6,9,12][d],groups=5;
  for(let j=0;j<n;j++)for(let i=0;i<groups;i++){
   const b=amount(j*groups+i,n*groups),v=j/(n-1),a=b*(i*TAU/groups+v*.88);
   const span=1.15+t*.86+b*v*.69;
   add([P(r,a),P(r,a+span)],j===0?4.8:d===2?2.45:3.05,j===0?3:j%3===1?1:2,false,b*(1-.26*v));
  }
  break;
 }
 case 8:{
  const n=[3,5,7][d],f=5;
  for(let i=0;i<n;i++){
   const b=amount(i,n),phase=b*i/(n-1),w=phase*(.18+t*.6);
   add(list(240,(_,u)=>{
    const a=TAU*u,rad=r*(.697+.285*cos(f*(a+w)));
    return P(rad*(1-.28*phase),a);
   }),i===0?5:3.45,i%2===0?2:3,true,b);
  }
  break;
 }
 }
 const a=ease(clamp((c.spread-.23)/.77));
 const rim=(p,w,k=2,closed=false)=>push('rim',p,w,k,closed,a);
 const arc=(rr,from,to,w,k)=>{const steps=Math.max(3,Math.ceil((to-from)*30));rim(list(steps+1,i=>P(rr,lin(from,to,i/steps))),w,k)};
 const gem=(rr,x,y,theta)=>[[0,-rr-y],[x,-rr],[0,-rr+y],[-x,-rr]].map(p=>R(p,theta));
 if(c.rim!=='none'){
  const n=c.rim==='compass'?4:c.rim==='plain'?8:6;
  for(let i=0;i<n;i++){
   const q=TAU*i/n,gap=c.rim==='plain'?.041:.095;
   arc(211,q+gap,q+TAU/n-gap,c.rim==='plain'?4.2:5.6,2);
   if(c.rim==='compass'){
    rim([[-23,-205],[0,-230],[23,-205]].map(p=>R(p,q)),5.5,3);
    arc(222,q+.26,q+PI/2-.26,2.6,1);
    rim(gem(211,6,8,q),3.5,2,true);
   }else if(c.rim==='arc'){
    rim(gem(214,13,12,q),5.2,3,true);
    arc(222,q+.23,q+TAU/n-.23,3,1);
   }else rim(gem(211,4,5,q),3.8,3,true);
  }
 }
 const marks=[[[0,9],[0,-8],[-6,-2],[0,-8],[6,-2]], [[-7,-6],[0,7],[7,-6]], [[-6,8],[-6,-6],[6,6],[6,-8]], [[-6,0],[0,9],[6,0],[0,-9],[-6,0]], [[-7,-8],[0,0],[7,-8],[0,0],[0,9]], [[-7,8],[0,-7],[7,8],[0,3],[-7,8]]];
 for(let i=0;i<c.runes;i++){
  const b=TAU*(i+.5)/c.runes;
  push('runes',marks[i%6].map(([x,y])=>R([x,y-185],b)),4,3,false,a);
  const q=TAU*i/c.runes;
  push('runes',[P(185,q-.055),P(185,q+.055)],3.8,1,false,a);
 }
 if(c.heart!=='void'){
  const k=c.heart==='star'?8:4;
  const size=c.index===0?12:16;
  push('heart',list(k,(i,u)=>P(c.heart==='star'&&i%2?size*.32:size,u*TAU)),4.6,3,true,e);
 }
 return L;
}
const points=p=>p.map(v=>v.map(z=>+z.toFixed(2)).join(',')).join(' ');
function svg(input={},settings={}){
 const c=options(input),pal=palette[c.hue],flat=settings.flat,id='geo'+String(settings.id||'').replace(/[^a-z0-9]/gi,'');
 const data=scene(c),size=settings.size||1024;
 const group=Object.entries(data).filter(([k])=>!settings.only||k===settings.only).map(([k,arr])=>'<g data-layer="'+k+'">'+arr.map(({pts,width,tone,closed,alpha})=>{
  const name=closed?'polygon':'polyline';
  return '<'+name+' points="'+points(pts)+'" stroke="'+(flat?'#fff':pal[tone+1])+'" stroke-width="'+width.toFixed(2)+'" opacity="'+alpha.toFixed(3)+'"/>';
 }).join('')+'</g>').join('');
 const glow=!flat&&c.glow>0;
 const filter=glow?'<defs><filter color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="-256" y="-256" width="512" height="512" id="'+id+'">'+[10,3].map((r,i)=>'<feGaussianBlur in="SourceAlpha" stdDeviation="'+(r*(.8+.2*c.glow)).toFixed(2)+'" result="s'+i+'"/><feFlood flood-color="'+pal[i+1]+'" flood-opacity="'+Math.min(1,c.glow*.9)+'"/><feComposite operator="in" in2="s'+i+'" result="b'+i+'"/>').join('')+'<feMerge><feMergeNode in="b0"/><feMergeNode in="b1"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>':'';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="-256 -256 512 512" fill="none" stroke-linecap="round" stroke-linejoin="round"><title>'+schemes[c.index][0]+'</title>'+filter+'<g'+(glow?' filter="url(#'+id+')"':'')+'>'+group+'</g></svg>';
}
const api={options,preset,schemes,palette,names,scene,svg};
if(typeof module!=='undefined')module.exports=api;else root.Geo=api;
})(globalThis);
