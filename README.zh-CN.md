<p align="center">
  <img src="./icon.svg" width="96" height="96" alt="@xiong356/dsh-glass-theme 图标" />
</p>

<h1 align="center">玻璃主题 · @xiong356/dsh-glass-theme</h1>

<p align="center"><strong>为 DeepSeek Harness（DSH）打造的玻璃拟态主题。</strong><br>
真实背景 · 两套高光方案 · 每个方案独立调节 · 三张程序背景。</p>

<p align="center">
  <a href="#安装"><img src="https://img.shields.io/badge/version-0.5.73-8b5cf6?style=flat-square" alt="版本 0.5.73"></a>
  <a href="#兼容性"><img src="https://img.shields.io/badge/DSH-0.2.2--rc.2%20to%200.4.0-06b6d4?style=flat-square" alt="DSH 兼容范围"></a>
  <a href="#功能"><img src="https://img.shields.io/badge/%E9%AB%98%E5%85%89%E6%96%B9%E6%A1%88-2-0ea5e9?style=flat-square" alt="两种高光方案"></a>
  <a href="#功能"><img src="https://img.shields.io/badge/%E8%83%8C%E6%99%AF-3%20%E5%BC%A0%E7%A8%8B%E5%BA%8F-ec4899?style=flat-square" alt="三张程序背景"></a>
  <a href="#参数说明"><img src="https://img.shields.io/badge/%E6%8E%A7%E4%BB%B6-%E6%AF%8F%E4%B8%AA%E6%96%B9%E6%A1%88%E7%8B%AC%E7%AB%8B-f97316?style=flat-square" alt="每个方案独立控件"></a>
  <a href="#开发"><img src="https://img.shields.io/badge/%E6%B5%8B%E8%AF%95-34%20passing-22c55e?style=flat-square" alt="34 项测试通过"></a>
  <a href="#许可"><img src="https://img.shields.io/badge/license-MIT-16a34a?style=flat-square" alt="MIT 许可"></a>
  <a href="#功能"><img src="https://img.shields.io/badge/stack-CSS%20%2B%20WebGL-334155?style=flat-square" alt="CSS 与 WebGL"></a>
  <a href="#功能"><img src="https://img.shields.io/badge/local-no%20uploads-64748b?style=flat-square" alt="本地运行，不上传"></a>
</p>

<p align="center"><a href="README.md">English</a> · <strong>简体中文</strong></p>

---

