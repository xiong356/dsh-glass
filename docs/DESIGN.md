# @xiong356/dsh-glass-theme 主题市场版 · 设计文档 v1

> 目标读者：插件作者本人 / 后续接手的 agent。
> 基线：DSH Desktop 0.2.2-rc.5（当前），兼容目标 0.2.3 与 0.3.0；平台 Windows 10/11（其余平台按 Electron 同构处理）。
> 本文所有 API 名称、槽位名、索引字段均来自本机 `app.asar` 实际源码，未杜撰；推断处标注「推断」。

---

## 0. 产品定位

一句话：**DSH 的第三方主题引擎 + 主题市场**——8 套内置主题、可自定义背景图与玻璃参数、市场在线预览/安装/卸载/详情，全部不侵入宿主核心。

三层能力：

| 层 | 能力 | 生效方式 |
|---|---|---|
| 主题引擎 | 8 内置 + 用户自定义 + 市场主题；透明度/模糊/高光/描边/圆角/背景图 | 即时（CSS 变量 + 单 `<style>`） |
| 主题市场 | 搜索、分类、排序、在线预览、安装/更新/卸载 | 数据型安装，热生效，无需重启 |
| 插件分发 | 本插件本体作为 npm 包，进入 DSH 官方插件市场 | 走官方插件市场（安装需重启，这是宿主语义） |

为什么不做成「改宿主主题系统」：`@deepseek-ai/dsh-client-ui-theme` 的 `THEME_PREFERENCES = ['light','dark','system']` 是**封闭枚举**，只暴露字体大小/字体族；官方没有第三方主题注册表。因此第三方主题只能走「注入 CSS + 覆写 `--dsw-alias-*` 设计令牌」这条路（皮肤中心也是这么做的）。这是我们与其他主题插件的共同底座，不是取巧。

---

## 1. UX 定义

### 1.1 用户任务（按重要性）

1. 「我想让界面好看一点」→ 逛主题库，点一张卡，立刻看到效果。
2. 「我要微调」→ 调透明度/模糊/背景图，实时预览，满意后保存。
3. 「我想找更多主题」→ 进市场，搜索/浏览，看大图预览，装一个试试，不满意卸掉。
4. 「我换电脑了」→ 导出配置，另一台导入。

### 1.2 入口与信息架构

```
设置 → 外观 → 玻璃主题（settings.section，唯一主入口）
├─ 顶部标签：主题库 | 自定义 | 市场 | 关于
├─ 主题库：8 张内置卡 + 已装市场主题卡（同一网格）
├─ 自定义：背景（纯色/渐变/图片）、玻璃（透明度/模糊/高光/描边）、布局（圆角/紧凑度）、文字（字号/对比度增强）
├─ 市场：搜索框 + 分类 + 排序 + 卡片网格 → 详情浮层（shell.overlay）
└─ 关于：版本、作者、许可、导出/导入配置、恢复默认、卸载残留说明
```

补充入口（可选，默认关闭）：侧边栏底部一个「主题」按钮（`sidebar.panellist` 槽 + 宿主侧配置开关），用于不想进设置的用户。

### 1.3 关键流程

**A. 应用内置主题**：点卡片 → 卡片高亮 + 右侧预览区淡入 → 写 CSS 变量（rAF 合并）→ 300ms 内完成 → 若 3 秒无变化，出「没生效？」帮助浮层（带排查三连：样式节点是否存在、`data-gt-theme` 是否在、body 背景计算值）。

**B. 自定义背景图**：选择本地图片 → 前端压缩（长边 ≤ 2560，WebP/JPEG，≤ 4MB）→ 存 IndexedDB → 生成 blob URL 写入 `--gt-bg-image` → 提供「适应方式（cover/contain/tile）」与「蒙层浓度」两个二级参数。

**C. 市场安装**：市场卡 → 详情浮层（大图、说明、版本、体积、兼容标记）→ 「安装」→ 进度（下载/校验/解包）→ 成功 toast + 「立即应用」按钮。失败按错误码给可执行建议（网络/校验失败/磁盘权限/版本不兼容）。

