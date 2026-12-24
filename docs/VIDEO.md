# 圣诞树视频版

本版本直接复用项目的 Three.js 场景、粒子着色器、丝带、星芒、飘雪和音乐合成，输出独立 MP4。

## 当前示例

- 1920×1080，16:9，30 fps，24 秒。
- 暖金色粒子数字 3 → 2 → 1，随后连续变形成紫罗兰圣诞树。
- 24 个空白方形相框分层悬挂在树上，随树身旋转并轻微摆动。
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

src/video/config.js 统一控制主题、时长、文字、相框数和照片。当前 photos: [] 会保留空白相框。

之后将图片放入 public/photos/，在 photos 数组中按相框顺序填入路径即可：

    photos: ['/photos/01.jpg', '/photos/02.jpg'],

没有对应照片的相框继续留空。当前相框槽位为 24 个。
构图、镜头与片头时间线位于 src/video/main.js，相框、挂线与布局位于 src/video/HangingFrames.js。

参考视频仅用于分析倒计时节奏、紫色粒子风格和树身相框布局，未将参考视频的录屏或音轨拼入成片。
