# 星咏之庭 · 初焰之契

**[下载单文件游戏](https://github.com/electrodescristina/fingermagic/releases/download/astra-08/Astra-08.html)**　·　[下载完整离线包](https://github.com/electrodescristina/fingermagic/releases/download/astra-08/FingerMagic-Astra-08.zip)

解压后打开同目录中的 Astra-08.html。进入星庭后，点左下角的「演示」即可观看自动施法。完成第一道阵纹后，左手食指移向想去的地方，选项亮起时轻轻捏合拇指与食指。

用 Edge 或 Chrome 打开下载好的 HTML。点「开启摄像头」，抬右手握拳唤醒火系，再用左手捏住两指绘制自己的魔法阵。也可以直接用鼠标或触屏画。每次进入都显示引导。摄像头默认只在小窗预览，实景背景需要单独开启。浏览器允许时自动播放音乐，喇叭旁有金色光点时点一下画面或开启摄像头即可。按 M 切换静音。

## 从源码构建

在项目根目录使用 Python 3.9 或更新版本。第一步从公开来源下载并核对 MediaPipe 依赖，完整离线包已包含这些文件。构建后打开根目录的 Astra-08.html 即可。

~~~sh
python Source/fetch_assets.py
python Source/build.py
~~~

说明见[先读我](先读我.txt)和[技术说明](Source/README.md)。测试脚本和结果在 Tests 中，字体、模型以及运行库的许可见 Source/assets。
