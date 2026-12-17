const fs=require('fs'),path=require('path');
const G=require('./geometry.js'),W=require('./weave.js'),M=require('./magic.js');
const dir=path.resolve(process.argv[2]||'dist');
function save(fn,body){const target=path.join(dir,fn);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,body)}
let rows=[['编号','元素','主类','技能名','同类配方','设计效果','持续秒数']];
let manifest={};
for(const key of Object.keys(M.book).sort((a,b)=>a.length-b.length||a.localeCompare(b)))for(let form=0;form<3;form++){
 const spells=key.split('').map(e=>({el:+e,form})),r=M.resolve(spells);
 const code='S'+String(rows.length).padStart(2,'0'),name=code+'-'+r.title;
 const lines=W.build(spells);
 rows.push([code,key.split('').map(i=>M.elements[i]).join('＋'),M.kinds[form],r.title,r.source,r.text,r.seconds]);
 save('SVG/'+name+'.svg',W.svg(lines,{id:code}));
 save('Linework/'+name+'.svg',W.svg(lines,{id:code,flat:true}));
 manifest[code]={spells,...r};
}
save('五相技能表.csv','\ufeff'+rows.map(r=>r.map(k=>'"'+k+'"').join(',')).join('\r\n'));
save('recipes.json',JSON.stringify(manifest,null,2));
for(let i=0;i<9;i++)save('Geometry/G0'+(i+1)+'-'+G.schemes[i][0]+'.svg',W.svg(W.simple(G.preset(i)),{id:'geo'+i}));
for(let i=0;i<5;i++){
 const s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 40 40" width="256" height="256" stroke="'+M.colors[i][2]+'" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none">'+W.icon(i).map(p=>'<polyline points="'+p.map(a=>a.join(',')).join(' ')+'"/>').join('')+'</svg>';
 save('Elements/'+M.elements[i]+'.svg',s);
}
console.log(rows.length-1,'skills exported');
