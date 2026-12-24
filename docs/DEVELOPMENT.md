# 本地开发说明

## 环境与启动

推荐使用 `.nvmrc` 指定的 Node.js 22，npm 10 或更新版本。在项目根目录执行：

```bash
npm ci
npm run dev
```

开发地址为 <http://127.0.0.1:5173/>。通过 HTTP 服务访问页面，不要直接双击 `index.html`。
端口被占用时服务会提示错误，可使用 `npm run dev -- --port 5174` 指定其他端口。

验证与预览：

```bash
npm run check
npm run preview
```

生产预览地址为 <http://127.0.0.1:4173/>，静态构建输出在 `dist/`。

## 可选：云端分享

不配置环境变量时，动画、主题、照片画廊、祝福、烟花与手势功能均可使用。
点击云分享按钮会显示未启用提示，不会请求原作者的分享后端。

需要部署自己的分享服务时：

1. 按 [Supabase 部署清单](../supabase/README.md) 初始化自己的数据库、存储桶和 Edge Function。
2. 将根目录 `.env.example` 复制为 `.env.local`；PowerShell 可执行 `Copy-Item .env.example .env.local`。
3. 填入自己的项目配置：

   ```dotenv
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

4. 重启开发服务，或重新运行 `npm run build`。

`VITE_` 配置会进入浏览器构建，只能使用 Publishable Key，不能填入 Service Role Key。
`.env.local` 已被 Git 忽略，`.env.example` 保留空值作为模板。
当前 GitHub Actions 只运行检查，不发布网站。自行配置托管时，可将同名环境变量提供给构建命令；留空时构建为不带云分享的版本。
生成给他人扫码的链接前，需将前端部署到他人可访问的 HTTPS 地址，本机地址只适合自己预览。

## 常用修改入口

| 想改什么 | 文件 |
| --- | --- |
| 四套主题、粒子颜色 | `src/config/themes.js` |
| 内置圣诞曲目 | `src/config/tracks.js` |
| 粒子形态、星芒与着色器 | `src/scene/TreeParticles.js` |
| 视角、动画节奏、场景联动 | `src/scene/Experience.js` |
| 工具栏、默认祝福与快捷键 | `src/ui/Controls.js` |
| 页面结构与布局 | `index.html`、`src/style.css` |
| 手势识别 | `src/interaction/HandController.js` |
| 云分享环境变量 | `.env.local`、`src/config/supabase.js` |

## 资源与浏览器

- 页面需要支持 WebGL2 的浏览器。开场动画结束后显示工具栏，可切换画质。
- 音乐受浏览器自动播放规则影响，首次点击页面或音乐按钮后播放。
- 摄像头手势由用户点击开启；本机 `localhost` / `127.0.0.1` 可用，部署到其他域名时应使用 HTTPS。
- 手势模型和 WASM 位于 `public/mediapipe/`，开场后会预加载并由浏览器缓存。它们是上游提供的资源，修改普通页面时无需编辑。
- 字体通过 `@fontsource` 打包，音效位于 `public/audio/`，普通本地预览不再依赖字体 CDN。
- 照片保存在当前浏览器的 IndexedDB，祝福等设置保存在 localStorage。更换浏览器、端口或地址会使用独立的本地数据。

## 维护约定

- 保留原有模块目录，使用 ES Modules、2 空格缩进、UTF-8 和 LF 换行；仓库提供 `.editorconfig` 与 `.gitattributes`。
- `package-lock.json` 纳入版本管理。日常安装使用 `npm ci`，调整依赖后使用 `npm install` 更新锁文件。
- 提交前运行 `npm run check`。涉及视觉交互的改动还应在浏览器中确认效果。
- Three.js 与 MediaPipe 分成独立构建文件，便于浏览器复用缓存。
- 不手工修改 `node_modules/`、`dist/` 或生成的锁文件内容。

## 项目来源

- 上游仓库：<https://github.com/zwxll/galaxy-christmas-tree>
- 原版演示：<https://zwxll.github.io/galaxy-christmas-tree/>
- 本地整理基线：`3f8a6001e174946fe9d2925b9bb9fa228bbdde8f`
- 原作者：`zwxll`；抖音号：`Vvxxx1223`。

本地整理补充了开发配置、依赖锁定、字体打包和可选分享环境变量。
原始视觉、交互功能和作者署名保留；二次使用请保留根目录 README 中的原作者版权声明。
