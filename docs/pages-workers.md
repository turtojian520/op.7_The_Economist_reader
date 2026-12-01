# 旁读的 GitHub Pages 与 Cloudflare Workers 部署

GitHub Pages 发布 React 阅读器和 `sites/margin-reader-share/demo-public/` 下的原创示例。Cloudflare Worker 提供查词、翻译、概括和状态 API。它从同一份示例目录验证选区与原文。笔记、收藏、词汇和进度仍存储在浏览器内，新站使用自己的存储。

## 本地开发

在仓库根目录运行：

```bash
cd sites/margin-reader-share
npm ci
npm test
npm run build:pages -- --base=/op.7_The_Economist_reader/
```

本地使用 `npm run dev` 可继续测试原有书架。发布构建使用 `vite.pages.config.js`，上线包是 `dist-pages/`。站内导航使用 URL hash，深链接可以直接刷新。

## 发布配置

1. 在 GitHub 仓库的 Settings → Pages 选择 GitHub Actions。仓库变量 `PAGES_WORKER_ORIGIN` 设置为 Worker 的 HTTPS 根地址，如 `https://margin-reader-api.<账号子域>.workers.dev`。
2. 首次发布 Worker 可在阅读器目录运行 `npm run deploy:worker`，需要已登录的 Wrangler。GitHub 自动发布使用仓库变量 `CLOUDFLARE_ACCOUNT_ID` 和 Actions secret `CLOUDFLARE_API_TOKEN`。令牌权限为目标账号的 Workers Scripts Edit。未配置账号变量时，Worker 工作流跳过发布，可继续使用 Wrangler 手动发布。
3. 在 Cloudflare Worker 中设置 `DEEPSEEK_API_KEY`，也可使用 `npx wrangler secret put DEEPSEEK_API_KEY --config wrangler.pages-api.jsonc`。缺少密钥时英文词典仍可回退，AI 翻译和概括会提示尚未配置。
4. 通过 PR 提交修改。PR 运行测试、Pages 构建和 Worker dry run。合并到 `main` 后发布前端，Worker 相关文件变更时触发后端工作流。部署可以在 GitHub Actions 手动重跑。

Worker 的 `READER_ORIGIN` 应与前端的协议和域名一致。GitHub Pages 项目的仓库路径属于 Vite 的 base。CORS 来源校验约束浏览器跨站访问，现有实例内限流控制上游调用频率。生产密钥存放在 Cloudflare，GitHub 部署令牌只用于发布 Worker。

更换公开目录中的内容前，先确认拥有相应的公开发布权限。文章目录变更后同时发布前端和对应的 Worker 版本。
