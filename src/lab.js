const $=id=>document.getElementById(id);
const names={calibrate:'捏合校准',circle:'成阵',resonate:'共鸣',expire:'淡出结束',recover:'续笔',hold:'停止动作',board:'阵列操作',pose:'元素确认',start:'捏合起笔',finish:'轨迹判定',cancel:'中断',camera:'摄像头',error:'异常',trial:'实验',demo:'预览',mouse:'鼠标绘制',perf:'性能采样',config:'设置',init:'启动',tracking:'跟踪变化'};
const session=new Date().toISOString(), events=[],frames=[];
let toastHandle;
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastHandle);toastHandle=setTimeout(()=>$('toast').hidden=true,4000)}
function log(type,detail){
 const e={time:new Date().toISOString(),type,detail};
 events.push(e);if(events.length>3000)events.shift();
 if(!$('logs').hidden)addEventLine(e);
}
function addEventLine(e){
 const row=document.createElement('div'),b=document.createElement('b');
 b.textContent=names[e.type]||e.type;
 const {points,...rest}=typeof e.detail==='string'?{info:e.detail}:e.detail;
 row.append(new Date(e.time).toLocaleTimeString(),b,typeof e.detail==='string'?e.detail:JSON.stringify(rest,(k,x)=>typeof x==='number'?+x.toFixed(3):x));
 $('records').prepend(row);
 if($('records').children.length>300)$('records').lastChild.remove();
}
function download(name,body,type='application/json'){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
function csv(name,rows,keys=Object.keys(rows[0]||{})){
 if(!rows.length)return toast('暂无记录');
 const esc=x=>'"'+String(x??'').replaceAll('"','""')+'"';
 download(name,'\ufeff'+[keys,...rows.map(r=>keys.map(k=>r[k]))].map(r=>r.map(esc).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
$('events').onclick=()=>download('events.json',JSON.stringify({session,events},null,2));
$('frames').onclick=()=>csv('tracks.csv',frames.flat(),['session','run','frame','ms','width','height','id','role','modelSide','score','cx','cy','w','h','gesture','baseline','pinch','inferenceMs','pipelineMs','fps','state','pen','stable','lock','armed','pendingMs','lost','recovered','points','tipX','tipY','pattern','fixed','threshold','page','calibrating','paused']);
const storeKey='astral-v21-trials';
let trials=[],trial=null;
try{trials=JSON.parse(localStorage.getItem(storeKey)||'[]')}catch{toast('浏览器存储不可用，请及时导出记录')}
function saveTrials(){
 try{localStorage.setItem(storeKey,JSON.stringify(trials))}
 catch{toast('存储空间不足，请导出 JSON 备份')}
 updateTrial();
}
function config(){
 return {device:$('device').value,width:+$('resolution').value,pinch:+$('pinch').value,win:+$('win').value,swap:$('swap').checked};
}
function choice(id,keys,text){for(const k of keys)$(id).add(new Option(text[k],k))}
choice('expectPose',[...poses,U],poseName);choice('expectGlyph',[...glyphs,U],label);
const flags=['split','task','expectPose','expectGlyph','light','distance','speed','batch'];
function updateTrial(msg){
 const task=$('task').value;
 for(const id of flags)$(id).disabled=!!trial||(id==='expectPose'&&task==='still')||(['speed','expectGlyph'].includes(id)&&task!=='combo');
 $('arm').disabled=!!trial;
 $('miss').disabled=$('cancelTrial').disabled=!trial;
 $('clearTrials').disabled=!!trial;
 $('count').textContent=`共 ${trials.length} 次　·　调参 ${trials.filter(r=>r.split==='调参').length}　测试 ${trials.filter(r=>r.split==='测试').length}`;
 $('trialStatus').textContent=msg||({static:'点击开始后摆好选系手，3 秒后自动记录。',combo:'先选目标，再点开始。记录下一次捏合绘制，超时 15 秒计漏检。',still:'保持绘制手食指静止。准备 1 秒后采集 3 秒。'})[task];
}
$('task').onchange=()=>updateTrial();
$('arm').onclick=()=>{
 if(!live)return toast('请先开启摄像头，练习不计入实验');
 if(caster.state==='drawing')return toast('请先松开绘制手');
 const meta=Object.fromEntries(flags.map(id=>[id,$(id).value]));
 if(meta.task==='still')meta.expectPose='';
 if(meta.task!=='combo'){meta.expectGlyph='';meta.speed=''}
 meta.batch=clamp(Math.round(+meta.batch)||1,1,99);
 caster.reset();trial={...meta,...config(),version:"2.1",session,run,at:new Date().toISOString(),start:performance.now(),samples:[],times:[],fpsList:[]};
 log('trial',{phase:'开始',...meta});updateTrial('准备中，请按预定标签做动作');
};
function abortTrial(msg='已取消本次采集'){
 if(trial){trial=null;log('trial',msg);updateTrial(msg)}
}
function commit(result={}){
 if(!trial)return;
 const {samples,times,fpsList,start,...info}=trial;
 const row={...info,elapsedMs:Math.round(performance.now()-start),inferenceMs:mean(times),fps:mean(fpsList),nFrames:times.length,
  pose:info.task==='still'?'':'miss',baselinePose:info.task==='still'?'':'miss',
  glyph:info.task==='combo'?'miss':'',baselineGlyph:info.task==='combo'?'miss':'',reason:'漏检',...result};
 trials.push(row);trial=null;saveTrials();
 const msg=`已记录 #${trials.length}　${poseName[row.pose]||''} ${label[row.glyph]||''} ${row.reason||''}`;
 log('trial',msg);updateTrial(msg);toast(msg);
}
function collect(h,t,ms,fps){
 if(!trial||t<trial.start)return;
 trial.times.push(ms);if(fps>0)trial.fpsList.push(fps);
 const dt=t-trial.start;
 if(trial.task==='still'&&dt>=1000&&h.Right){
  const q=h.Right.xy[8];trial.samples.push({x:q.x,y:q.y,t});
 }
 if(trial.task==='static'&&dt>=3000){
  const l=h.Left;
  commit(l?{pose:caster.stable,baselinePose:l.base,instantPose:l.pred,reason:'',features:{bends:l.bends,flat:l.flat,thumb:l.thumb,reach:l.reach}}:{});
 }else if(trial.task==='still'&&dt>=4000){
  const a=trial.samples;
  commit(a.length>=6?{...jitterStats(a,trial.win),points:a,reason:''}:{reason:'有效帧不足'});
 }
}
function checkTrial(now){
 if(!trial)return;
 const limit={static:3,still:4,combo:15}[trial.task],s=(now-trial.start)/1000;
 const value=`${trial.task==='still'?'保持绘制手静止':(poseName[trial.expectPose]||'')+' '+(label[trial.expectGlyph]||'')}　剩余 ${Math.max(0,Math.ceil(limit-s))} 秒`;
 if($('trialStatus').textContent!==value)$('trialStatus').textContent=value;
 if(s>limit+(trial.task==='combo'?0:1))commit();
}
$('miss').onclick=()=>commit();$('cancelTrial').onclick=()=>abortTrial();
$('clearTrials').onclick=()=>{if(confirm('确认清空浏览器中本项目的实验数据？请先导出备份。')){trials=[];saveTrials();log('trial','清空本地记录')}};
$('csv').onclick=()=>csv('trials.csv',trials,['session','run','at','batch','split','task','light','distance','speed','expectPose','pose','instantPose','baselinePose','expectGlyph','glyph','baselineGlyph','reason','elapsedMs','inferenceMs','fps','nFrames','recognitionMs','endReason','rawPx','smoothPx','lagMs','device','width','pinch','win','swap']);
$('json').onclick=()=>download('trials.json',JSON.stringify(trials,null,2));
function correct(r){
 return r.task==='still'?r.rawPx!=null:r.pose===r.expectPose&&(r.task!=='combo'||r.glyph===r.expectGlyph);
}
const pct=(n,d)=>d?`${(100*n/d).toFixed(1)}%`:'—';
function rate(a,fn){return pct(a.filter(fn).length,a.length)}
const avg=(a,k)=>{const v=a.map(r=>r[k]).filter(Number.isFinite);return v.length?mean(v).toFixed(2):'—'};
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function table(headers,rows){
 const row=(r,tag)=>'<tr>'+r.map(x=>'<'+tag+'>'+escapeHTML(x)+'</'+tag+'>').join('')+'</tr>';
 return '<table><thead>'+row(headers,'th')+'</thead><tbody>'+rows.map(r=>row(r,'td')).join('')+'</tbody></table>';
}
function matrix(a,keys,text,truth,pred){
 const cols=[...keys,U,'miss'];
 return table(['真实 ＼ 预测',...cols.map(k=>text[k])],[...keys,U].map(k=>[text[k],...cols.map(j=>a.filter(r=>r[truth]===k&&r[pred]===j).length)]));
}
function report(){
 let html='<h1>手势魔法师 · 单人实测报告</h1><p>任务为双手跟踪、选系手静态分类、绘制手轨迹识别和程序化渲染。预训练模型提取 21 点，自编规则对比坐标与关节角度、端点规则与几何拟合。每次先登记真值，测试轮与调参轮分开。结果仅代表本人的采样条件。</p>';
 for(const split of ['测试','调参']){
  const a=trials.filter(r=>r.split===split);
  html+=`<h2>${split}集 · ${a.length} 次</h2>`;
  if(!a.length){html+='<p>尚未采集。</p>';continue}
  const s=a.filter(r=>r.task==='static'),d=a.filter(r=>r.task==='combo'),j=a.filter(r=>r.task==='still');
  const params=[...new Set(a.map(r=>[r.device,r.width,r.pinch,r.win,r.swap].join(' / ')))];
  html+='<p>设备 / 推理宽度 / 捏合阈值 / 窗口 / 交换手别　'+escapeHTML(params.join('，'))+(params.length>1?'。参数不统一，需分组解读。':'')+'</p>';
  if(s.length){
   html+=`<h3>静态分类 · ${s.length} 次</h3><p>坐标基线 ${rate(s,r=>r.baselinePose===r.expectPose)}，单帧角度 ${rate(s,r=>r.instantPose===r.expectPose)}，连续帧确认 ${rate(s,correct)}。</p>`+matrix(s,poses,poseName,'expectPose','pose');
  }
  if(d.length){
   const target=d.filter(r=>r.expectGlyph!==U);
   html+=`<h3>双手组合 · ${d.length} 次</h3><p>属性与符文均正确 ${rate(d,correct)}。轨迹基线 ${rate(d,r=>r.baselineGlyph===r.expectGlyph)}，拟合分类 ${rate(d,r=>r.glyph===r.expectGlyph)}，有效目标拒识率 ${rate(target,r=>r.glyph===U)}，漏检率 ${rate(d,r=>r.glyph==='miss')}，拟合平均耗时 ${avg(d,'recognitionMs')} ms。</p>`+matrix(d,glyphs,label,'expectGlyph','glyph');
  }
  if(j.length)html+=`<h3>静止抖动 · 有效 ${j.filter(correct).length} / ${j.length} 次</h3><p>原始 RMS ${avg(j,'rawPx')} px，平滑后 ${avg(j,'smoothPx')} px；按窗口时间重心估算平均延迟 ${avg(j,'lagMs')} ms。</p>`;
  const ops=[...s,...d];
  if(ops.length){
   const groups=[];
   for(const [key,title] of [['light','光照'],['distance','距离'],['speed','速度']]){
    for(const value of new Set(ops.map(r=>r[key]).filter(Boolean))){
     const rows=ops.filter(r=>r[key]===value);
     groups.push([title,value,rows.length,rate(rows,correct),avg(rows,'fps'),avg(rows,'inferenceMs')]);
    }
   }
   html+='<h3>条件分组</h3>'+table(['变量','取值','次数','成功率','处理 FPS','推理 ms'],groups);
   const bad=ops.filter(r=>!correct(r)),miss=bad.filter(r=>r.pose==='miss'||r.glyph==='miss').length;
   html+=`<p>共 ${bad.length} 次操作未满足预期，其中 ${miss} 次漏检。${miss?'建议优先检查双手入镜和捏合时机。':bad.length?'可结合混淆矩阵、轨迹和关节特征定位误判。':'当前样本尚未暴露误判，需扩大采样范围。'}同一次操作会进入不同条件分组，请勿累加各组样本量。</p>`;
  }
 }
 $('paper').innerHTML=html+'<p>漏检计入准确率分母。未知为主动拒识，真值同为未知时计正确。帧率取处理完成频率，计时不代表物理显示延迟。请结合源码、原始日志和初版报告复核。</p>';
 $('stats').showModal();
}
$('report').onclick=report;$('print').onclick=()=>window.print();updateTrial();
