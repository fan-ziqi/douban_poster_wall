# 豆瓣影视墙

纯静态动态模式网页。页面打开后直接通过 `mouban.mythsman.com` 拉取你输入的豆瓣 ID 的想看、在看、已看影视数据，并渲染成海报墙。

## 使用方式

1. 双击 `index.html` 打开。
2. 输入豆瓣数字 ID。
3. 点击“同步”。

浏览器会把上次输入的 ID 记到 `localStorage`，下次打开会自动带出来。

## 部署

部署只需要这些文件：

```text
index.html
src/
```

可以放到任意静态托管服务或 Web 服务器，例如 nginx、GitHub Pages、Netlify、Vercel、Cloudflare Pages。

本项目运行时不需要 Node，不需要 npm，也不需要本地 `data/` 文件。

## 技术栈

- 原生 HTML
- 原生 CSS
- 原生 JavaScript
- `Fetch API`
- `localStorage`
- `mouban.mythsman.com` 动态接口
- 海报图片直链加载

## 开源参考

- [`mythsman/hexo-douban`](https://github.com/mythsman/hexo-douban)
- `hexo-douban` 动态模式背后的 `idouban` 方案

## 本地预览

双击打开即可。如果想用本地服务器预览，也可以在目录中运行：

```bash
python3 -m http.server 4173
```

然后打开 http://localhost:4173

如果 `mouban` 返回“当前用户录入中”，等待后台同步完成后刷新页面。
