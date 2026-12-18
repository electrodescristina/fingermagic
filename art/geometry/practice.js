// The target is a prompt. The app never infers the user's intention from its own output.
const PROMPTS=[
 ['竖线',0,'从上往下画一条直线','M24 7V41'],
 ['带钩竖线',0,'先向上回一个小勾，再往下画','M17 14Q22 3 25 9L25 41'],
 ['横线',0,'从左向右画一条直线','M6 24H42'],
 ['斜线',0,'从左下向右上画一条直线','M9 39L39 9'],
 ['圆形',1,'画一圈，最后回到起点','M24 7A17 17 0 1 1 23.99 7'],
 ['五角星',2,'一笔交叉画完五条直线，回到起点','M24 4L36 41L5 18H43L12 41Z']
];
class Trials{
 constructor(){this.by={mouse:[],camera:[]};this.source='mouse'}
 get rows(){return this.by[this.source]}
 get index(){return this.rows.length%PROMPTS.length}
 get target(){return PROMPTS[this.index]}
 record(fit,extra={}){
  const [name,expect]=this.target;
  const r={time:new Date().toISOString(),source:this.source,n:this.rows.length+1,
   target:name,expect,pred:fit.shape,ok:fit.shape===expect,trim:fit.trim||0,
   note:fit.reason||'',...extra};
  this.rows.push(r);return r;
 }
 stats(){
  const n=this.rows.length,ok=this.rows.filter(q=>q.ok).length;
  return {n,ok,miss:this.rows.filter(q=>q.manual).length,ratio:n?Math.round(100*ok/n)+'%':'—'};
 }
}
function toCSV(rows){
 return '\ufeff'+rows.map(r=>r.map(c=>'"'+String(c??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
}
class Samples{
 constructor(n=12000){this.limit=n;this.items=[];this.n=0}
 push(t,w,h,raw,ms,pen,mode,down,up,segment){
  const a=raw.Left,b=raw.Right;
  // Boxes use mirrored inference pixels (center x, center y, width, height).
  const columns=q=>q?[q.id,...q.box.map(x=>+x.toFixed(2)),q.state]:Array(6).fill('');
  this.items[this.n%this.limit]=[this.n+1,segment,Math.round(t),mode,w,h,+ms.toFixed(2),pen.state,
    ...columns(b),b?+b.pinch.toFixed(3):'',down,up,...columns(a),elementPose(a),Number(together(a,b))];
  this.n++;
 }
 rows(){
  const i=this.n%this.limit;
  const rows=this.n<=this.limit?this.items:this.items.slice(i).concat(this.items.slice(0,i));
  return [['frame','session','timestamp_ms','mode','width','height','inference_ms','pen_state',
   'pen_id','pen_cx','pen_cy','pen_w','pen_h','pen_fingers','pinch','down','up',
   'selector_id','selector_cx','selector_cy','selector_w','selector_h','selector_fingers','element_pose','fists_near'],...rows];
 }
}

// The exported report is static HTML. It contains only aggregate counts.
function practiceReport(trials){
 const percentage=(a,b)=>b?(a/b*100).toFixed(1)+'%':'—';
 const section=(rows,title)=>{
  if(!rows.length)return '';
  const n=rows.length,correct=rows.filter(r=>r.ok).length,missing=rows.filter(r=>r.manual).length;
  const rejects=rows.filter(r=>r.pred<0&&!r.manual).length;
  const stats=[['已记录',n],['符合提示',correct],['类别命中率',percentage(correct,n)],['未识别',rejects],['手动漏检',missing]];
  const bars=PROMPTS.map(([name])=>{
   const subset=rows.filter(r=>r.target===name);
   const num=subset.filter(r=>r.ok).length,ratio=percentage(num,subset.length);
   return '<div class="bar"><span>'+name+'</span><div><i style="width:'+(subset.length?ratio:'0')+'"></i></div><strong>'+num+' / '+subset.length+'</strong><em>'+ratio+'</em></div>';
  }).join('');
  const matrix=['直线','圆形','五角星'].map((name,i)=>{
   const group=rows.filter(r=>r.expect===i);
   const cells=[0,1,2,-1,-2].map(j=>'<td class="'+(j===i?'hit':'')+'">'+group.filter(r=>(r.manual?-2:r.pred)===j).length+'</td>').join('');
   return '<tr><th>'+name+'</th>'+cells+'</tr>';
  }).join('');
  return '<section><h2>'+title+'</h2><div class="stats">'+stats.map(([k,v])=>'<span>'+k+'<b>'+v+'</b></span>').join('')+'</div><h3>按提示动作统计</h3>'+bars+
   '<h3>类别混淆矩阵</h3><table><thead><tr><th>目标 ＼ 结果</th><th>直线</th><th>圆形</th><th>五角星</th><th>未识别</th><th>手动漏检</th></tr></thead><tbody>'+matrix+'</tbody></table></section>';
 };
 return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>五相阵纹 · 试笔结果</title><style>'+
 'body{max-width:860px;margin:auto;padding:4vw;color:#172b40;background:#f4f7fa;font:15px/1.6 system-ui,sans-serif}header{color:#267370;letter-spacing:2px}h1,h2,h3{margin:12px 0}p{color:#4b6276}section{background:white;border:1px solid #d5dfeb;border-radius:16px;padding:24px;margin:20px 0;break-inside:avoid}.stats,.bar{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}.stats span{color:#4b6276}.stats b{display:block;font-size:22px;color:#0e7269}.bar{grid-template-columns:82px 1fr 70px 62px;align-items:center;margin:6px 0}.bar div{background:#e5eef3}.bar div,.bar i{display:block;height:12px;border-radius:4px}.bar i{background:#188781}.bar strong,.bar em{text-align:right;font-style:normal}table{width:100%;border-collapse:collapse;text-align:center}td,th{padding:7px 3px;border-bottom:1px solid #d5dfeb}th{font-weight:500}.hit{font-weight:bold;background:#dcf6f3;color:#17605d}@media(max-width:560px){body{font-size:12px}section{padding:12px}.stats{grid-template-columns:repeat(3,1fr)}.bar{grid-template-columns:64px 1fr 55px 45px}.stats b{font-size:18px}}@media print{body{background:white;font-size:12px}*{print-color-adjust:exact}}'+
 '</style><header>手势魔法师　/　五相阵纹 03　　'+new Date().toLocaleDateString('zh-CN')+'</header><h1>试笔结果</h1><p>按提示画一笔。命中率为符合目标类别的笔数除以已记录总笔数，含未识别和手动记入的漏检。未试项目用横杠表示。</p>'+
 section(trials.by.camera,'摄像头手势')+section(trials.by.mouse,'鼠标或触控')+
 '<p>竖线、带钩竖线、横线和斜线均以直线为目标。系统记录提示类别，无法核实参与者是否按指定方向作画。完全没有触发的动作需手动记入，未记漏检会使结果偏高。撤回的试次已排除。数据仅描述本次试笔，不能用于推断其他人的表现。</p></html>';
}
