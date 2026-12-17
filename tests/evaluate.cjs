const {predictPose,poses,U}=require('../src/core.js'),fs=require('node:fs');
const data=require('../results/features.json');
const tags=[...poses,U];
function evaluate(split,minAngle,maxThumb,fold){
 const a=data.filter(r=>r.split===split).map(r=>({...r,pred:r.n?predictPose(r,minAngle,maxThumb,fold).pred:'miss',base:r.base||'miss'}));
 const matrix=key=>tags.map(truth=>[...tags,'miss'].map(c=>a.filter(r=>r.truth===truth&&r[key]===c).length));
 const n=key=>a.filter(r=>r.truth===r[key]).length;
 return {split,total:a.length,detected:a.filter(r=>r.n).length,base:n('base'),correct:n('pred'),baseMatrix:matrix('base'),matrix:matrix('pred')};
}
const grid=[];
for(const angle of [135,140,145,148,150,155])for(const thumb of [.74,.82,.90,.95,1.02])for(const fold of [.98,1.02,1.05,1.08]){
 grid.push({angle,thumb,fold,correct:evaluate('dev',angle,thumb,fold).correct});
}
if(process.argv.includes('--dev')){
 console.log(grid.sort((a,b)=>b.correct-a.correct).slice(0,15));console.log(evaluate('dev'));
 for(const r of data.filter(r=>r.split==='dev'&&r.n&&predictPose(r).pred!==r.truth))
 console.log(r.name,predictPose(r),Math.round(r.thumb*100),r.bends.map(Math.round),r.reach.map(x=>x.toFixed(1)));
}else{
 if(data.length!==500)throw Error('Incomplete fixture run');
 const summary={labels:[...tags,'miss'],grid,dev:evaluate('dev'),test:evaluate('test')};
 console.log(summary.dev,summary.test);
 fs.writeFileSync('results/photos.json',JSON.stringify(summary,null,2));
}
