/** Spells are deterministic. A recipe = an element set + leading gesture + accents. */
(function(root){
'use strict';
const elements=['光','草','水','火','地'];
const poses=['五指张开','食指、中指比 V','伸拇指和小指','只伸食指','握拳'];
const kinds=['攻击','辅助','天气'], shapes=['直线','圆形','五角星'],symbols=['╱','○','☆'];
const colors=[
 ['#ff9739','#ffc755','#ffde84','#fff8cf'],
 ['#008860','#2adb89','#70f59c','#d7ffbf'],
 ['#185eff','#12beff','#4be5ff','#dcfbff'],
 ['#e71d3a','#ff4634','#ff7849','#ffdd9a'],
 ['#a84928','#d2834e','#e9ab6f','#ffe2bb']
];
// Each row: attacking name / supportive name / weather name / three corresponding effects.
const book={
 '0':['光矢','祈明','晴昼','贯穿目标并将其照亮','驱散一次负面状态','驱散薄雾，扩大视野'],
 '1':['荆刺','徒长','花雨','发射带倒刺的藤鞭','催生藤蔓，持续恢复体力','落花使范围内的友方缓慢恢复'],
 '2':['水炮','润泽','甘霖','以高压水柱击退目标','持续恢复少量生命','降雨使地面湿润，削弱灼烧'],
 '3':['爆炎','燃志','火雨','烈焰命中后留下灼烧','提升攻击与行动速度','从高空落下多轮火种'],
 '4':['岩枪','磐护','沙幕','岩锥破土，击破护甲','生成一层吸收伤害的岩盾','扬起沙尘，降低远程命中率'],
 '01':['日芒藤','向阳','春晖','光刺沿藤蔓分叉追击','受光时加快体力恢复','阳光催生遍地药草'],
 '02':['折光矢','澄心','虹霁','水珠折射成多束光矢','解除异常并恢复生命','彩虹下持续净化负面状态'],
 '03':['炽日','辉燃','烈昼','白焰贯穿后爆开','强化下次施法并驱散寒冷','烈日使火焰持续更久'],
 '04':['晶棱','镜甲','晶雪','岩晶折射出穿透光束','反射一次远程攻击','晶尘标记隐藏目标'],
 '12':['缠潮','生机','润物','水流卷起荆棘并缠足','持续恢复生命与体力，溢出治疗转为护盾','春雨令治疗区域逐渐扩大'],
 '13':['燎原刺','余烬新芽','飞焰花','被点燃的藤刺向邻近目标蔓延','受击后消耗火种，快速复原','飘落花火，接触地面时燃烧'],
 '14':['根矛','扎根','林荫','树根破岩，定住目标','提高韧性并抵抗击退','树冠生长，阻挡来自上方的攻击'],
 '23':['沸泉','暖流','蒸雾','高温蒸汽冲击并推开目标','缓解寒冷，增加恢复速度','雾墙遮蔽视野并浸湿目标'],
 '24':['泥流','泉盾','沼泽','泥浪减速并冲散敌人','水膜修补岩盾','雨水将地面化为泥沼'],
 '34':['熔枪','锻甲','陨火','熔岩贯穿护甲','护甲受击时释放热浪','坠落的火石留下熔岩区'],
 '012':['繁花潮','光合','万物春生','水流托起成束的光藤追击','生机强化，额外净化并共享治疗','晴雨交织，持续为整片区域恢复生命'],
 '013':['灿阳荆','涅槃','红莲天','光焰沿荆棘连续绽放','濒危时消耗全部火种回复生命','光照下成片绽开火莲'],
 '014':['金枝槊','圣树','永昼林','发光树根刺穿岩层束缚目标','以树根连接护盾并净化','生成抵挡投射物的发光林冠'],
 '023':['虹焰炮','日泉','幻日','蒸汽折射灼热光束','温泉净化并加快恢复','雾中出现幻日，扰乱瞄准'],
 '024':['琉璃瀑','明镜止水','星砂雨','晶片随水瀑贯穿护甲','水晶护盾反射并恢复生命','晶雨照亮目标并限制移动'],
 '034':['日冕枪','赤金铠','焚星','炽热晶枪引发二次爆裂','反射攻击并在近身处释放火焰','熔晶陨落后逐枚引燃'],
 '123':['沸棘','生生不息','雾花烬','高温水流携藤刺爆发','治疗结束时再次触发一次强恢复','雾中落下花种，接触热源时绽放'],
 '124':['洪林','沃土','森海','巨根借泥浪冲出并缠住目标','扎根获得持续治疗与岩盾','大地长出减速敌方的湿地森林'],
 '134':['焚木槌','炭木甲','灰烬林','燃烧的木石重击后碎裂','以炭木抵挡伤害，破裂后恢复体力','灰烬落地生出燃烧的树墙'],
 '234':['熔潮','玄武岩','地热暴雨','熔岩遇水爆裂成碎石浪','迅速冷却的熔岩生成重盾','沸雨与地热交替喷发']
};
const extra=[
 ['追光标记','净化','照明领域'],['荆刺追击','体力恢复','花雨治疗'],['水压击退','生命恢复','湿润领域'],['灼烧','攻速提升','火种降落'],['破甲','减伤','沙尘遮蔽']
];
const base=[ [0,3,2],[4,8,6],[7,3,8],[2,6,7],[5,1,5] ];
const keyOf=spells=>spells.map(s=>s.el).sort().join('');
function resolve(spells){
 if(!Array.isArray(spells)||!spells.length||spells.length>3||spells.some(s=>!Number.isInteger(s.el)||!Number.isInteger(s.form)||s.el<0||s.el>4||s.form<0||s.form>2))return null;
 const key=keyOf(spells),row=book[key];if(!row)return null;
 const kind=spells[0].form;
 const accents=spells.slice(1).filter(s=>s.form!==kind).map(s=>extra[s.el][s.form]);
 const echo=spells.slice(1).filter(s=>s.form===kind).length;
 const seconds=[3,12,15][kind]+[0,2,3][kind]*echo;
 const title=row[kind];
 return {key,kind,title,effect:row[kind+3],accents,echo,seconds,
  text:row[kind+3]+(accents.length?'。附加'+accents.join('、'):'')+(echo&&kind===0?'。追加 '+echo+' 道追击':''),
  source:spells.map(s=>elements[s.el]+'·'+book[s.el][s.form]).join(' ＋ ')};
}
class Ritual{
 constructor(){this.clear()}
 clear(){this.active=false;this.spells=[];this.center=null}
 open(){if(this.active)return false;this.clear();this.active=true;return true}
 add(el,form,center){
  if(!this.active)return '请先开阵';
  if(this.spells.length>=3)return '已满三种，封阵或撤回一笔';
  if(this.spells.some(s=>s.el===el))return '这个元素已经入阵，换一种或撤回';
  const s={el,form};if(!resolve([...this.spells,s]))return '未识别的元素或笔迹';
  if(!this.spells.length)this.center=center;
  this.spells.push(s);return '';
 }
 undo(){if(this.active)this.spells.pop();if(!this.spells.length)this.center=null}
 seal(){
  if(!this.active)return null;
  const out=resolve(this.spells);
  const result=out&&{...out,spells:this.spells.slice(),center:this.center};
  this.clear();return result;
 }
}
const api={elements,poses,kinds,shapes,symbols,colors,book,extra,base,resolve,Ritual};
if(typeof module!=='undefined')module.exports=api;else root.Magic=api;
})(globalThis);
