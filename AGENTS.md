# suthree.github.io 仓库入口

`suthree` 个人技术主站与脱敏系统架构展厅（纯静态 Astro + MDX + Pagefind + 构建期 KaTeX / 双色自适应矢量拓扑图）。

## 永久红线
- **100% 脱敏**：严禁内部仓库链接、凭据、私有 IP、内部私有域名、宿主密钥目录或未公开策略参数入仓或进入 `dist/` 产物。
- **零重型运行时**：零后端进程、零浏览器端 Mermaid JS、零外网字体 CDN、零第三方动态统计裂图。
- **权威规范**：产品定义见 [PRODUCT.md](PRODUCT.md)，视觉系统唯一真源见 [DESIGN.md](DESIGN.md)。

## 本地开发与三档门禁

使用 Bash、Git、Node.js 22 和 pnpm 10。从已审阅的脚本目录手动安装 `check-repo-hygiene` 到 `PATH`。门禁不会自动安装工具。缺少该命令时会提示并跳过卫生检查，命令执行失败则阻断门禁。

源码和 Git 历史必须通过脱敏扫描。交付前运行 `--skip-db`，确认静态页面、构建产物和 Pagefind 索引通过验证。本站无需数据库。

```bash
pnpm install --frozen-lockfile
pnpm run dev                      # 本地开发预览 (http://localhost:4321)
bash scripts/gate.sh --fast       # 内环极速静态、卫生与源码脱敏快检
bash scripts/gate.sh --skip-db    # 标准交付门禁（全量构建 + Pagefind + 产物/索引脱敏校验）
bash scripts/gate.sh              # 全量发布门禁
```
