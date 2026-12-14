# 共振场 RESONANCE FIELD · 云起号 02 舱交互演示

面向太空酒店旅客的音乐演奏装置，课程概念设计的舱内 3D 演示。在线地址见仓库 About 栏。

三个页面：

- `index.html` 舱内 3D 演示，六步用户旅程，可拖动旋转，点琴弦和触垫可以发声
- `persona.html` 用户画像
- `journey.html` 用户旅程图

## 本地运行

需要通过本地服务打开，直接双击 `index.html` 加载不了模型。

```bash
python3 tools/serve.py 8765
```

然后访问 `http://localhost:8765/index.html`。macOS 上也可以双击 `启动演示.command`。

## 制作方式

1. 2D 渲染图由 Codex 的图像生成绘制，见 `renders/`
2. 主琴与人物模型由 Meshy 图转 3D 生成，人物另做了自动绑骨，见 `models/`
3. 舱内环境是一张 360 全景图贴在球面上，网页用 three.js r147

## 说明

这是思辨性的教学案例。人物、十分钟情境、情绪曲线与各项功能均为设计假设，没有做过旅客访谈或原型测试。采宇宙具体采集什么数据尚未确定。
