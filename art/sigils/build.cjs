const fs=require('fs'),path=require('path');
const S=require('./sigils.js');
const dest=path.resolve(process.argv[2]||'dist');
function write(name,s){
 const file=path.join(dest,name);
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file,s);
}
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
write('SigilStudio.html',read('studio.html').replace('/*LIBRARY*/',()=>read('sigils.js')));
const presets={};
for(const [i,e] of S.elements.entries())for(const [j,f] of S.glyphs.entries()){
 const k='ABC'[i]+(j+1),p=presets[k]=S.recipe(e,f),name=k+'-'+e+'-'+f+'.svg';
 write('SVG/'+name,S.svg(p));
 write('Small/'+name,S.svg({...p,mini:true},{size:256}));
}
write('presets.json',JSON.stringify(presets,null,2));
for(const frame of S.frames.slice(0,-1))write('Parts/Frame/'+frame+'.svg',S.svg({frame},{only:'rim',flat:true}));
for(const figure of S.forms)write('Parts/Figure/'+figure+'.svg',S.svg({figure},{only:'figure',flat:true}));
for(const heart of S.hearts.slice(0,-1))write('Parts/Heart/'+heart+'.svg',S.svg({heart},{only:'heart',flat:true}));
for(const runes of [6,12])write('Parts/Runes/'+runes+'.svg',S.svg({runes},{only:'band',flat:true}));
S.alphabet.forEach((d,i)=>write('Parts/Alphabet/'+String(i+1).padStart(2,'0')+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="-13 -13 26 26" width="128" height="128" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'));
console.log('Built '+dest);
