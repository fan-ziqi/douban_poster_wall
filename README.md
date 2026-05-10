# 豆瓣影视墙

动态模式静态网页。打开页面后会通过 `mouban.mythsman.com` 拉取豆瓣 ID `242662295` 的想看、在看、已看影视数据，并渲染成海报墙。

## 本地运行

```bash
npm install
npm test
npm run serve
```

然后打开 http://localhost:4173

页面运行时不需要本地 `data/` 文件。如果 `mouban` 返回“当前用户录入中”，等待后台同步完成后刷新页面。
