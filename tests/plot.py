"""Generate the plots used in the report. Run from the repository root."""
import json, matplotlib
matplotlib.use('Agg')
from matplotlib import pyplot as plt
import numpy as np
from pathlib import Path
from matplotlib.font_manager import fontManager
fonts={f.name for f in fontManager.ttflist}
plt.rcParams['font.family']=next(f for f in ['Noto Sans CJK SC','Noto Sans CJK JP','Microsoft YaHei','SimHei','Arial Unicode MS','DejaVu Sans'] if f in fonts)
plt.rcParams['axes.unicode_minus']=False
root=Path('results')
load=lambda f:json.loads((root/(f+'.json')).read_text(encoding='utf8'))
photo=load('photos')['test']
geo=load('geometry')['summary']
model=load('model')
def matrix(ax,m,labels,cols,title):
 a=np.array(m)
 ax.imshow(a,cmap='Blues',vmin=0,vmax=max(a.max(),1))
 ax.set_xticks(range(len(cols)),cols,fontsize=11)
 ax.set_yticks(range(len(labels)),labels,fontsize=11)
 ax.set_title(title,fontsize=14,pad=14)
 for (i,j),v in np.ndenumerate(a):
  ax.text(j,i,str(v),ha='center',va='center',color='white' if v>.56*a.max() else '#1c3450',fontsize=13)
 ax.tick_params(length=0,pad=7)
 for sp in ax.spines.values():sp.set_visible(False)
for fn,src,labels,titles in [('static',photo,['握拳','张掌','剪刀手','其他'],['坐标基线','关节角与相对距离']),('dynamic',geo,['横线','竖线','圆形','未知'],['方向与闭合基线','三点平滑与几何拟合'])]:
 fig,axes=plt.subplots(1,2,figsize=(10,4.0),layout='constrained')
 for ax,key,title in zip(axes,['baseMatrix' if fn=='static' else 'baselineMatrix','matrix'],titles):matrix(ax,src[key],labels,labels+(['漏检'] if fn=='static' else []),title)
 fig.savefig(root/(fn+'.png'),dpi=180,bbox_inches='tight',pad_inches=.08)
 plt.close(fig)
fig,axes=plt.subplots(1,2,figsize=(10,3.15),layout='constrained',width_ratios=[1.35,1])
for ax in axes:
 ax.spines[['top','right']].set_visible(False)
 ax.grid(axis='y',alpha=.2)
for role,c,side in [('Left','#155e8d','左手'),('Right','#b66937','右手')]:
 for item,style,name in [('gt','-','标注'),('pred','--','预测')]:
  xx=[next((r['box'][0] for r in f[item] if r['role']==role),np.nan) for f in model['frames']]
  axes[0].plot(xx,style,color=c,label=side+name,linewidth=1.9)
axes[0].set_xlabel('帧序号');axes[0].set_ylabel('框中心横坐标（像素）')
axes[0].legend(ncol=2,fontsize=9,loc='center',frameon=False)
axes[1].plot([r['ms'] for r in model['frames'][1:]],lw=1.5,color='#155e8d')
axes[1].set_xlabel('帧序号（去掉首帧）');axes[1].set_ylabel('单帧推理耗时（ms）')
fig.savefig(root/'tracking.png',dpi=180,bbox_inches='tight',pad_inches=.08)
plt.close(fig)
