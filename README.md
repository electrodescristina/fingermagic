# 星咏之庭 · Astra 05

[单文件试玩](https://github.com/electrodescristina/fingermagic/releases/download/astra-05/Astra-05.html) · [完整离线包](https://github.com/electrodescristina/fingermagic/releases/download/astra-05/FingerMagic-Astra-05.zip)

下载 HTML，用新版 Edge 或 Chrome 打开，点「开启手势」。镜像左边画笔，右边选系。握拳选火、张掌选水、比 V 选雷。先分开画笔手的拇指和食指，再捏合移动，松开成阵。也可用鼠标或触屏。

源码构建需要 Python 3.9+。在根目录运行以下命令。第一步联网下载并校验 MediaPipe，构建后游戏可断网运行。Release 提供的完整离线包已包含依赖。

~~~sh
python Source/fetch_assets.py
python Source/build.py
node Tests/check.cjs
~~~

使用说明见《先读我.txt》，算法和测试见 Source 与 Tests。模型和运行库许可见 Source/assets。
