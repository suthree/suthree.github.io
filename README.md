# suthree.github.io

`suthree` 的个人对外技术名片与脱敏系统架构案例展厅（Architecture Case Studies）。

- **线上主站**：<https://suthree.github.io>
- **技术栈**：Astro Static + MDX + Pagefind（`⌘K` 纯静态全文检索）+ 构建期 `rehype-katex` 公式渲染 + 双色 CSS 变量自适应矢量架构图（0 客户端图表 JS、0 外网字体请求）
- **双平台同源**：同一 `main` 分支静态产物同时兼容 GitHub Pages 与 Cloudflare Pages（预留 `PUBLIC_CF_BEACON_TOKEN` 与 `PUBLIC_MEDIA_BASE_URL` 配置位）

## 本地构建与验证

使用 Node.js 22 和 pnpm 10，按 [本地验证说明](AGENTS.md) 手动安装卫生检查工具。

```bash
pnpm install --frozen-lockfile
pnpm run dev
bash scripts/gate.sh
```

视觉规范详见 [DESIGN.md](DESIGN.md)，产品范围详见 [PRODUCT.md](PRODUCT.md)。
