`TextBlog.json` 只收录由 `renyuzhuo` 或 `RWebRTC` 创建且带 `TextBlog` 标签的 Issue（含已关闭的 Issue），账号名不区分大小写。保留原有 `number`、`title`、`created_at`（UTC）和 `body` 字段。

使用 Node.js 24，在仓库根目录执行 `npm run sync` 同步网站和微信数据。只更新微信数据可以运行 `python3 WeChatBlog/Main.py`，该入口调用同一份同步脚本，无需 Python 第三方依赖。