**D. 卸载**：详情浮层「卸载」→ 二次确认（说明会被删除、当前若在用则回退默认）→ 删除目录 + 刷新列表。

### 1.4 状态设计（必须全部覆盖）

| 场景 | 表现 |
|---|---|
| 加载中 | 骨架卡（8 个灰块，无 spinner 抖动） |
| 空-内置 | 不可能（内置永远有 8 套） |
| 空-市场无网络 | 插画 + 「检查网络后重试」+ 显示上次缓存时间 + 「离线可用内置主题」提示 |
| 空-搜索无结果 | 「没有找到「xxx」」+ 清除搜索 + 推荐 3 个热门标签 |
| 失败-索引损坏 | 降级：只用缓存/内置，顶部黄条说明 |
| 失败-安装校验不过 | 详情内联红条 + 错误码 + 「重试 / 换版本 / 反馈」 |
| 权限-目录不可写 | 说明具体路径与原因，给「以管理员重启」或「换个主题目录」选项 |
| 首次安装 | 一次性引导（3 步，可跳过），说明「不影响官方浅色/深色偏好」 |

---

## 2. 视觉设计

### 2.1 设计语言

- **完全继承宿主令牌**：颜色一律用 `--dsw-alias-*`（label/bg/border/brand），不在 UI 里写死颜色；暗色模式自动成立。
- **尺寸**：卡片圆角 12（主题参数可改 0–24）；控件圆角 8；间距 8 的倍数；分隔线 1px `--dsw-alias-border-l1`。
- **克制**：无渐变按钮、无假阴影；hover 只做 1px 上浮 + 边框提亮；选中态用 2px 品牌色左竖条，不用大面积高亮。
- **图标**：16px 线性，与宿主同粗细；不引入图标库（内联 SVG ≤ 8 个）。

### 2.2 主题库卡片

```
┌──────────────────┐  220×140 预览图（16:10，真实渲染的缩略图，非示意图）
│  [preview]       │  卡片 236×196，内边距 8
├──────────────────┤  名称 14/600，作者/来源 12/次要色
│ 晨雾 Aurora      │  右下角：内置徽标 / 已安装 ✓ / 可更新 ↑
└──────────────────┘
```

- 预览图来源：内置主题用构建期生成的两张缩略（light/dark，880×495 JPEG）；市场主题用索引里的 `preview` URL（相对索引解析）。
- 悬停：`translateY(-1px)` + `border-color: var(--dsw-alias-border-l3)`；键盘聚焦同效 + 1px 外圈。

### 2.3 参数滑杆

- 行高 32，左标签 88px，中间滑杆自适应，右数值 44px 等宽（`tabular-nums`）。
- 双击标签复位该参数；`Shift+拖动` 步进 ×10 粗调。
- 实时生效，但**只在拖动结束写持久化**（避免每帧写存储）。

### 2.4 市场详情页（shell.overlay）

- 全屏遮罩 `rgba(0,0,0,.32)` + 居中卡片 `min(960px, 92vw)`，`max-height: 88vh` 内部滚动。
- 顶部 960×600 等比大图（light/dark 切换按钮）；右侧 sticky 安装卡（版本下拉、大小、更新时间、安装按钮）。
- 底部：更新日志（折叠，默认 3 条）。

### 2.5 字体与可读性（硬指标）

- 正文 13–14px（跟随官方 `--dsh-content-font-size`），最小 12px。
- 对比度：正文 ≥ 4.5:1，次要文字 ≥ 4.5:1（不是 3:1），禁用态 ≥ 3:1。玻璃面板上的文字，在**背景最亮的像素**上取样校验（我们用 8 套预设的背景极值做回归测试）。
- 玻璃面板默认自带 `--gt-fill-k` 保底（≥0.35），用户把透明度拉到最低时自动叠加文字阴影/底色保护，避免「拉到底看不清」。
- 不在正文使用 `backdrop-filter` 的容器里做长时间阅读区（输入框用 ::before 磨砂，卡片本体不模糊，这是之前踩过的坑）。

---

## 3. 功能完整性清单

### P0（第一版必须交付）

