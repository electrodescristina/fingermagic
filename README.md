# 手势魔法师 v1.0

双手跟踪、规则分类、几何拟合、三种元素与三种符文。实验室支持摄像头试次、基线对比、混淆矩阵和日志导出。

## 运行

用 Python 3.9 或更高版本依次执行以下命令。第一步仅在缺少模型及运行库时需要网络。

~~~text
python fetch_assets.py
python build.py
python serve.py
~~~

也可用 Edge 或 Chrome 打开生成的 HTML。依赖版本与来源见 assets。摄像头处理在浏览器本地完成。

## 验证

在根目录创建 results 目录，运行 node tests/core.cjs。浏览器联调另需安装 Python playwright 和 Chromium，先运行 python tests/model.py，再运行 python tests/browser.py。测试图片在首次运行时下载。
