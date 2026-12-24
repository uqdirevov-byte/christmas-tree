# 首页密钥与部署

## 访问方式

1. 打开部署后的 GitHub Pages 链接。
2. 输入首页访问密钥（不区分大小写，可忽略空格和连字符）。
3. 验证通过后自动播放金色倒计时、紫色圣诞树和 15 张照片挂件，开场后持续旋转。左上角显示祝福语「祝我的宝宝永远平平安安，永远无难」。
4. 可选择在当前设备记住 7 天。其他设备使用同一网址和密钥即可，无需安装客户端。

首页密钥能挡住普通访客，但它是浏览器内验证，不是服务端账号系统；请勿在网站中放入真正机密的资料。站点的原始项目署名保留。

## 修改密钥

本地开发时执行：

    npm run access:key -- "新的密钥"
    npm run dev

不提供内容时会生成随机 16 位密钥。密钥保存在不提交的 `.env.local`，`output/home-access-key.txt` 有一份本地备份。重新构建后生效，旧密钥与已记住的设备授权都会失效。

首页只保存带随机盐的 PBKDF2 摘要，不保存密钥明文；验证计算在浏览器本地进行。

## GitHub Pages 部署

源码可保存在 GitHub 私有仓库。仓库 Settings → Secrets and variables → Actions 新建 Secret：

- 名称：`HOME_ACCESS_KEY`
- 值：与本地 `.env.local` 相同的访问密钥

推送到 `main` 或在 Actions 手动运行 `Deploy protected site to GitHub Pages`。在仓库 Settings → Pages 中确认 Source 为 GitHub Actions。工作流会运行检查、用密钥摘要构建、上传 `dist/` 并部署。

部署包只含受密钥页保护的 `index.html` 和所需静态资源，不包含原版 `studio.html`、`video.html`、源码或密钥明文。本地 `studio.html` 与 `video.html` 仅供开发和视频导出使用。

注意：普通免费个人账号通常不能从私有仓库发布 GitHub Pages；私有仓库的代码可见性与网站访问是两回事。若账号不支持私有仓库 Pages，需要选择支持该功能的 GitHub 套餐，或另行选择静态托管。首页密钥只保护页面入口，不等同于真正的服务器访问控制。