| # | 功能 | 验收要点 |
|---|---|---|
| 1 | 设置入口 `settings.section` | 中文/英文标题正确；重复挂载幂等 |
| 2 | 8 套内置主题 | 见 §4.2 名单；每套有 light/dark 两套令牌与背景 |
| 3 | 自定义背景 | 纯色/渐变/本地图片；图片压缩；三种适应方式；持久化 |
| 4 | 玻璃参数 | 透明度、模糊、高光、描边、圆角；实时预览 |
| 5 | 持久化 | 重启 DSH 后配置不丢；版本升级迁移 |
| 6 | 主题市场 | 索引拉取、搜索、分类、排序、分页/加载更多 |
| 7 | 在线预览 | 沙箱渲染 mock 页面 + 主题 CSS（无脚本） |
| 8 | 安装/更新/卸载 | sha256 校验、版本比对、卸载清理、失败回滚 |
| 9 | 详情页 | 大图、元信息、更新日志、版本列表、兼容标记 |
| 10 | 导出/导入/恢复默认 | JSON 文件，含参数不含图片（图片可选内联） |
| 11 | 中英双语 | `ctx.locale.register` + 语言包；无硬编码中文 |
| 12 | 不侵入核心 | 只注册槽位/路由/样式；卸载后宿主 DOM 干净 |

### P1

- 主题包签名 / 官方索引白名单；离线缓存与「检查更新」；评分与下载数（索引字段，非实时）；跟随系统深浅色的主题变体；`shell.overlay` 快捷键（Esc 关闭）。

### P2（不做或延后）

- 服务端账号体系与云同步；主题编辑器（可视化改 CSS）；社区评分写回；自动切换（按时段/应用）。

---

## 4. 技术实现

### 4.1 总体架构

```
┌─────────────── DSH 宿主（Electron，不改一行）───────────────┐
│ 客户端 UI（React）                                          │
│   settings.section ──► 设置页「玻璃主题」                    │
│   shell.overlay    ──► 市场详情浮层                          │
│   lib/client.js：主题引擎（CSS 变量/语义锚点）+ 市场 UI       │
│         │ fetch 同源 /api/glass-theme/*                     │
│ 宿主进程                                                     │
│   lib/index.js：ctx.webServer.register 路由                  │
│   ~/.dsh/themes/<id>/  主题包缓存目录                        │
└──────────────────────────────────────────────────────────────┘
         │ 发布侧
         ├─ npm: @xiong356/dsh-glass-theme（插件本体）
         └─ 市场索引: themes-index.json（GitHub Pages/raw，格式见 §4.5）
```

**为什么 host 半必须有**：客户端无法写磁盘、无法跨域拉取被 CSP 限制的远端索引、无法解压校验。宿主半只做三件事：**代理下载、校验、落盘**；不做任何 UI 逻辑。

### 4.2 数据模型

**主题清单（ThemeManifest v1）**

```jsonc
{
  "manifestVersion": 1,
  "id": "aurora",                    // ^[a-z][a-z0-9-]{1,31}$
  "name": { "zh": "晨雾", "en": "Aurora" },
  "author": "xiong356",
  "version": "1.0.0",                // SemVer
  "description": { "zh": "…", "en": "…" },
  "tags": ["glass", "light"],
  "preview": { "light": "preview/light.jpg", "dark": "preview/dark.jpg" },
  "css": "theme.css",                // 包内相对路径；或 index 里内联
  "backgrounds": ["assets/bg-light.jpg", "assets/bg-dark.jpg"],
  "defaults": { "opacity": 38, "blur": 16, "glare": 100, "rim": 100, "radius": 16 },
  "engines": { "plugin": ">=0.2.0" }
}
```

**8 套内置主题（暂定）**

| id | 名称 | 主张 | 关键参数 |
|---|---|---|---|
| aurora | 晨雾 | 冷调渐变，最百搭 | opacity 38 / blur 16 |
| dawn | 破晓 | 暖粉橙，白天 | 42 / 14 |
| mint | 薄荷 | 青绿，低饱和 | 40 / 18 |
| nebula | 星云 | 紫蓝深色 | 深色 55 / 24 |
| ocean | 深海 | 蓝绿深色 | 52 / 20 |
| sakura | 樱 | 樱粉玻璃 | 36 / 12 |
| graphite | 石墨 | 极简灰，高对比 | 62 / 8 |
| ink | 墨 | 黑白，纸感 | 70 / 4 |

