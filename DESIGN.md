# DESIGN.md · Precision Swiss Ledger (`suthree.github.io`)

> 视觉与交互唯一真源。承袭瑞士工程台账（Precision Swiss Ledger）纪律：1px 结构细线网格、冷静青碧单一强调色、首屏零闪烁三态主题（浅色 / 深色 / 自动）、全站对比度 ≥ 4.5:1（WCAG AA）、零外网字体请求。

## 1. 色彩体系（三态主题：`light` / `dark` / `auto`）

全站仅通过 CSS Custom Properties 取色，首帧 `<head>` 内联脚本同步写入 `document.documentElement.dataset.theme` 与 `meta[name="theme-color"]`，偏好持久化于 `localStorage['suthree.theme']`。

| 变量 | `[data-theme="light"]` | `[data-theme="dark"]` | 用途与对比度约束 |
| --- | --- | --- | --- |
| `--bg-canvas` | `#f4f6f9` | `#0c0f14` | 页面石板底色 |
| `--bg-surface` | `#ffffff` | `#131820` | 主台账面、阅读栏、架构图画布 |
| `--bg-elevated` | `#eef2f6` | `#1a212c` | 表头、规格带、按键表面 |
| `--bg-subtle` | `#f8fafc` | `#10151c` | 代码块底、公式底、内嵌图框底 |
| `--bg-hover` | `#e2e8f0` | `#1f2836` | 行悬停与检索高亮态 |
| `--border-subtle` | `rgba(15, 23, 42, 0.09)` | `rgba(148, 163, 184, 0.12)` | 内部 1px 分隔细线 |
| `--border-default` | `rgba(15, 23, 42, 0.16)` | `rgba(148, 163, 184, 0.22)` | 台账主网格 1px 结构线 |
| `--border-strong` | `rgba(15, 23, 42, 0.32)` | `rgba(148, 163, 184, 0.38)` | 焦点框、拓扑主干连线 |
| `--text-primary` | `#0f172a` (17.8:1) | `#e6ecf4` (13.9:1) | 标题、正文、核心契约值 |
| `--text-secondary` | `#334155` (10.2:1) | `#b2bfd0` (9.1:1) | 摘要、表格正文、图注 |
| `--text-muted` | `#475569` (7.5:1) | `#94a3b8` (6.8:1) | 元数据键名、时间戳、页脚 |
| `--accent` | `#0b5f58` (7.7:1) | `#66c7ad` (9.6:1) | 唯一强调色：当前态、链接、拓扑主路径 |
| `--accent-hover` | `#08423d` | `#85dec5` | 链接与控件悬停 |
| `--accent-tint` | `rgba(11, 95, 88, 0.08)` | `rgba(102, 199, 173, 0.14)` | 选中态底、架构核心域高亮底 |
| `--on-accent` | `#ffffff` | `#07130f` | 强调底上的反白文本 |

## 2. 排版与字阶

- **正文无衬线（`--font-sans`）**：`-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Noto Sans CJK SC", system-ui, sans-serif`（零外网请求）。
- **代码与台账编号（`--font-mono`）**：自托管本地 `JetBrains Mono` Latin WOFF2 + `ui-monospace, SFMono-Regular, Menlo, monospace`。
- **数字纪律**：全站表格、编号、指标、日期强制 `font-variant-numeric: tabular-nums`。
- **阅读栏宽**：长文正文栏严格锁定 `65–72ch`（`max-width: 68ch`），行高 `1.68`；标题 `text-wrap: balance`，段前距大于段后距。
- **反套路红线**：严禁标题上方放无意义装饰眉标（eyebrow / kicker）；严禁渐变字；严禁 emoji 充当 UI 图标（统一使用 `1.5px` 描边矢量图标）。

## 3. 版式骨架与浏览器原生表面

- **台账网格**：最大宽 `1160px`，外边距桌面 `32px` / 移动 `16px`。采用 **1px 细线台账分栏**，严禁卡片套卡片，严禁边框叠加宽软阴影（浮层阴影仅限吸顶栏与 `⌘K` 检索模态框）。
- **原生表面主题化**：统一接管 `::selection`、`caret-color`、`:focus-visible`（`2px solid var(--accent)`）、`scrollbar-color` 与链接下划线偏移（`text-underline-offset: 0.24em`）。
- **双色矢量拓扑图**：所有系统架构图均为内联语义 `<svg>`，仅引用上述 CSS 变量着色，随主题瞬时同步，0 客户端图表脚本。
