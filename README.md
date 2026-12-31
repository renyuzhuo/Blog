# RenYuZhuo 博客

源内容是 `renyuzhuo/Blog` 的 GitHub Issues。构建时生成静态 HTML，浏览文章不依赖 GitHub API。正文中的图片仍由原地址提供。

## 本地运行

使用 Node.js 24 和 npm，在仓库根目录执行：

```sh
npm ci
npm run dev
```

访问 `http://127.0.0.1:4173/`。端口占用时可用 `PORT=4174 npm run dev`。预览只服务 `dist/`，不要直接发布仓库根目录。

- `npm run sync` 从公开 Issues 更新 `scripts/posts.json`、`WeChatBlog/TextBlog.json`。
- `npm run build` 使用已有快照重建 `dist/`，无需联网。修改模板、样式或快照后重新执行，刷新预览即可。
- `npm run preview` 只预览已有的 `dist/`。

## 写作与归档

- 只同步 `renyuzhuo` 创建的 Issue，不收录 Pull Request。网站收录带 `Blog` 标签且打开的 Issue；微信收录所有状态的 `TextBlog` Issue。
- `/MIT/` 从仓库内的 `scripts/mit.md` 生成，不依赖 Issue。
- 标题、正文和外链以 Issue 原文为准。Markdown 渲染时过滤不安全的 HTML，图片按原地址加载，不补图、不改图、不代写原文。修改内容请直接编辑 Issue。
- 可选分类标签：`技术`、`作品`、`随笔`、`理财`。可加 `主题:Kotlin` 这样的标签指定列表主题。历史文章分类和作品入口在 `scripts/content.js` 中维护。
- 文章地址为 `/posts/编号/`，兼容 `/#/issues/编号`。搜索索引 `/search.json` 在打开搜索时加载。RSS 地址为 `/feed.xml`。

## 系列阅读

给已收录的文章加一个 `系列:名称` 标签即可。例如，给 `renyuzhuo` 创建的公开文章保留 `Blog`、`技术`，加上 `系列:WebRTC`，下次构建就会把它加入「WebRTC 学习笔记」。文章按创建时间从早到晚排列，系列按最新一篇的创建时间倒序排列，目录、篇数和上下篇链接同步更新。原有 6 篇 Kotlin 文章没有系列标签时仍沿用旧分组。

WebRTC 的 5 篇旧文（#2、#4、#5、#7、#9）由 `RWebRTC` 创建。`scripts/webrtc.json` 保存了这次按标签归档的原文，只生成系列目录和阅读页，不进入首页文章列表、站内搜索、RSS 或微信。Actions 和 `npm run sync` 不读取这些 Issue 的后续改动；调整这 5 篇的内容或系列归属需手动更新存档。

## 发布

在仓库 Settings → Pages → Build and deployment 中将 Source 设为 GitHub Actions，保留现有自定义域名和 HTTPS 配置。推送 `master` 后，工作流会同步内容、构建并仅上传 `dist/`。也可在 Actions → Blog 手动重跑。

Issue 事件按原始创建者判定，与本次编辑或打标签的人无关。只有 `renyuzhuo` 创建的 Issue 发生变更时才执行构建和部署，其他 Issue 的事件会跳过。推送、手动运行和本地同步也使用相同的作者过滤规则。

同步使用工作流自带的只读权限，不需要个人令牌。不要把令牌写入前端、快照或配置文件。同步或构建失败时不执行部署，上一版站点仍可用。工作流不回写仓库，需要更新本地快照时执行 `npm run sync`。

上线后检查 `/`、`/posts/29/`、`/WeChatBlog/TextBlog.json` 和 `/.well-known/assetlinks.json` 返回 200，不存在的地址返回 404；确认旧链接、RSS、域名和备案信息。
