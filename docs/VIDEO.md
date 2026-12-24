# 圣诞树视频版

本版本直接复用项目的 Three.js 场景、粒子着色器、丝带、星芒、飘雪和音乐合成，输出独立 MP4。

## 当前示例

- 1920×1080，16:9，30 fps，24 秒。
- 暖金色粒子数字 3 → 2 → 1，随后连续变形成紫罗兰圣诞树。
- 15 张照片全部作为金色挂框分层悬挂在紫色树上，随树身旋转并轻微摆动；竖图与横图保留原始比例。
- 左上角显示祝福语「祝我的宝宝永远平平安安，永远无难」。
- 飘雪、流星、圣诞祝福、钟琴倒计时提示与原项目圣诞音乐。
- H.264 视频 + AAC 立体声音轨，保留右下角原项目作者署名。

## 导出

需要 Node.js 22+、已安装的 Chrome / Edge，以及 Python 的 imageio-ffmpeg：

```powershell
npm ci
python -m pip install imageio-ffmpeg
npm run video:export
```

视频输出到 output/christmas-tree-16x9/christmas-tree-16x9.mp4。
导出使用独立的无界面渲染进程，按固定 1/30 秒时间步逐帧计算，不录制桌面，也不依赖网页实时播放速度。
关闭渲染进程后可以直接用本地播放器观看 MP4。

输出目录还包含关键帧 PNG、音乐 WAV、视频参数 JSON 和渲染进度 JSON。

自定义尺寸、帧率与名称：

    npm run video:export -- --width 1920 --height 1080 --fps 30 --duration 24 --name christmas-tree-16x9

默认查找本机 Chrome / Edge。非默认安装路径可用 CHROME_PATH；自备 FFmpeg 可用 FFMPEG_PATH。

## 修改内容

`src/video/config.js` 统一控制主题、时长、文字和照片挂件。原图保存在本地「图片」目录，不进入 Git；公开站点使用 `public/photos/` 中已剔除 EXIF 的优化副本。`photos` 按树上的显示顺序排列，每项的 `aspect` 记录照片宽高比，用于生成相对应的相框。

更换照片时准备 15 张优化 JPEG，命名为 `01.jpg` 至 `15.jpg`，更新 `photos` 中的宽高比后运行 `npm run check` 和 `npm run video:export`。照片顺序同时决定它在哪一层出现。
构图、镜头与片头时间线位于 src/video/main.js，相框、挂线与布局位于 src/video/HangingFrames.js。

参考视频仅用于分析倒计时节奏、紫色粒子风格和树身相框布局，未将参考视频的录屏或音轨拼入成片。
