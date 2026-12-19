// Original astronomical diagrams. All drawing units are relative to a 430-unit radius.
// Layers are rasterized once, then turned at independent speeds.
const Sigils=(()=>{
const tau=Math.PI*2,pi=Math.PI,S=Math.sin,C=Math.cos;
const colors=[
 ['#ff354c','#ff793d','#ffd077','#fff6cb','#f8592b'],
 ['#2866ff','#2acfff','#79faff','#ecfffe','#198af6'],
 ['#7634fc','#bc65ff','#ff9af9','#fff2ff','#ae32f6'],
 ['#ff9060','#ffcf64','#fff2b0','#fffef7','#ff902a']
];
const names=[['烬羽流星','焚天圣槊','日冕绽放','流火刻印'],['沧海弦月','霜晶之矢','沧溟莲华','潮汐刻印'],['雷鸣星轨','天隙断光','紫电天枢','雷霆刻印'],['星海归一']];
const cv=(w=920,h=w)=>{const b=document.createElement('canvas');b.width=w;b.height=h;return b};
const icons=['0614325056 003060 3236','003060 1626364656 3035','0623336066 203640','062635462660 3034','0603306366 1646 3136','003326 603346','0316365663 3330','203646 663300 603306','0330633603 3036','063036 6033 1646','0016265660 3036','00066066 203640','0310316063 0363 3136','033066 603306 233343','063060 3036 1343','0016365660 3033 063363'];
const cache=new Map();
const repeats=[[6,6,9,7],[8,6,8,9],[5,8,7,8],[12,12,12,12]];
function build(e,form,part,custom,mini=false){
 const col=colors[e],n=repeats[e][form]||8;
 const size=mini?204:900,R=size/1024,canvas=cv(size),g=canvas.getContext('2d');
 g.translate(size/2,size/2);g.scale(R,R);g.lineJoin='round';g.lineCap='round';
 const spectrum=g.createConicGradient(-pi*.5,0,0);
 [col[3],col[1],col[2],col[1],col[3],col[2],col[1],col[2],col[3]].forEach((c,i)=>spectrum.addColorStop(i/8,c));
 const jewel=g.createLinearGradient(-300,-130,230,260);
 [col[1],col[3],col[2],col[1],col[3]].forEach((c,i)=>jewel.addColorStop(i/4,c));
 function pen(w=2,c=2,a=1){g.lineWidth=w*(mini?1.56:1);g.strokeStyle=g.fillStyle=typeof c==='number'?col[c]:c;g.globalAlpha=a}
 function path(ps,join=false){g.beginPath();ps.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(join)g.closePath();g.stroke()}
 function ring(r,x=0,y=0,start=0,end=tau){g.beginPath();g.arc(x,y,r,start,end);g.stroke()}
 function ellipse(x,y,w,h,b=0){g.beginPath();g.ellipse(x,y,w,h,b,0,tau);g.stroke()}
 function rad(count,fn,start=0){
  g.save();g.rotate(start);for(let j=0;j<count;j++){fn(j);g.rotate(tau/count)}g.restore();
 }
 const P=(r,a)=>[r*C(a),r*S(a)];
 const seq=(k,f)=>Array.from({length:k},(_,i)=>f(i,tau*i/k));
 function poly(k,r,step=1,angle=0){path(seq(k,(i,t)=>P(r,t*step+angle)),true)}
 function loz(x,y,w,h,fill=false){
  path([[x-w,y],[x,y-h],[x+w,y],[x,y+h]],true);if(fill)g.fill()
 }
 function flare(x,y,r){
  path([[x-r,y],[x-r*.16,y-r*.16],[x,y-r*.67],[x+r*.16,y-r*.16],[x+r,y],[x+r*.16,y+r*.16],[x,y+r*.67],[x-r*.16,y+r*.16]],true);g.fill();
 }
 function curve(points){g.beginPath();g.moveTo(...points[0]);for(const a of points.slice(1))g.bezierCurveTo(...a);g.stroke()}
 function harmonic(r,w,k,spin=1,shift=0){
  path(seq(440,(_,t)=>[r*C(t)+w*C((k*spin+1)*t+shift),r*S(t)+w*S((k*spin+1)*t+shift)]),true)
 }
 function glyph(j){
  for(const a of icons[j%icons.length].split(' '))path(a.match(/../g).map(v=>[(+v[0]-3)*3,(+v[1]-3)*3.4]));
 }
 const gold='#ffdd91';
 if(part===0){
  pen(1.3,1,.57);ring(441);
  pen(2.9,spectrum);ring(426);ring(352);
  pen(1.3,2,.79);ring(419);ring(361);ring(330);
  rad(12,(i)=>{
   pen(2.2,i%3===0?3:1);ring(435,0,0,.035,tau/12-.035);
   pen(1.7,spectrum,.94);ring(340,0,0,.09,tau/12-.09);
   pen(1.6,2);loz(332,0,17,6);pen(1.7,3);ring(4,331);
   pen(1.8,2);loz(391,0,25,11);
   pen(1.3,i%3?3:gold);loz(391,0,11,4,true);
   if(i%3===0){pen(2,3);path([[414,-12],[449,0],[414,12]]);loz(449,0,10,3,true)}
  },pi/12);
  if(!mini){
   rad(180,i=>{pen(i%5?1.3:2.4,i%5?2:3,i%5?.62:.91);path([[426,0],[i%5?432:441,0]])});
   rad(60,i=>{
    if(i%5===0)return;
    g.save();g.translate(390,0);g.rotate(pi/2);
    pen(2.6,i%3?2:3,.96);glyph(i*3+4*e+form);g.restore();
   },pi/12);
  }
  rad(4,()=>{
   pen(2,spectrum);path([[325,-28],[314,0],[325,28]]);pen(1.3,3);flare(317,0,10);
  });
 }else if(part===1){
  if(custom){
   rad(n,()=>{for(let j=0;j<2;j++){
    g.save();if(j)g.scale(1,-1);
    pen(2.9,j?jewel:spectrum,.95);path(custom);
    g.scale(.86,.84);g.rotate(.045);pen(1.45,j?1:3,.79);path(custom);g.restore();
   }});
  }else if(e===1&&form===2){
   // Water lotus. Twin cusps, eight hollow drops and a fine lace caustic.
   rad(8,()=>{
    for(const s of [-1,1]){
     g.save();g.scale(1,s);
     pen(2.7,jewel);curve([[56,0],[142,-20,244,-118,315,0]]);
     pen(1.72,2);curve([[73,0],[151,8,228,-92,315,0]]);
     pen(1.8,1);curve([[80,0],[175,-6,255,-64,287,0]]);
     pen(1.6,3,.88);curve([[130,0],[171,-10,230,-46,259,0]]);g.restore();
    }
    pen(2.1,2);loz(238,0,42,12);pen(1.6,3);flare(239,0,12);
    pen(1.6,3);loz(298,0,12,4,true);
   });
   rad(8,()=>{
    pen(1.65,1,.95);curve([[96,0],[190,23,238,43,287,0],[238,-43,190,-23,96,0]]);
    pen(1.9,spectrum);loz(259,0,51,15);pen(2.6,3);ring(6,259);
    pen(1.4,3);path([[164,0],[219,0]]);
   },pi/8);
   pen(2,spectrum,.9);harmonic(177,43,8,-1,pi);
  }else if(form===0){
   if(e===0){
    rad(n,()=>{
     for(let j=0;j<4;j++){
      const b=j*12;pen(j===0?3:1.65,j===0?jewel:spectrum,.95);
      curve([[306,4],[178,-28+b*.25,109,90+b,51,0],[143,-117+b,248,-168+b,306,4]]);
     }
     pen(2.4,3);path([[297,6],[257,12],[288,-16]]);
     pen(1.5,2);loz(213,36,26,8);
    });
   }else if(e===1){
    rad(8,()=>{
     for(let j=0;j<3;j++){
      pen(j?1.8:3,j?2:spectrum,.9);
      curve([[306-j*9,0],[221,-135+j*13,83,-78,-85,0],[83,78,221,135-j*13,306-j*9,0]]);
     }
     pen(2,3);loz(254,0,41,10);pen(1.3,3);flare(254,0,9);
    });
    pen(1.7,1);poly(8,314,3,pi/8);
   }else{
    pen(4,spectrum);poly(5,312,2);
    pen(2,3);poly(5,286,2);pen(1.6,2);poly(5,242,2,pi/5);
    rad(5,()=>{pen(2,jewel);path([[110,-30],[308,0],[110,30],[157,0]],true);
     pen(2.1,3);loz(214,0,41,10);flare(213,0,9);
     pen(1.9,1);ring(102,185,0);pen(2.1,2);loz(247,0,65,32);
    },pi/5);
   }
  }else if(form===1){
   rad(n,()=>{
    pen(3,spectrum);path([[316,0],[231,-45],[115,-18],[53,0],[115,18],[231,45]],true);
    pen(1.8,3);path([[299,0],[211,-27],[124,0],[211,27]],true);
    pen(2,2);path([[275,0],[103,0]]);pen(2.1,3);loz(227,0,33,12);
    pen(1.6,jewel);path([[112,-22],[206,-85],[276,-67],[314,0],[276,67],[206,85],[112,22]]);
    if(e===0){pen(2.25,3);path([[134,18],[212,97],[160,90],[192,148]])}
    if(e===1){pen(2.2,2);path([[185,0],[236,-66],[195,-53],[243,-95]]);path([[185,0],[236,66],[195,53],[243,95]])}
    if(e===2){pen(2.7,3);path([[135,22],[218,98],[188,41],[274,90]])}
   });
   if(e===0){pen(2,2);poly(3,317);poly(3,317,1,pi)}
   if(e===1){pen(2.2,spectrum);poly(6,288);poly(6,248,1,pi/6)}
   if(e===2){pen(2,spectrum);poly(8,309,3,pi/8)}
  }else if(e===0){
   for(let j=0;j<4;j++){
    pen(j===0?3:1.65,j===0?3:spectrum,.94);harmonic(192+j*12,122-j*12,n,-1,.05*j);
   }
   rad(n,()=>{
    pen(2.8,jewel);path([[76,0],[194,61],[283,0],[194,-61]],true);
    pen(1.6,3);loz(217,0,61,22);flare(218,0,10);
    pen(2.5,1);curve([[118,0],[176,94,267,-134,313,0]]);
   });
  }else{
   for(let i=0;i<3;i++){
    pen(i?1.8:3,spectrum);poly(n,311-i*18,e===2?3:5,i*.013);
   }
   rad(n,()=>{
    pen(1.75,jewel);ellipse(190,0,120,42);
    pen(2.5,3);loz(247,0,63,14);
    pen(1.8,2);ring(12,213);pen(1.8,3);flare(268,0,9);
   });
   pen(2,spectrum);harmonic(170,48,n);
  }
 }else if(part===2){
  const a=e===0?6:e===2?5:8;
  pen(2.7,spectrum);ring(105);ring(73);
  pen(1.4,3);ring(98);ring(79);
  rad(a,()=>{
   pen(2,jewel);loz(93,0,50,19);
   pen(1.7,3);loz(126,0,20,6,true);
   pen(1.5,2);ring(4,57);
  });
  pen(1.4,3);poly(a,72,1,pi/a);poly(a,62);
  pen(2.3,spectrum);path(seq(16,(i,t)=>P(i%2?18:i%4?43:61,t)),true);
  pen(1.7,3);flare(0,0,27);
  rad(a,()=>{pen(1.7,3);flare(327,0,12);pen(1.45,2);loz(303,0,17,6)});
 }else{
  rad(4,()=>{
   pen(1.8,spectrum);ring(455,0,0,.06,1.49);pen(1.3,2,.9);ring(466,0,0,.30,1.23);
   pen(2.6,3);loz(455,0,24,12);pen(1.3,gold);flare(455,0,10);
   pen(1.3,3);ring(4,456,23);ring(4,456,-23);
   g.rotate(pi/4);pen(1.7,spectrum);loz(458,0,43,9);
   pen(1.7,3);flare(458,0,16);
  });
 }
 // Pre-bake bloom on small buffers. No live, full-screen blur in the hand loop.
 const out=cv(size),o=out.getContext('2d'),small=cv(Math.ceil(size*.36)),b=small.getContext('2d');
 b.drawImage(canvas,0,0,small.width,small.height);
 b.globalCompositeOperation='source-in';b.fillStyle=col[4];b.fillRect(0,0,small.width,small.height);
 o.globalCompositeOperation='lighter';
 for(const [blur,alpha] of (mini?[[3,.82]]:[[13,1],[5,1],[2.5,.56]])){
  o.filter='blur('+blur+'px)';o.globalAlpha=alpha;o.drawImage(small,0,0,size,size);
 }
 o.filter='none';o.globalAlpha=1;o.drawImage(canvas,0,0);
 return out;
}
const baked={};
function preload(){
 const tag=document.getElementById('plates');if(!tag)return Promise.resolve();
 return Promise.all(Object.entries(JSON.parse(tag.textContent)).map(async ([id,webp])=>{
  const img=new Image();img.src='data:image/webp;base64,'+webp;
  try{await img.decode();baked[id]=img}catch{}
 }));
}
function get(e,f,k,custom=null,mini=false){
 if(k===1&&custom)return custom;
 const id=[e,k===1?f:0,k].join('');
 if(baked[id])return baked[id];
 const key=[e,k===1?f:0,k,mini].join(':');
 if(!cache.has(key)){
  if(cache.size>28)cache.delete(cache.keys().next().value);
  cache.set(key,build(e,f,k,null,mini));
 }
 return cache.get(key);
}
function personalSeed(p,b,e){
 const a=Ink.resample(p,90),n=repeats[e][3];
 return a.map((q,i)=>{
  const s=i/(a.length-1),u=(q.x-b.x)/b.s,v=(q.y-b.y)/b.s;
  const r=Ink.clamp(180+169*u-87*v+54*S(s*pi),88,307);
  return [r*C((v+.57*s-.28)*tau/n),r*S((v+.57*s-.28)*tau/n)];
 });
}
function personal(p,b,e){
 return build(e,3,1,personalSeed(p,b,e));
}
function paint(g,x,y,r,e,f,age,t,custom=null,opacity=1,mini=false){
 const col=colors[e],sz=r*1024/430;
 if(r<1)return;
 g.save();g.translate(x,y);g.globalAlpha=opacity;
 const glow=g.createRadialGradient(0,0,r*.03,0,0,r*1.34);
 glow.addColorStop(0,col[1]+'88');glow.addColorStop(.16,col[0]+'25');glow.addColorStop(.52,'#03092729');glow.addColorStop(.77,col[4]+'35');glow.addColorStop(1,col[4]+'00');
 g.fillStyle=glow;g.fillRect(-1.38*r,-1.38*r,2.76*r,2.76*r);
 for(const k of [0,1,2,3]){
  if(mini&&k===3)continue;
  const u=Ink.clamp((age-[.05,.13,0,.25][k])/(k===2?.52:.80));
  if(!u)continue;
  const b=1+(u-1)**3*2.55+(u-1)**2*1.55;
  const scale=.1+.90*b;
  g.save();g.globalAlpha=opacity*Math.min(1,u*3.6);
  g.rotate(t*[.058,-.101,.17,-.042][k]+(1-u)**2*(k%2?1.28:-1.42));
  const d=sz*scale;
  g.drawImage(get(e,f,k,custom,mini),-d/2,-d/2,d,d);
  g.restore();
 }
 g.restore();
}
return {paint,colors,names,get,cv,personal,personalSeed,repeats,preload};
})();
