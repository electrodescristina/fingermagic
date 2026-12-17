// Transparent sigils. Layers contain only stroked paths, no painted disc or texture.
const TAU=Math.PI*2;
const tones={fire:['#ffaf63','#fff4aa','#ff3d67','#ff7027'],water:['#57e9ff','#c2fff1','#3976ff','#20ffc5'],bolt:['#d09bff','#ffdffb','#8a55ff','#ff55c5']};
const cache=new Map();
function strokePath(g,pts,closed=false){
 g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
 if(closed)g.closePath();g.stroke();
}
function arc(g,r,x=0,y=0,a=0,b=TAU){
 g.beginPath();g.arc(x,y,r,a,b);g.stroke();
}
function copies(g,n,fn,rot=0){
 g.save();g.rotate(rot);
 for(let i=0;i<n;i++){fn(i);g.rotate(TAU/n)}
 g.restore();
}
function canvas(w,h=w){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function inkStar(g,x,y,size){
 g.save();g.translate(x,y);g.scale(size,size);
 strokePath(g,[[-1,0],[-.16,-.16],[0,-1.3],[.16,-.16],[1,0],[.16,.16],[0,1.3],[-.16,.16]],true);
 g.restore();
}
// Glyph alphabet on a local 6 x 6 grid. Each digit pair is one vertex.
const alphabet=['063060 133353 3666','003360 3336 1454','0615315546 3136','0330633603 3135','00155460 3036','02623602 3036','063060 132325 534345','003366 063360 3036','0613335366 3136 2040','003616 603656 3234','063323 665333 3036','003660 1353 0555','003060 3036 0422 6442','063360 003366 1555','0613335366 2024 4044','063016 603656 3234'];
function rune(g,idx){
 for(const path of alphabet[idx%alphabet.length].split(' ')){
  const points=path.match(/../g).map(a=>[(+a[0]-3)/100,(+a[1]-3)/100]);
  strokePath(g,points);
 }
}
function layer(element,form,part,n,custom=null,mini=false){
 const key=[element,form,part,n,mini].join(':');
 if(!custom&&cache.has(key))return cache.get(key);
 const S=mini?256:768,R=S*.46;
 const cv=canvas(S),g=cv.getContext('2d');
 g.translate(S/2,S/2);g.scale(R,R);g.lineCap=g.lineJoin='round';
 const [main,white,cold,hot]=tones[element];
 const spectrum=g.createLinearGradient(-.74,-.76,.76,.74);
 [cold,main,white,hot,cold].forEach((c,i)=>spectrum.addColorStop(i/4,c));
 const style=(width,col=main,opacity=1)=>{g.globalAlpha=opacity;g.strokeStyle=col;g.lineWidth=width*(mini?.006:.0033)};
 const polar=(fn,steps=660)=>{
  const ps=[];for(let i=0;i<=steps;i++)ps.push(fn(i/steps*TAU));
  strokePath(g,ps,true);
 };
 const mult=element==='fire'?3:element==='bolt'?5:4;
 if(part===0){
  style(1.45,spectrum,.95);arc(g,.974);arc(g,.80);
  style(.7,main,.8);arc(g,.951);arc(g,.775);
  if(!mini){
   copies(g,n*12,i=>{
    style(i%3?.74:1.15,i%3?main:white,.8);
    strokePath(g,[[.974,0],[i%3?.986:.998,0]]);
   });
   copies(g,n*4,i=>{
    g.save();g.translate(.875,0);g.rotate(Math.PI/2);
    style(1.28,i%4?main:white,.98);rune(g,i+mult+(form==='line'?1:4));g.restore();
   });
  }
  copies(g,n,i=>{
   style(1.15,white,.94);
   strokePath(g,[[.936,0],[.883,.025],[.825,0],[.883,-.025]],true);
   style(.84,hot,.98);arc(g,.014,.88);arc(g,.742,0,0,.06,TAU/n-.06);
  },Math.PI/(4*n));
 }else if(part===1){
  if(custom){
   // Radial weaving of the actual gesture, with alternating reflections.
   copies(g,n,i=>{
    for(const side of [1,-1]){
     style(1.08,spectrum,.84);
     strokePath(g,custom.map(([x,y])=>[x*side,y]));
     style(.74,side<0?cold:hot,.6);
     strokePath(g,custom.map(([x,y])=>[(x*.82+.036)*side,y*.90]));
    }
   });
  }else if(form==='line'){
   // Three rotating vectors trace a rosette with long, nearly straight crossings.
   for(let j=0;j<6;j++){
    const a=.43+j*.023,b=.708-a;
    style(j===0||j===5?1.15:.8,j===0?white:spectrum,.84);
    polar(t=>[a*Math.cos(t)+b*Math.cos((1-n)*t)+.049*Math.cos((1+n)*t),
     a*Math.sin(t)+b*Math.sin((1-n)*t)+.049*Math.sin((1+n)*t)]);
   }
   copies(g,n,()=>{style(.83,main,.92);strokePath(g,[[.695,0],[.276,.249],[.078,0],[.276,-.249]],true)});
  }else if(form==='pillar'){
   copies(g,n,()=>{
    for(let j=0;j<6;j++){
     const spread=.05+j*.035;
     style(j===5?1.22:.8,j===5?white:spectrum,.84);
     strokePath(g,[[.756,0],[.395,spread*.6],[.06,spread],[-.36,0],[.06,-spread],[.395,-spread*.6]],true);
    }
    style(1,main);strokePath(g,[[.75,0],[.566,.042],[.477,0],[.566,-.042]],true);
   });
  }else{
   copies(g,n,()=>{
    for(let j=0;j<5;j++){
     const a=.298+j*.021;
     style(j===0?1.26:.75,j===0?white:spectrum,.78);
     g.beginPath();g.ellipse(.75-a,0,a,.156+.028*j,0,0,TAU);g.stroke();
    }
   });
   style(1,spectrum,.76);
   polar(t=>[.47*Math.cos(t)+.135*Math.cos((n+1)*t),.47*Math.sin(t)+.135*Math.sin((n+1)*t)]);
  }
 }else{
  const k=element==='water'?7:element==='fire'?5:9;
  style(1.22,spectrum,.98);
  const a=form==='pillar'?.32:.26;
  polar(t=>[a*Math.cos(t)+.092*Math.cos((k+1)*t),a*Math.sin(t)+.092*Math.sin((k+1)*t)]);
  style(1.1,white,.97);arc(g,.104);arc(g,.133);
  copies(g,k,()=>{style(1.15,main);strokePath(g,[[.019,0],[.116,.038],[.202,0],[.116,-.038]],true)});
  style(1.24,white);arc(g,.031);
  copies(g,n,()=>{
   style(1.35,white,.94);inkStar(g,.747,0,.032);
   style(.98,hot,.94);strokePath(g,[[.55,0],[.58,.018],[.61,0],[.58,-.018]],true);
  });
 }
 // Bake two radii of light falloff once; composite the transparent path layers at runtime.
 const out=canvas(S),o=out.getContext('2d');
 for(const [r,a] of [[S/62,.84],[S/260,.94],[0,1]]){
  o.filter=r?'blur('+r+'px)':'none';o.globalAlpha=a;o.drawImage(cv,0,0);
 }
 if(!custom){
  if(cache.size>=45)cache.delete(cache.keys().next().value);
  cache.set(key,out);
 }
 return out;
}
function petals(e,f){
 return ({fire:[8,6,9],water:[9,8,12],bolt:[7,9,10]})[e][['line','pillar','ring'].indexOf(f)]||8;
}
function weave(points,box,n){
 const p=resample(smooth(points,3),52);
 const angle=Math.atan2(p.at(-1).y-p[0].y,p.at(-1).x-p[0].x);
 const cs=Math.cos(angle),sn=Math.sin(angle);
 return p.map((q,i)=>{
  const u=i/(p.length-1);
  const x=(q.x-box.x)/box.size,y=(q.y-box.y)/box.size;
  const r=clamp(.38+.44*(cs*x+sn*y)+.184*Math.sin(Math.PI*u),.09,.73);
  const a=TAU/n*(.82*u+.79*(-sn*x+cs*y)-.41);
  return [r*Math.cos(a),r*Math.sin(a)];
 });
}
function sigil(g,x,y,r,element,form,t,glow=true,n=petals(element,form),shape=null,spin=1,angle=0){
 if(r<=.1)return;
 const size=2*r/.92;
 for(let j=0;j<3;j++){
  g.save();g.translate(x,y);
  const speed=[.069,-.117,.198][j];
  g.rotate(angle+spin*(t*speed+Math.sin(t*.53)*.047*j));
  const img=j===1&&shape?shape:layer(element,form,j,n,null,!glow);
  g.drawImage(img,-size/2,-size/2,size,size);g.restore();
 }
}
function sky(w,h){
 const bg=canvas(w,h),g=bg.getContext('2d');
 const b=g.createRadialGradient(w*.5,h*.44,h*.04,w*.5,h*.44,h*.78);
 b.addColorStop(0,'#0d1230');b.addColorStop(.55,'#070b1c');b.addColorStop(1,'#04060f');
 g.fillStyle=b;g.fillRect(0,0,w,h);
 let seed=631;
 for(let i=0;i<400;i++){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  g.strokeStyle=i%2?'#8986db':'#6cbbd9';g.globalAlpha=.16+.48*rand();g.lineWidth=.7;
  if(i%24===0)inkStar(g,w*rand(),h*rand(),1.5+rand()*2.6);
  else arc(g,.28+rand()*.56,w*rand(),h*rand());
 }
 return bg;
}
function liveWeave(g,path,n,col){
 const box=bounds(path);if(box.size<12)return;
 const p=weave(path.slice(-160),box,n);
 g.save();g.translate(box.x,box.y);g.scale(box.size/2,box.size/2);
 g.strokeStyle=col;g.lineWidth=2/box.size;g.globalAlpha=.66;
 copies(g,n,()=>{strokePath(g,p);strokePath(g,p.map(([x,y])=>[-x,y]))});
 g.globalAlpha=.3;g.setLineDash([.017,.027]);arc(g,1);g.restore();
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
