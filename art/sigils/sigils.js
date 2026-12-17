/** Gesture Mage | vector art study. All paths are original and unfilled.
 * Coordinates: center (0,0), outer circumference r=210, viewBox +/-256.
 * This library has no network or model dependencies.
 */
(function(root){
'use strict';
const hues={
 fire:['#ff6133','#ffad49','#ffecd0','#ff8545','#fff8d4'],
 water:['#1396ff','#38ebff','#d4fffe','#48fbd5','#f4ffff'],
 bolt:['#8345ff','#ca8bff','#ffdefe','#ac81ff','#fff8ff'],
 pearl:['#8ba6ed','#d1e4ff','#f5faff','#bad8fe','#ffffff']
};
const names={
 fire:'火',water:'水',bolt:'雷',pearl:'月白',
 line:'日轮',pillar:'星芒',ring:'月华',tide:'流汐',mirror:'棱镜',lotus:'莲灯',
 orbit:'弦月',compass:'罗盘',seal:'星钥',none:'无',
 flame:'焰心',drop:'水滴',spark:'闪电',diamond:'星核'
};
const defaults={frame:'orbit',figure:'ring',heart:'drop',hue:'water',runes:6,weight:1,glow:1,mini:false};
const forms=['line','pillar','ring','tide','mirror','lotus'];
const hearts=['flame','drop','spark','diamond','none'];
const frames=['orbit','compass','seal','none'];
const elements=['fire','water','bolt'];
const glyphs=['line','pillar','ring'];
function recipe(element,gesture){
 const i=elements.indexOf(element),j=glyphs.indexOf(gesture);
 return {...defaults,hue:element,figure:gesture,frame:['compass','seal','orbit'][j],heart:hearts[i],runes:[6,12,6][j]};
}
function config(arg={}){
 const c={...defaults,...arg};
 const lim=(v,min,max)=>Math.min(Math.max(+v||0,min),max);
 return {frame:frames.includes(c.frame)?c.frame:'orbit',hue:Object.hasOwn(hues,c.hue)?c.hue:'water',
  heart:hearts.includes(c.heart)?c.heart:'drop',figure:[...forms,'none'].includes(c.figure)?c.figure:'ring',
  runes:[0,6,12].includes(+c.runes)?+c.runes:6,weight:lim(c.weight,.68,1.55),glow:lim(c.glow,0,1.55),mini:!!c.mini};
}
const path=d=>'<path d="'+d+'"/>';
const circle=r=>'<circle r="'+r+'"/>';
const group=(inside,transform)=>'<g transform="'+transform+'">'+inside+'</g>';
const copies=(n,inside,offset=0)=>Array.from({length:n},(_,j)=>group(typeof inside==='function'?inside(j):inside,'rotate('+(offset+j*360/n)+')')).join('');
const pt=(r,a)=>[r*Math.sin(a*Math.PI/180),-r*Math.cos(a*Math.PI/180)].map(x=>+x.toFixed(3)).join(' ');
const arc=(r,a,b)=>path('M'+pt(r,a)+'A'+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+pt(r,b));
const diamond=(r,x,y)=>path('M0 '+(-r-y)+'L'+x+' '+(-r)+' 0 '+(-r+y)+' '+(-x)+' '+(-r)+'Z');
const alphabet=[
 'M-7 -8L0 -2 7 -8M0 -2V9M-5 4H5',
 'M0 -10L7 0 0 10 -7 0Z',
 'M-7 6V-6L0 0 7 -6V6',
 'M-6 -7L6 7M6 -7L-6 7M0 0V10',
 'M-6 -5L0 -10 6 -5M0 -10V9M-5 3H5',
 'M-7 -6L0 9 7 -6M-4 0H4',
 'M0 -10V10M-7 4L7 -4M-6 -5L0 -10 6 -5',
 'M-6 -8L6 0 -6 8M-6 -8V8',
 'M-6 8V-6L0 -10 6 -6V8M-6 0H6',
 'M-7 -7L7 7M-7 7L7 -7M-4 -9H4',
 'M-7 -8V-2L0 3 7 -2V-8M0 3V10',
 'M-7 8L0 -9 7 8M0 -1V8'
];
function geometry(input){
 const c=config(input), mini=c.mini;
 const lines=(w,s,col='main')=>'<g data-tone="'+col+'" stroke-width="'+(w*c.weight*(mini?1.18:1)).toFixed(2)+'">'+s+'</g>';
 const key=(w,s)=>lines(w,s,'key'),sub=(w,s)=>lines(w,s,'sub');
 const rim={
  orbit:()=>lines(7,copies(4,arc(210,7,83)))+
   key(5.5,copies(4,diamond(217,14,12)))+
   (mini?'':sub(3.6,copies(4,arc(222,25,65)))),
  compass:()=>lines(7.4,copies(4,arc(207,11,79)))+
   key(6,copies(4,path('M-30 -199L0 -230 30 -199M-12 -203L0 -214 12 -203')))+
   (mini?'':sub(4,copies(4,arc(218,24,42)+arc(218,48,66)+group(diamond(218,4,5),'rotate(45)')))),
  seal:()=>lines(7,copies(6,arc(210,7,53)))+key(5.8,copies(6,diamond(215,17,11)))+
   (mini?'':sub(3.8,copies(6,arc(222,13,47)))),
  none:()=>''
 }[c.frame]();
 let band='';
 if(c.runes&&!mini){
  const n=c.runes;
  const runes=copies(n,i=>group(path(alphabet[i*(12/n)]),'translate(0 -184)'),180/n);
  band=key(4.2,runes);
  if(n===6)band+=sub(3.7,copies(6,arc(184,8,21)+arc(184,39,52)));
  if(n===12)band+=sub(3.8,copies(12,arc(184,-2.4,2.4)));
 }
 // The middle annulus and central 96-unit opening never share paths.
 const figure={
  ring:()=>lines(7.4,copies(6,path('M0 -157C-47 -130 -45 -87 0 -57C45 -87 47 -130 0 -157Z')))+
   key(5.2,copies(6,diamond(119,9,18),30))+(mini?'':sub(4,copies(6,arc(158,12,48)))),
  line:()=>lines(7.8,copies(2,path('M-155 0Q-118 -13 -86 -24L-57 0 -86 24Q-118 13 -155 0Z')))+
   lines(7.2,copies(2,path('M-99 -51Q-38 -70 0 -151Q38 -70 99 -51Q44 -55 0 -56Q-44 -55 -99 -51Z')))+
   key(5.8,copies(4,diamond(133,10,24),45))+
   (mini?'':sub(4,copies(2,arc(156,-30,-10)+arc(156,10,30)))+key(4.3,copies(2,path('M0 -111V-78')))),
  pillar:()=>lines(7.3,copies(2,path('M0 -159L29 -84 0 -55 -29 -84Z')))+
   lines(7,copies(2,path('M-134 0L-79 -23 -55 0 -79 23Z')))+
   key(5.8,copies(4,path('M0 -145L15 -92 0 -69 -15 -92Z'),45))+
   (mini?'':sub(4,copies(2,path('M0 -116V-85')))+sub(4.2,copies(4,arc(151,10,33)+arc(151,57,80)))),
  tide:()=>lines(7.5,copies(3,path('M0 -157C69 -156 115 -86 80 -26C80 -65 46 -98 10 -93C-22 -89 -43 -65 -47 -39C-63 -84 -39 -131 0 -157Z')))+
   (mini?'':key(5,copies(3,diamond(134,9,16),66))),
  mirror:()=>lines(7.5,copies(3,path('M-71 -32L0 -157 71 -32L0 -61Z')))+
   key(5.6,copies(3,path('M-39 -111L0 -142 39 -111M-13 -92L0 -109 13 -92'),60))+
   (mini?'':sub(3.8,copies(3,arc(158,19,46)+arc(158,74,101)))),
  lotus:()=>lines(7.2,copies(4,path('M0 -158C-7 -128 -49 -119 -49 -83Q-49 -60 0 -56Q49 -60 49 -83C49 -119 7 -128 0 -158Z')))+
   key(5.6,copies(4,path('M0 -137C-17 -116 -14 -92 0 -80C14 -92 17 -116 0 -137Z'),45))+
   (mini?'':sub(4,copies(4,path('M-11 -85L0 -105 11 -85')))),
  none:()=>''
 }[c.figure]();
 const heart={
  flame:()=>key(7.4,path('M-4 36C-36 25 -35 -1 -19 -15Q-19 -2 -10 0C2 -10 5 -25 -2 -39C27 -23 44 17 6 36Q18 13 3 4Q-10 17 -4 36Z')),
  drop:()=>key(7.4,path('M0 -38C-6 -24 -29 -2 -29 11A29 27 0 0 0 29 11C29 -2 6 -24 0 -38Z'))+(mini?'':lines(5,path('M-14 9Q-14 21 -2 23'))),
  spark:()=>key(7.5,path('M10 -39L-28 5 -4 5 -12 39 28 -7 4 -7Z')),
  diamond:()=>key(7,path('M0 -38Q4 -6 32 0Q4 6 0 38Q-4 6 -32 0Q-4 -6 0 -38Z')),
  none:()=>''
 }[c.heart]();
 return {rim,band,figure,heart};
}
function svg(input={},options={}){
 const c=config(input),id=String(options.id||'gm').replace(/[^a-zA-Z0-9_-]/g,'');
 const colors=hues[c.hue],size=options.size||1024,parts=geometry(c);
 const only=options.only,flat=!!options.flat;
 const layers=Object.entries(parts).filter(([k])=>!only||k===only).map(([k,s])=>{
  const a=Number(options.angles?.[k])||0;
  return '<g data-part="'+k+'" transform="rotate('+a+')">'+s+'</g>';
 }).join('').replaceAll('data-tone="main"','stroke="'+(flat?'#ffffff':'url(#'+id+'ink)')+'"')
 .replaceAll('data-tone="key"','stroke="'+(flat?'#ffffff':colors[4])+'"')
 .replaceAll('data-tone="sub"','stroke="'+(flat?'#ffffff':colors[1])+'"');
 const ink='<linearGradient id="'+id+'ink" gradientUnits="userSpaceOnUse" x1="-144" y1="-132" x2="128" y2="160">'+[1,2,1,3,2].map((j,i)=>'<stop offset="'+25*i+'%" stop-color="'+colors[j]+'"/>').join('')+'</linearGradient>';
 const beam=flat||!c.glow?'':'<filter id="'+id+'light" filterUnits="userSpaceOnUse" x="-256" y="-256" width="512" height="512" color-interpolation-filters="sRGB">'+
 [ [10.3,0,.82],[3.15,1,.78] ].map(([blur,j,opacity])=>'<feGaussianBlur in="SourceAlpha" stdDeviation="'+(blur*(.68+.32*c.glow)).toFixed(2)+'" result="b'+j+'"/><feFlood flood-color="'+colors[j]+'" flood-opacity="'+Math.min(1,opacity*c.glow)+'"/><feComposite in2="b'+j+'" operator="in" result="l'+j+'"/>').join('')+
 '<feMerge><feMergeNode in="l0"/><feMergeNode in="l1"/>'+'<feMergeNode in="SourceGraphic"/></feMerge></filter>';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-256 -256 512 512" width="'+size+'" height="'+size+'" fill="none" stroke-linejoin="round" stroke-linecap="round"><title>'+names[c.hue]+' · '+names[c.figure]+'</title><defs>'+(flat?'':ink)+beam+'</defs><g'+(beam?' filter="url(#'+id+'light)"':'')+'>'+layers+'</g></svg>';
}
const api={config,recipe,geometry,svg,hues,names,defaults,forms,frames,hearts,elements,glyphs,alphabet};
if(typeof module!=='undefined')module.exports=api;else root.Sigils=api;
})(globalThis);
