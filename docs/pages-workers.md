# 旁读的正式站点与 GitHub Pages 入口

正式站点：<https://margin.fashion>。前端是 Cloudflare Worker `margin-reader-site` 的静态资源（构建目录 `dist-pages`），API 是 `margin-reader-api`（<https://api.margin.fashion>）。GitHub Pages 只发布一个跳转页，作为旧链接和仓库入口，访问后自动前往 margin.fashion。

## 测试环境（ChatGPT Sites，仅测试）

`.openai/hosting.json` 的 ChatGPT Sites 部署只用于试验新功能，不参与生产发布；生产入口固定为 margin.fashion。测试部署不要当成正式链接分享，也不要把测试内容合并进 `main` 的生产目录。本仓库的自动发布链路只构建和部署 `dist-pages`，不会调用 Sites。

## 自动发布

合并到 `main` 后，`.github/workflows/reader-pages.yml`（Reader Deploy）会：

1. `npm ci`、`npm test`；
2. 以 `--base=/` 构建 `dist-pages`；
3. `wrangler deploy --config wrangler.site.jsonc` 发布到 `margin-reader-site`，即 margin.fashion；
4. 把 `pages-redirect/` 上传到 GitHub Pages（跳转页）。

需要的仓库配置：

- 变量 `CLOUDFLARE_ACCOUNT_ID`：Workers 所在账号；
- Secret `CLOUDFLARE_API_TOKEN`：至少含 Account → Workers Scripts → Edit；
- 变量 `PAGES_WORKER_ORIGIN`：`https://api.margin.fashion`，构建时写入前端。

`.github/workflows/reader-worker.yml` 单独发布 API Worker（`worker/**`、`wrangler.pages-api.jsonc` 等变更时触发）。

## 本地开发与构建

在仓库根目录：

```bash
cd sites/margin-reader-share
npm ci
npm test
npm run build:pages -- --base=/
npx wrangler deploy --config wrangler.site.jsonc   # 发布到 margin.fashion
```

`npm run build:pages` 生成 `dist-pages/`；`pages-redirect/index.html` 是 GitHub Pages 的跳转页，不参与 margin.fashion 的构建。

## 内容更新

原型导入后运行 `python3 prototype/scripts/sync_share_catalog.py`，提交 `sites/margin-reader-share/public/` 下的目录与图片；合并到 `main` 后自动发布到 margin.fashion。

干净检出时，测试和构建会按 `scripts/pages-media.json` 从固定版本的原始 MOBI 档案恢复缺失配图，下载后核对 SHA-256。恢复的图片与本地阅读器逐字节一致。已在本地导入的图片直接复用。