> 现有 `src/presets.js` 只有 6 套（aurora/dawn/mint/nebula/ocean/custom），M1 补齐 8 套并统一两侧（light/dark）令牌。

**用户配置（`dsh-glass-theme.v2`，localStorage；图片在 IndexedDB）**

```jsonc
{ "themeId": "aurora", "mode": "auto",
  "params": { "opacity": 38, "blur": 16, "glare": 100, "rim": 100, "radius": 16, "contrast": 1 },
  "background": { "kind": "image", "fit": "cover", "scrim": 30, "imageId": "bg-1" },
  "schemaVersion": 2 }
```

### 4.3 宿主侧接口契约（HTTP，同源，`auth: "anonymous"`）

全部落在 `ctx.webServer.register({ kind, path, auth, handler })`（与皮肤中心同款机制）。

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/glass-theme/market/index?force=1` | 拉取并校验索引；10 分钟缓存；返回 `{ok, fetchedAt, source, themes[]}` |
| GET | `/api/glass-theme/market/theme/:id` | 单主题元信息 + 版本列表 |
| POST | `/api/glass-theme/market/install` | `{id, version}` → 下载 tgz → sha256 校验 → 解包到 `~/.dsh/themes/<id>/` → 返回 `{ok, id, version}` |
| POST | `/api/glass-theme/market/uninstall` | `{id}` → 删目录（内置 id 拒绝） |
| GET | `/api/glass-theme/themes` | 本地已装列表（内置 + 市场 + 用户），含版本与来源 |
| GET | `/api/glass-theme/asset/:id/:file` | 主题资产（preview/css/bg），`Cache-Control: immutable` |

**安全约束**：`id` 必须匹配 `^[a-z][a-z0-9-]{1,31}$`；`file` 解析后 realpath 必须在主题目录内；只写 `$DSH_HOME/themes`；下载仅 https；sha256 不匹配直接拒绝；CSS 过白名单（禁 `@import`、远程 `url(`、`expression(`、`behavior`）。

### 4.4 主题引擎（客户端）

三层，全部可降级：

1. **令牌层**：覆写 `--dsw-alias-*`（列在 `src/theme.css` 的 `:root` 块）。缺失的 token 用 `var(--x, 兜底)`。
2. **语义层**：`data-dsh-surface` / `data-dsh-part` 属性（宿主布局的语义锚点），由客户端适配器在 DOM 就绪时打上，并用 `MutationObserver` 跟随 React 重渲染（只观察原生锚点属性，避免自触发）。
3. **背景层**：`html`/`body` 背景 + `[id="root"]` 透明（宿主 `#root` 默认不透明，必须显式置透明，否则整页白底盖住主题）。

**主题切换**：单个 `<style id="dsh-glass-theme">` 的 `textContent` 整体替换（不逐条改规则），变量写在 `documentElement.style`，一次 rAF 内完成，避免闪烁。
**卸载**：移除 style 节点、清 `--gt-*`、移除属性、断开 observer。

### 4.5 市场索引格式（自建，v1）

```jsonc
{
  "format": 1,
  "updatedAt": "2026-12-11T00:00:00Z",
  "themes": [{
    "id": "sakura", "name": { "zh": "樱", "en": "Sakura" },
    "author": "…", "versions": [{
      "version": "1.2.0", "publishedAt": 1765000000,
      "download": "https://github.com/…/sakura-1.2.0.tgz",
      "size": 48211, "sha256": "…",
      "engines": { "plugin": ">=0.2.0" }
    }],
    "preview": { "light": "…jpg", "dark": "…jpg" },
    "tags": ["glass"], "category": "glass"
  }]
}
```

托管：GitHub Release 附件（图/包）+ `raw.githubusercontent.com` 上的 `index.json`；后续可换 CDN。

**与官方插件市场的关系**（重要，避免重复造轮子）：

- 插件**本体**发布到 npm，并提交一份 **官方 plugin market index（format 1）** 条目（`dsh-plugin-market-index` 的字段：`name/title/description/versions[].source{type:'npm'}/engines.dsh`），这样它会出现在「插件 → 发现」页，由官方 UX 完成安装/卸载/详情，宿主用 `pnpm add` 安装（**安装插件本体需要重启，这是宿主语义，界面要明确告知**）。
- **主题**是数据，不需要重启，所以主题市场必须由我们自己实现（官方市场只处理插件包）。

### 4.6 i18n 与无障碍

- i18n：`ctx.locale.register('glassTheme', { zh, en })` + `ctx.locale.bind('glassTheme')`；`dsh.client.inject` 里声明 `@deepseek-ai/dsh-client-locale`。所有文案走 `t('key')`，CI 校验 zh/en key 集合一致。
- 无障碍：Tab 顺序 = 视觉顺序；卡片 `role="radio"` + `aria-checked`；滑杆 `role="slider"` + `aria-valuenow`；详情浮层聚焦陷阱 + Esc 关闭 + `aria-modal`；颜色对比 CI 校验。

### 4.7 性能预算

| 指标 | 预算 |
|---|---|
| 主题切换到视觉完成 | ≤ 100ms（目标 1 帧） |
| 设置页首次渲染 | ≤ 150ms（不含预览图） |
| 市场索引解析（100 主题） | ≤ 50ms |
| 单主题 CSS | ≤ 120KB（gzip 后 ≤ 25KB） |
| 预览图 | ≤ 120KB/张，`loading="lazy"` |
| 常驻内存增量 | ≤ 15MB |

### 4.8 兼容性

- `engines.dsh`: `">=0.2.2-rc.2 <0.4.0-0"`（与 skin-center / dshmarket 的区间对齐）。
- 不依赖 `@deepseek-ai/dsh-client-ui-primitives`：0.2.2-rc.5 的 asar 内没有它的独立包目录（只有第三方 dshmarket 在 devDeps 里引用），因此 UI 只用 React + 自有 CSS，避免版本耦合。
- 宿主类名是 CSS Modules 哈希（如 `.mP3x-q_frame`、`.xMeOpW_body`），**只做兜底**，主路径走 `data-*` 语义锚点；每次 DSH 升级跑一次冒烟脚本。

---

## 5. 约束、风险与对策

| # | 风险 | 影响 | 对策 |
|---|---|---|---|
| R1 | 宿主升级改 DOM/令牌名 | 主题局部失效 | 语义锚点 + `var(--x, fallback)`；版本探测；降级到「仅令牌」模式 |
| R2 | 与皮肤中心同时启用 | 两者抢同一批 token，视觉错乱 | 检测 `html[data-dsh-skin]` 存在时顶部提示「已有皮肤中心皮肤生效，二者互斥」，提供「只看不冲突」模式 |
| R3 | 恶意主题 CSS（钓鱼叠字/全屏假按钮） | 用户被骗 | 白名单过滤（禁 `position:fixed` 于极高层级、禁 `content` 大段文本、禁远程 url）；预览永远在 `iframe sandbox` 内渲染 |
| R4 | 卸载插件后残留 | 磁盘垃圾、残留样式 | 卸载时清理 `~/.dsh/themes` 与本插件 localStorage/IndexedDB；提供「彻底清理」按钮 |
| R5 | 自定义大图 | 内存/存储膨胀 | 前端压缩 + IndexedDB + 上限 4MB + LRU 保留 3 张 |
| R6 | Electron 禁用内联 style（CSP） | 主题整体失效 | 已知宿主允许（皮肤中心同法）；仍有兜底：`document.adoptedStyleSheets` |
| R7 | 市场索引被劫持 | 安装恶意主题 | 索引与包都走 https + sha256；索引作者字段与包内一致校验；后续加签名 |
| R8 | 0.3.0 未实测 | 未知破坏 | 发布前在 0.2.3/0.3.0 各跑一遍冒烟（`dsh plugin add` + 载入 + 8 主题切换） |

---

## 6. 验收计划

### 6.1 单元测试（`node --test`，纯 Node，无宿主）

- manifest 校验：必填/未知字段/非法 id/版本号/SemVer。
- 索引校验：字段类型、未知版本丢弃、排序、缓存。
- 路径安全：`../`、绝对路径、符号链接、大小写绕过。
- CSS 白名单：`@import`、远程 url、expression、超大文本。
- 参数归一化：透明度 0–100 → 0–1、越界 clamp、旧配置迁移 v1→v2。

### 6.2 冒烟测试（VM 里加载 `lib/client.js`）

- 模块注册、`apply()` 不抛错、`<style>` 注入、宿主诊断文件写入、卸载后 DOM 干净。

### 6.3 端到端（本机真实桌面）

| # | 用例 | 期望 |
|---|---|---|
| E1 | 装插件 → 重启 → 设置出现「玻璃主题」 | 可见、可交互 |
| E2 | 8 套主题逐个切换 | 每次 ≤ 100ms，light/dark 都正确 |
| E3 | 透明度拉到 0/100、模糊拉到 0/40 | 文字仍可读（对比度断言） |
| E4 | 自定义背景图（PNG 8MB） | 压缩后 ≤ 4MB，应用成功 |
| E5 | 导出 → 恢复默认 → 导入 | 参数与主题一致 |
| E6 | 市场搜索/分类/排序 | 结果正确，空态正确 |
| E7 | 安装主题 → 立即应用 → 卸载 | 目录创建/删除正确，界面回退 |
| E8 | 断网进市场 | 显示缓存时间与重试，内置不受影响 |
| E9 | 重启后 | 配置与已装主题都在 |
| E10 | 卸载插件 | 目录清理、样式移除、宿主无残留 |

### 6.4 视觉验收

- 三个分辨率（1280×800 / 1440×900 / 1920×1080）× 两种缩放（100%/150%）× light/dark，共 12 张截图。
- 文字对比度：对 8 套主题的正文区域取样，≥ 4.5:1。
- 键盘走查：仅用 Tab/Enter/Esc 完成「切主题 → 调参 → 进市场 → 看详情 → 关闭」。

---

## 7. 仓库结构（目标态）

```
dsh-glass-theme/
├── package.json              # dsh.bundle.patch + dsh.client.platform + engines
├── cordis.patch.yml          # host/client 两个 insert
├── lib/                      # 构建产物（index.js / client.js）
├── src/
│   ├── index.js              # host 半：路由、下载、校验、落盘
│   ├── client.body.js        # 主题引擎 + 市场 UI（React.createElement）
│   ├── presets.js            # 8 套内置主题参数
│   ├── theme.css             # 主题样式（由 skin 源转换，含令牌层）
│   ├── market/
│   │   ├── index-schema.js   # 索引校验
│   │   └── store.js          # 市场状态机（idle/loading/ready/error）
│   └── locales/zh.js|en.js
├── docs/DESIGN.md            # ← 本文
├── scripts/build.mjs         # 内联 CSS/语言包 → lib/client.js
├── scripts/make-theme-css.mjs
├── scripts/make-previews.mjs # 生成 8 套预览图
├── tests/                    # 单元 + 冒烟
└── market/                   # 发布用：index.json + 主题包 + 预览图
```

## 8. 里程碑

| 里程碑 | 内容 | 预估 |
|---|---|---|
| M1 | 8 套主题 + 自定义背景 + 5 个参数 + 导入导出 | 1–2 天 |
| M2 | host 路由 + 市场索引 + 安装/卸载/详情 | 2 天 |
| M3 | i18n、无障碍、性能预算、对比度回归 | 1 天 |
| M4 | 发布：npm + 官方索引 format 1 + awesome-dsh-plugin PR + 兼容矩阵 | 1 天 |

---

## 9. 待确认（需要拍板）

1. 市场索引托管在哪：GitHub Pages（免费、无后端）还是自有域名？决定下载 URL 与限流策略。
2. 8 套主题是否按 §4.2 的名单？有没有想保留/替换的（现有 presets 只有 6 套）。
3. 主题市场要不要「评分/下载数」：无后端时只能展示索引里的静态字段，是否接受？