为 [DeepSeek Harness](https://github.com/deepseek-ai) 提供的一套**可调参数**的玻璃拟态（glassmorphism）主题。
自带完整样式与设置面板，不依赖皮肤中心，也不会写进 DSH 安装目录。

> 当前为 0.5.73 正式版：功能完整、可安装、可卸载；[发布页](https://github.com/xiong356/dsh-glass/releases/tag/v0.5.73) · 尚未发布到 npm。

包名已从 `dsh-glass-theme` 改为 `@xiong356/dsh-glass-theme`，避开 npm 上其他作者的同名包。浏览器存储键和样式节点 id 沿用旧前缀，已有设置会继续生效。

## 功能

- **整套玻璃界面**：背板背景 + 半透明面板 + 背景磨砂 + 顶部高光 + 内描边 + 柔和投影，浅色 / 深色两套配色各自成体系。
- **两种高光方案**（`设置 → 玻璃主题 → 高光方案`）：
  - **分层背滤 · CSS**（默认）：`backdrop-filter` 模糊 / 饱和度 + 半透明玻璃层 + 顶部渐亮 + 内描边。不折射背景，静态、稳定。
  - **菲涅尔着色器 · WebGL**：一块全屏画布重画背景与四周玻璃面，用圆角 SDF 法线做边缘折射、20 次螺旋采样的磨砂和带方向的高光。WebGL 不可用或使用自定义背景图片时会自动回退到默认 CSS 外观，其余参数继续生效。
- **3 张程序背景**：极光帘 Aurora Veil、雨夜霓虹 Rain Neon、彩色玻璃窗 Stained Glass。三张都由 Canvas 在本机实时生成，不读取图片文件；深浅色模式都**原图直出**，背景上不叠提亮白纱或压暗层。旧配置里已下线的预设会自动回落到「极光帘」。
- **自定义背景图片**：本地上传，自动压缩到长边 2000px 后存在浏览器本地（不上传任何服务器）；同样不再叠提亮或压暗层。
- **按方案切换的参数**：每个高光方案各有 **7 个独立参数**——3 个专属滑杆 + 本方案外观（面板不透明度 / 圆角）+ 输入框（不透明度 / 磨砂度，见下方参数表）。第一次切到某个方案时使用该方案的默认值，之后切回会恢复该方案上次的值；两组互不覆盖。切换方案时参数区整组同步切换。「回复内容」的不透明度跟随当前方案的输入框（同一滑杆值、同一 fillK 曲线），磨砂度仍对两个方案通用。拖动即时生效，自动保存在本机。
- **开关与完全回滚**：面板里的开关立刻移除全部注入样式；卸载插件即彻底恢复官方外观。

## 安装

```powershell
dsh plugin --profile desktop add <本仓库目录或 tgz 包>
```

安装完**必须重启 DSH**（桌面版不会自动重启）。重启后打开 `设置 → 玻璃主题`。

## 使用

1. 打开 `设置 → 玻璃主题`。
2. 在「高光方案」里选「分层背滤」或「菲涅尔着色器」。菲涅尔着色器需要 WebGL。
3. 点三张程序背景缩略图切换背景，或点「上传自定义图片」选一张本地图片。
4. 拖当前方案下的三个专属滑杆，再设置「本方案外观」的面板不透明度和圆角、「输入框 · 当前方案」中的不透明度和磨砂度；最后是「回复内容」的磨砂度（其不透明度跟随当前方案输入框，并与设置页两处滑杆同步）。切换方案时整组参数都会换成该方案自己的值；全部即时生效并保存在本机浏览器存储（`localStorage`），换会话、重启都保留。

## 参数说明

每个方案各有 **7 个独立参数和 7 个默认值**：3 个专属滑杆 + 面板不透明度 + 圆角 + 输入框不透明度 + 输入框磨砂度，只在选中该方案时显示。数值分别保存在 `dsh-glass-theme:v2` 的 `a* / c*` 字段，切换方案不会覆盖别组；第一次使用某方案时为该方案默认值，切回时恢复上次的值。点「恢复当前方案默认」只重置当前方案，其他方案、背景与自定义图片保留。「回复内容」的不透明度由当前方案输入框控制（0.5.73 起不再独立），磨砂度对两个方案通用。

### 不透明度（面板与输入框分开，每个方案各一份，默认均为 50%）

「本方案外观 · 不透明度」控制**界面面板 / 对话区 / 侧边栏**的填充；「输入框 · 不透明度」同时控制输入框与回复内容（两者共用同一滑杆值和 fillK）。它们都只作用于界面层，背景图本身不叠白纱、不随它们变化。两条曲线相同：`fillK = (opacity / 50) ^ 2.74`：

| 滑杆 | fillK | 效果 |
| --- | --- | --- |
| 0% | 0 | 面板填充完全透明，能看到没有漂白的原背景 |
| 50% | 1 | 各方案默认值，承接原有观感 |
| 80% | ≈ 3.62 | 大多数浅色面板已接近实白 |
| 100% | ≈ 6.68 | 完全不透明白色遮挡（浅色面板 `.15 × fillK > 1`） |

菲涅尔着色器在 WebGL 里用同一条 `fillK` 曲线：0% 不进入玻璃层、50% 起叠加白色，100% 变为纯白。它的面板填充和输入框填充分别读取 `u_fill` 与 `u_inputFill`，互不混用。0% 只把填充归零，01 的磨砂与 03 的着色器玻璃仍按各自光学参数工作。

### 01 分层背滤 · CSS

| 参数 | 默认 | 范围 | 作用 |
| --- | --- | --- | --- |
| 背景模糊 | 24px | 0–40px | CSS `backdrop-filter` 的模糊半径 |
| 背景饱和度 | 165% | 100–220% | 背滤的 `saturate()`；保持色相，不把背景洗成乳白 |
| 高光 / 高光边 | 78% | 0–100% | 同时控制顶部高光渐变与描边高光强度；到 0 仍保留磨砂底 |
| 不透明度 | 50% | 0–100% | 本方案的玻璃填充浓度（公式见上） |
| 圆角 | 18px | 0–32px | 本方案的卡片与面板圆角基准 |

### 03 菲涅尔着色器 · WebGL

| 参数 | 默认 | 范围 | 作用 |
| --- | --- | --- | --- |
| 毛玻璃半径 | 18px | 0–32px | 20 次螺旋采样的扩散半径（不是高斯 σ）；同时作为着色器里的 `u_blur` |
| 折射强度 | 18px | 0–40px | 边缘采样偏移的像素量，按滑杆值直接使用 |
| 菲涅尔高光 | 78% | 0–100% | 方向高光、亮边与冷暖色散边的强度 |
| 不透明度 | 50% | 0–100% | 本方案的玻璃填充浓度（公式见上，WebGL 同曲线） |
| 圆角 | 18px | 0–32px | 本方案的卡片与面板圆角基准 |

### 输入框（每个方案各一套）

| 参数 | 默认与范围 | 作用 |
| --- | --- | --- |
| 输入框 · 不透明度 | 两个方案均默认 50%，0–100% | 控制输入框并同步到回复内容的不透明度（同一滑杆值、同一 fillK 曲线）；0% 透出原背景，100% 为不透明白色遮挡 |
| 输入框 · 磨砂度 | 分层背滤 18px、菲涅尔着色器 13px；0–32px | 01 为输入框 `backdrop-filter` 的模糊半径；03 为 WebGL 输入框的 `u_inputBlur` |

### 回复内容（不透明度跟随输入框，磨砂度两个方案共用）

| 参数 | 默认 | 范围 | 作用 |
| --- | --- | --- | --- |
| 回复内容 · 不透明度 | 跟随当前方案输入框 | 0–100% | 与「输入框」共用同一参数和 fillK 曲线，两处滑杆实时同步 |
| 回复内容 · 磨砂度 | 0px | 0–40px | 助手正文卡的 `backdrop-filter` 模糊半径 |

## 兼容性

- DSH `>= 0.2.2-rc.2 < 0.4.0-0`（在 0.2.2-rc.5 / 0.2.3-alpha 上开发验证）。
- 菲涅尔着色器依赖 WebGL；不可用时，分层背滤的 CSS 外观始终可用。
- 客户端功能依赖 `settings.section` UI 槽；若宿主版本没有该槽，会自动降级为右下角「玻璃」浮动入口，能力不打折。
- 与 `dsh-client-ui-skin-center` 二选一：两套皮肤都会改全局 token，同时使用会互相覆盖。设置页检测到 `data-dsh-skin` 时会给出提示。

## 开发

```powershell
npm run theme    # 从皮肤源 src/theme.css 重新生成（可参数化改造）
npm run build    # 把 theme.css + presets + 客户端逻辑内联进 lib/client.js
npm test         # 清单 / 结构自检（manifest.test.mjs）
node --test tests/manifest.test.mjs tests/smoke.test.mjs tests/glass-contrast.test.mjs   # 全部测试
```

仓库结构：

```
lib/index.js        宿主入口（空实现，只满足插件契约）
lib/client.js       构建产物：注入样式 + 设置面板（不要手改）
src/theme.css       主题样式源（由 scripts/make-theme-css.mjs 生成）
src/presets.js      3 套程序背景预设 + 自定义入口
src/client.body.js  客户端逻辑源码（含两种高光方案与 Canvas 背景）
scripts/            生成与构建脚本
tests/              打包前自检
```

## 卸载

```powershell
dsh plugin --profile desktop remove @xiong356/dsh-glass-theme
```

重启 DSH 后所有注入样式消失。设置数据留在浏览器 `localStorage`（键名 `dsh-glass-theme:*`），不会影响其他插件；需要彻底清除可在 DevTools 里删掉这两个键。

## 常见问题

**重启后看不到「玻璃主题」入口？**
先确认 `设置` 页最底部或子导航里有没有；没有的话看右下角是否有「玻璃」浮动按钮（槽降级）。仍然没有就打开 DevTools 控制台搜 `[glass-theme]` 开头的日志。

**切到 03 没有变化？**
确认浏览器 WebGL 可用；若当前使用自定义背景图片，03 会按设计自动回退到默认 CSS 外观。控制台若出现 `[glass-theme] WebGL 高光不可用` 的开头日志，说明 WebGL 初始化失败。

**切换背景后文字发灰？**
把当前方案的「不透明度」往上拖（100% 为不透明白），或换一张更简单、更暗的背景；背景不再自动叠提亮或压暗层，观感由背景图本身和你的不透明度决定。

**和皮肤中心冲突？**
皮肤中心应用的皮肤会写 `data-dsh-skin` 并覆盖同名 token。先把皮肤中心切回官方主题，再使用玻璃主题。

**上传图片提示存储空间不足？**
浏览器 `localStorage` 约 5MB 上限。图片会自动压缩；如果仍然放不下，换小一点的图，或先移除旧图。

## 许可

MIT
