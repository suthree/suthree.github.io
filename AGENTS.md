# suthree.github.io 仓库入口

个人技术主站与脱敏系统架构展厅（纯静态 Astro + MDX + Pagefind + 构建期 KaTeX / 双色矢量图）。

## 冲突裁决优先级（`A > B`）
1. **源码/历史/`dist/`/索引 100% 脱敏（零私有域名/IP/内部仓/密钥路径/未公开策略参数）> 案例细节展示**
2. **构建期静态渲染与本地自托管资源 > 浏览器端重型运行时（Mermaid JS）、外网 CDN 或动态裂图**
3. **遵循 [PRODUCT.md](PRODUCT.md) 与 [DESIGN.md](DESIGN.md) 单一视觉真源 > 页面局部私自覆写样式**

## 本地三档门禁
依赖 Node.js 22、pnpm 10 与 `PATH` 中的 `check-repo-hygiene`：
```bash
pnpm install --frozen-lockfile
bash scripts/gate.sh --fast       # 内环卫生与源码脱敏快检
bash scripts/gate.sh --skip-db    # 标准交付门禁（全量构建 + Pagefind + 产物脱敏校验）
bash scripts/gate.sh              # 全量发布门禁
```
