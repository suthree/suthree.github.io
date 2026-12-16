# suthree.github.io 仓库入口

`suthree` 个人技术主站与脱敏系统架构展厅（纯静态 Astro + MDX + Pagefind + 构建期 KaTeX / 双色自适应矢量拓扑图）。

## 永久红线
- **100% 脱敏**：严禁任何私有 IP、内部私有域名、宿主密钥目录或未公开策略参数入仓或进入 `dist/` 产物。
- **零重型运行时**：零后端进程、零浏览器端 Mermaid JS、零外网字体 CDN、零第三方动态统计裂图。
- **权威规范**：产品定义见 [PRODUCT.md](PRODUCT.md)，视觉系统唯一真源见 [DESIGN.md](DESIGN.md)。

## 本地开发与三档门禁
```bash
pnpm install
pnpm run dev                      # 本地开发预览 (http://localhost:4321)
bash scripts/gate.sh --fast       # 内环极速静态、卫生与源码脱敏快检
bash scripts/gate.sh --skip-db    # 标准交付门禁（全量构建 + Pagefind + 产物/索引脱敏校验）
bash scripts/gate.sh              # 全量发布门禁
```
