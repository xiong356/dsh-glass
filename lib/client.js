// 本文件由 scripts/build.mjs 生成，请不要手改；源文件：src/client.body.js + src/theme.css
window.__ModuleLoader__.load({
  id: "@xiong356/dsh-glass-theme",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
/* eslint-disable no-undef */
/**
 * @xiong356/dsh-glass-theme — 客户端包（由 scripts/build.mjs 内联 theme.css / presets 后产出 lib/client.js）
 *
 * 设计要点：
 *  - 玻璃本身不依赖皮肤中心：整套 CSS 由本插件注入，插件停用即完全回滚。
 *  - 参数全部走 CSS 变量（--gt-*），样式源里没有硬编码的用户可调数值。
 *  - 设置页通过 settings.section 槽挂载；槽不可用时退化为右下角浮动入口。
 *  - 背景图存 localStorage（压缩到 2000px / JPEG 0.82，约 200–500KB），失败不抛错。
 */
const React = require('react')

const THEME_CSS = "/* 本文件由 scripts/scope-theme-css.mjs 从 src/theme.source.css 生成，请勿手改。 */\n/* 作用域：html[data-dsh-glass] · 契约： #root 透明 / body 背景接管 / shiki 变量映射 */\n/* 由 scripts/make-theme-css.mjs 从皮肤中心的 glass 皮肤生成，请勿手改。 *//* ==========================================================================\r\n   玻璃拟态 / Glass —— DSH skin-center v2 皮肤样式\r\n   --------------------------------------------------------------------------\r\n   只用声明式能力：L1 token 重映射 + L2 语义选择器（data-dsh-surface /\r\n   data-dsh-part / data-dsh-plugin）+ 背板渐变。没有 hooks.mjs、没有 @import、\r\n   没有远程或越界 URL —— 这三类都会被皮肤中心的安全管线直接拒绝。\r\n\r\n   z 轴次序（由后到前）：\r\n     html/body 背板（彩色光斑，固定不随滚动）\r\n       → 半透明面板（backdrop-filter 磨砂 + 顶部高光 + 内描边 + 外投影）\r\n         → 面板内的文字与控件（token 换色，保证对比度）\r\n\r\n   重要：输入区（composer）的磨砂层画在 ::before 上，卡片元素本身不设\r\n   backdrop-filter。原因有两条：①非 none 的 backdrop-filter 会让卡片成为\r\n   fixed 后代的包含块，把 tooltip 推进会话滚动口并撑高 scrollHeight（上游 #1724）；\r\n   ②带 backdrop-filter 的元素同时成为 backdrop root，渲染在它内部的浮层\r\n   （/ 命令菜单、模型选择）只能采样到 root 内部（空的），磨砂会变成死灰。\r\n   ========================================================================== *//* --------------------------------------------------------------------------\r\n   1) 背板与主题变量\r\n   -------------------------------------------------------------------------- */html[data-dsh-glass]{\r\n  /* 玻璃参数：改这三个值就能整体调“厚度 / 通透度 / 饱和度” */\r\n  --glass-blur: var(--gt-blur, 24px);\r\n  --glass-saturate: var(--gt-sat, 175%);\r\n  --glass-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate)) brightness(1.04);\r\n\r\n  /* 玻璃的三层光：内描边（edge）、顶部高光（sheen）、外投影（shadow） */\r\n  --glass-edge: rgba(15, 23, 42, 0.14);\r\n  --glass-edge-strong: rgba(15, 23, 42, 0.22);\r\n  --glass-sheen: rgba(255, 255, 255, calc(0.6 * var(--gt-glare-k, 1)));\r\n  --glass-sheen-soft: rgba(255, 255, 255, calc(0.16 * var(--gt-glare-k, 1)));\r\n  --glass-shadow: rgba(15, 23, 42, 0.34);\r\n\r\n  /* 面板底色：数值越低越通透，越低也越考验文字对比度 */\r\n  --glass-tint: rgba(255, 255, 255, calc(0.22 * var(--gt-fill-k, 1)));   /* 原 .30：叠在外框/中栏之上会洗白 */\r\n  --glass-tint-strong: rgba(255, 255, 255, calc(0.46 * var(--gt-fill-k, 1)));\r\n\r\n  /* 输入框专属磨砂：填充分与模糊半径单独一档，方便只调输入区不影响其它面板 */\r\n  --glass-composer-fill: rgba(255, 255, 255, calc(0.16 * var(--gt-input-fill-k, 1)));\r\n  --glass-composer-blur: var(--gt-input-blur, 24px);\r\n  /* 对角受光：左上主高光强、右下副高光弱，两处都在圆角上\"打亮\" */\r\n  --glass-composer-glare: rgba(255, 255, 255, calc(0.68 * var(--gt-glare-k, 1)));\r\n  --glass-composer-glare-2: rgba(255, 255, 255, calc(0.38 * var(--gt-glare-k, 1)));\r\n  --glass-composer-rim: rgba(255, 255, 255, calc(0.96 * var(--gt-rim-k, 1)));\r\n\r\n  /* 浅色背板不写在这里，见下面的 body 规则（原因也写在那儿） */\r\n\r\n  /* ---- L1 token 重映射（浅色）---- */\r\n  --dsw-alias-bg-base: rgba(255, 255, 255, calc(0.14 * var(--gt-fill-k, 1)));   /* 原 .26：frame/centerCol/convRoot 三层叠加 */\r\n  --dsw-alias-bg-layer-1: rgba(255, 255, 255, calc(0.54 * var(--gt-fill-k, 1)));\r\n  --dsw-alias-bg-layer-2: rgba(255, 255, 255, calc(0.64 * var(--gt-fill-k, 1)));\r\n  --dsw-alias-bg-layer-3: rgba(255, 255, 255, calc(0.72 * var(--gt-fill-k, 1)));\r\n  --dsw-alias-bg-mask-1: rgba(15, 23, 42, 0.40);\r\n  --dsw-alias-bg-mask-2: rgba(15, 23, 42, 0.20);\r\n  --dsw-alias-bg-mask-3: rgba(15, 23, 42, 0.52);\r\n  --dsw-alias-bg-mask-photo: rgba(9, 14, 26, 0.86);\r\n  --dsw-alias-bg-module-platform: rgba(255, 255, 255, 0.46);\r\n  --dsw-alias-bg-multi-select: rgba(63, 99, 224, 0.16);\r\n  --dsw-alias-bg-overlay: rgba(252, 253, 255, 0.80);\r\n  --dsw-alias-bg-skeleton: rgba(15, 23, 42, 0.06);\r\n  --dsw-alias-border-inverted: rgba(255, 255, 255, 0.60);\r\n  --dsw-alias-border-inverted2: rgba(255, 255, 255, 0.78);\r\n  --dsw-alias-border-l1: rgba(15, 23, 42, 0.10);\r\n  --dsw-alias-border-l2: rgba(15, 23, 42, 0.14);\r\n  --dsw-alias-border-l2-darkmode-thin: rgba(15, 23, 42, 0.12);\r\n  --dsw-alias-border-l3: rgba(15, 23, 42, 0.20);\r\n  --dsw-alias-border-l4: rgba(15, 23, 42, 0.28);\r\n  --dsw-alias-brand-primary: #3f63e0;\r\n  --dsw-alias-brand-primary-invert: #ffffff;\r\n  --dsw-alias-brand-primary-new-colorprimary-new-color: #3f63e0;\r\n  --dsw-alias-brand-text: #16233d;\r\n  --dsw-alias-button-contrast-fill: #2f4ec4;\r\n  --dsw-alias-button-elevated-fill: rgba(255, 255, 255, 0.72);\r\n  --dsw-alias-button-floating-fill: rgba(255, 255, 255, 0.78);\r\n  --dsw-alias-button-floating-hover: rgba(255, 255, 255, 0.92);\r\n  --dsw-alias-button-ghost-active-border: rgba(63, 99, 224, 0.45);\r\n  --dsw-alias-button-ghost-active-fill: rgba(63, 99, 224, 0.14);\r\n  --dsw-alias-button-ghost-active-hover: rgba(63, 99, 224, 0.22);\r\n  --dsw-alias-button-info-fill: #3f63e0;\r\n  --dsw-alias-button-info-hover: #5578ee;\r\n  --dsw-alias-button-primary-dimmed: rgba(63, 99, 224, 0.18);\r\n  --dsw-alias-button-primary-fill: #3f63e0;\r\n  --dsw-alias-button-primary-hover: #5578ee;\r\n  --dsw-alias-button-tool-bar-fill: rgba(63, 99, 224, 0.42);\r\n  --dsw-alias-button-tool-bar-fill-invisible: rgba(63, 99, 224, 0.28);\r\n  --dsw-alias-button-tool-bar-hover: rgba(63, 99, 224, 0.56);\r\n  --dsw-alias-interactive-bg-active: rgba(63, 99, 224, 0.14);\r\n  --dsw-alias-interactive-bg-hover: rgba(15, 23, 42, 0.05);\r\n  --dsw-alias-interactive-bg-hover-accent: rgba(63, 99, 224, 0.12);\r\n  --dsw-alias-interactive-bg-hover-danger: rgba(192, 0, 0, 0.07);\r\n  --dsw-alias-interactive-bg-hover-solid: rgba(255, 255, 255, 0.82);\r\n  --dsw-alias-label-caption: #6b7894;\r\n  --dsw-alias-label-dimmed: #7c88a2;\r\n  --dsw-alias-label-primary: #0f1a2e;\r\n  --dsw-alias-label-primary-dimmed: #2b3856;\r\n  --dsw-alias-label-primary-foreground: #ffffff;\r\n  --dsw-alias-label-primary-inverted: #ffffff;\r\n  --dsw-alias-label-secondary: #33415c;\r\n  --dsw-alias-label-tertiary: #4a5872;\r\n  --dsw-alias-markdown-citation: rgba(255, 255, 255, 0.62);\r\n  --dsw-alias-markdown-code-block: rgba(255, 255, 255, 0.58);\r\n  --dsw-alias-markdown-code-block-banner: rgba(255, 255, 255, 0.66);\r\n  --dsw-alias-markdown-code-segment-selected: rgba(255, 255, 255, 0.92);\r\n  --dsw-alias-markdown-code-segment-unselected: rgba(255, 255, 255, 0.60);\r\n  --dsw-alias-markdown-inline-code: rgba(15, 23, 42, 0.06);\r\n  --dsw-alias-markdown-placeholder: rgba(255, 255, 255, 0.58);\r\n  --dsw-alias-markdown-tag: rgba(15, 23, 42, 0.06);\r\n  --dsw-alias-scrollbar-bg-l1: rgba(15, 23, 42, 0.16);\r\n  --dsw-alias-scrollbar-bg-l2: rgba(15, 23, 42, 0.16);\r\n  --dsw-alias-scrollbar-hover-l1: rgba(15, 23, 42, 0.32);\r\n  --dsw-alias-scrollbar-hover-l2: rgba(15, 23, 42, 0.32);\r\n  --dsw-alias-state-business-primary: #3f63e0;\r\n  --dsw-alias-state-business-tertiary: rgba(63, 99, 224, 0.16);\r\n  --dsw-alias-state-error-primary: #b3261e;\r\n  --dsw-alias-state-error-secondary: #d4574e;\r\n  --dsw-alias-state-success-primary: #1f7a4d;\r\n  --dsw-alias-state-success-secondary: #3f9d6a;\r\n  --dsw-alias-state-success-tertiary: rgba(31, 122, 77, 0.12);\r\n  --dsw-alias-state-warn-label: #8a5a12;\r\n  --dsw-alias-state-warn-primary: #b07a1e;\r\n  --dsw-alias-state-warn-secondary: #c9922f;\r\n  --dsw-alias-state-warn-tertiary: rgba(176, 122, 30, 0.14);\r\n  --dsw-alias-toast-bg: #2f4ec4;\r\n  --dsw-alias-tooltip-bg: rgba(255, 255, 255, 0.94);\r\n  --dsw-alias-tooltip-fg: #0f1a2e;\r\n  --dsw-specific-bubble: rgba(255, 255, 255, 0.70);\r\n  --dsw-specific-bubble-highlight: rgba(63, 99, 224, 0.16);\r\n  --dsw-specific-input-major: rgba(255, 255, 255, 0.62);\r\n  --dsw-specific-login-input: rgba(255, 255, 255, 0.62);\r\n  --dsw-specific-menu: rgba(255, 255, 255, 0.34);\r\n  --dsw-specific-selector: rgba(255, 255, 255, 0.84);\r\n  --dsw-specific-sidebar-fill: rgba(255, 255, 255, 0.12);   /* 原 .30：frame + sidebarCol 两层叠加 */\r\n  --dsw-specific-sidebar-nav-item-active: rgba(63, 99, 224, 0.14);\r\n  --dsw-specific-sidebar-nav-item-active-accent: rgba(63, 99, 224, 0.40);\r\n  --dsw-specific-sidebar-nav-item-hover: rgba(15, 23, 42, 0.06);\r\n  --dsw-specific-tip: rgba(255, 255, 255, 0.72);\r\n}\nhtml[data-dsh-glass] body{\r\n  /* 玻璃参数：改这三个值就能整体调“厚度 / 通透度 / 饱和度” */\r\n  --glass-blur: var(--gt-blur, 24px);\r\n  --glass-saturate: var(--gt-sat, 175%);\r\n  --glass-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate)) brightness(1.04);\r\n\r\n  /* 玻璃的三层光：内描边（edge）、顶部高光（sheen）、外投影（shadow） */\r\n  --glass-edge: rgba(15, 23, 42, 0.14);\r\n  --glass-edge-strong: rgba(15, 23, 42, 0.22);\r\n  --glass-sheen: rgba(255, 255, 255, calc(0.6 * var(--gt-glare-k, 1)));\r\n  --glass-sheen-soft: rgba(255, 255, 255, calc(0.16 * var(--gt-glare-k, 1)));\r\n  --glass-shadow: rgba(15, 23, 42, 0.34);\r\n\r\n  /* 面板底色：数值越低越通透，越低也越考验文字对比度 */\r\n  --glass-tint: rgba(255, 255, 255, calc(0.22 * var(--gt-fill-k, 1)));   /* 原 .30：叠在外框/中栏之上会洗白 */\r\n  --glass-tint-strong: rgba(255, 255, 255, calc(0.46 * var(--gt-fill-k, 1)));\r\n\r\n  /* 输入框专属磨砂：填充分与模糊半径单独一档，方便只调输入区不影响其它面板 */\r\n  --glass-composer-fill: rgba(255, 255, 255, calc(0.16 * var(--gt-input-fill-k, 1)));\r\n  --glass-composer-blur: var(--gt-input-blur, 24px);\r\n  /* 对角受光：左上主高光强、右下副高光弱，两处都在圆角上\"打亮\" */\r\n  --glass-composer-glare: rgba(255, 255, 255, calc(0.68 * var(--gt-glare-k, 1)));\r\n  --glass-composer-glare-2: rgba(255, 255, 255, calc(0.38 * var(--gt-glare-k, 1)));\r\n  --glass-composer-rim: rgba(255, 255, 255, calc(0.96 * var(--gt-rim-k, 1)));\r\n\r\n  /* 浅色背板不写在这里，见下面的 body 规则（原因也写在那儿） */\r\n\r\n  /* ---- L1 token 重映射（浅色）---- */\r\n  --dsw-alias-bg-base: rgba(255, 255, 255, calc(0.14 * var(--gt-fill-k, 1)));   /* 原 .26：frame/centerCol/convRoot 三层叠加 */\r\n  --dsw-alias-bg-layer-1: rgba(255, 255, 255, calc(0.54 * var(--gt-fill-k, 1)));\r\n  --dsw-alias-bg-layer-2: rgba(255, 255, 255, calc(0.64 * var(--gt-fill-k, 1)));\r\n  --dsw-alias-bg-layer-3: rgba(255, 255, 255, calc(0.72 * var(--gt-fill-k, 1)));\r\n  --dsw-alias-bg-mask-1: rgba(15, 23, 42, 0.40);\r\n  --dsw-alias-bg-mask-2: rgba(15, 23, 42, 0.20);\r\n  --dsw-alias-bg-mask-3: rgba(15, 23, 42, 0.52);\r\n  --dsw-alias-bg-mask-photo: rgba(9, 14, 26, 0.86);\r\n  --dsw-alias-bg-module-platform: rgba(255, 255, 255, 0.46);\r\n  --dsw-alias-bg-multi-select: rgba(63, 99, 224, 0.16);\r\n  --dsw-alias-bg-overlay: rgba(252, 253, 255, 0.80);\r\n  --dsw-alias-bg-skeleton: rgba(15, 23, 42, 0.06);\r\n  --dsw-alias-border-inverted: rgba(255, 255, 255, 0.60);\r\n  --dsw-alias-border-inverted2: rgba(255, 255, 255, 0.78);\r\n  --dsw-alias-border-l1: rgba(15, 23, 42, 0.10);\r\n  --dsw-alias-border-l2: rgba(15, 23, 42, 0.14);\r\n  --dsw-alias-border-l2-darkmode-thin: rgba(15, 23, 42, 0.12);\r\n  --dsw-alias-border-l3: rgba(15, 23, 42, 0.20);\r\n  --dsw-alias-border-l4: rgba(15, 23, 42, 0.28);\r\n  --dsw-alias-brand-primary: #3f63e0;\r\n  --dsw-alias-brand-primary-invert: #ffffff;\r\n  --dsw-alias-brand-primary-new-colorprimary-new-color: #3f63e0;\r\n  --dsw-alias-brand-text: #16233d;\r\n  --dsw-alias-button-contrast-fill: #2f4ec4;\r\n  --dsw-alias-button-elevated-fill: rgba(255, 255, 255, 0.72);\r\n  --dsw-alias-button-floating-fill: rgba(255, 255, 255, 0.78);\r\n  --dsw-alias-button-floating-hover: rgba(255, 255, 255, 0.92);\r\n  --dsw-alias-button-ghost-active-border: rgba(63, 99, 224, 0.45);\r\n  --dsw-alias-button-ghost-active-fill: rgba(63, 99, 224, 0.14);\r\n  --dsw-alias-button-ghost-active-hover: rgba(63, 99, 224, 0.22);\r\n  --dsw-alias-button-info-fill: #3f63e0;\r\n  --dsw-alias-button-info-hover: #5578ee;\r\n  --dsw-alias-button-primary-dimmed: rgba(63, 99, 224, 0.18);\r\n  --dsw-alias-button-primary-fill: #3f63e0;\r\n  --dsw-alias-button-primary-hover: #5578ee;\r\n  --dsw-alias-button-tool-bar-fill: rgba(63, 99, 224, 0.42);\r\n  --dsw-alias-button-tool-bar-fill-invisible: rgba(63, 99, 224, 0.28);\r\n  --dsw-alias-button-tool-bar-hover: rgba(63, 99, 224, 0.56);\r\n  --dsw-alias-interactive-bg-active: rgba(63, 99, 224, 0.14);\r\n  --dsw-alias-interactive-bg-hover: rgba(15, 23, 42, 0.05);\r\n  --dsw-alias-interactive-bg-hover-accent: rgba(63, 99, 224, 0.12);\r\n  --dsw-alias-interactive-bg-hover-danger: rgba(192, 0, 0, 0.07);\r\n  --dsw-alias-interactive-bg-hover-solid: rgba(255, 255, 255, 0.82);\r\n  --dsw-alias-label-caption: #6b7894;\r\n  --dsw-alias-label-dimmed: #7c88a2;\r\n  --dsw-alias-label-primary: #0f1a2e;\r\n  --dsw-alias-label-primary-dimmed: #2b3856;\r\n  --dsw-alias-label-primary-foreground: #ffffff;\r\n  --dsw-alias-label-primary-inverted: #ffffff;\r\n  --dsw-alias-label-secondary: #33415c;\r\n  --dsw-alias-label-tertiary: #4a5872;\r\n  --dsw-alias-markdown-citation: rgba(255, 255, 255, 0.62);\r\n  --dsw-alias-markdown-code-block: rgba(255, 255, 255, 0.58);\r\n  --dsw-alias-markdown-code-block-banner: rgba(255, 255, 255, 0.66);\r\n  --dsw-alias-markdown-code-segment-selected: rgba(255, 255, 255, 0.92);\r\n  --dsw-alias-markdown-code-segment-unselected: rgba(255, 255, 255, 0.60);\r\n  --dsw-alias-markdown-inline-code: rgba(15, 23, 42, 0.06);\r\n  --dsw-alias-markdown-placeholder: rgba(255, 255, 255, 0.58);\r\n  --dsw-alias-markdown-tag: rgba(15, 23, 42, 0.06);\r\n  --dsw-alias-scrollbar-bg-l1: rgba(15, 23, 42, 0.16);\r\n  --dsw-alias-scrollbar-bg-l2: rgba(15, 23, 42, 0.16);\r\n  --dsw-alias-scrollbar-hover-l1: rgba(15, 23, 42, 0.32);\r\n  --dsw-alias-scrollbar-hover-l2: rgba(15, 23, 42, 0.32);\r\n  --dsw-alias-state-business-primary: #3f63e0;\r\n  --dsw-alias-state-business-tertiary: rgba(63, 99, 224, 0.16);\r\n  --dsw-alias-state-error-primary: #b3261e;\r\n  --dsw-alias-state-error-secondary: #d4574e;\r\n  --dsw-alias-state-success-primary: #1f7a4d;\r\n  --dsw-alias-state-success-secondary: #3f9d6a;\r\n  --dsw-alias-state-success-tertiary: rgba(31, 122, 77, 0.12);\r\n  --dsw-alias-state-warn-label: #8a5a12;\r\n  --dsw-alias-state-warn-primary: #b07a1e;\r\n  --dsw-alias-state-warn-secondary: #c9922f;\r\n  --dsw-alias-state-warn-tertiary: rgba(176, 122, 30, 0.14);\r\n  --dsw-alias-toast-bg: #2f4ec4;\r\n  --dsw-alias-tooltip-bg: rgba(255, 255, 255, 0.94);\r\n  --dsw-alias-tooltip-fg: #0f1a2e;\r\n  --dsw-specific-bubble: rgba(255, 255, 255, 0.70);\r\n  --dsw-specific-bubble-highlight: rgba(63, 99, 224, 0.16);\r\n  --dsw-specific-input-major: rgba(255, 255, 255, 0.62);\r\n  --dsw-specific-login-input: rgba(255, 255, 255, 0.62);\r\n  --dsw-specific-menu: rgba(255, 255, 255, 0.34);\r\n  --dsw-specific-selector: rgba(255, 255, 255, 0.84);\r\n  --dsw-specific-sidebar-fill: rgba(255, 255, 255, 0.12);   /* 原 .30：frame + sidebarCol 两层叠加 */\r\n  --dsw-specific-sidebar-nav-item-active: rgba(63, 99, 224, 0.14);\r\n  --dsw-specific-sidebar-nav-item-active-accent: rgba(63, 99, 224, 0.40);\r\n  --dsw-specific-sidebar-nav-item-hover: rgba(15, 23, 42, 0.06);\r\n  --dsw-specific-tip: rgba(255, 255, 255, 0.72);\r\n}/* 浅色主题背板：挂在 body 上。\r\n   :root 里的 background 会被皮肤中心克隆到 html[data-dsh-skin] body 并在作用域上重置，\r\n   直接写 body 才能稳定生效；深色那一段在同一位置用 body[data-ds-dark-theme] 覆盖它。 */html[data-dsh-glass] body{\r\n  color: #0f1a2e;\r\n  /* !important 是必须的：皮肤中心切换皮肤时会往 body 的内联 style 上写\r\n     background-color/background-image，内联样式优先级高于普通样式表规则，\r\n     不加 !important 渐变背景会被永久顶掉（表现为只剩“不透明度”还能调）。 */\r\n  background-color: #e7edf8 !important;\r\n  background-image: var(--gt-bg-light) !important;\r\n  background-attachment: fixed;\r\n  background-repeat: no-repeat;\r\n  background-size: cover;\r\n}/* 深色主题：背板交给 body（官方暗色属性打在 body 上），面板转成“烟熏玻璃” */html[data-dsh-glass] body[data-ds-dark-theme]{\r\n  --glass-edge: rgba(255, 255, 255, 0.10);\r\n  --glass-edge-strong: rgba(255, 255, 255, 0.16);\r\n  --glass-sheen: rgba(255, 255, 255, calc(0.14 * var(--gt-glare-k, 1)));\r\n  --glass-sheen-soft: rgba(255, 255, 255, calc(0.04 * var(--gt-glare-k, 1)));\r\n  --glass-shadow: rgba(0, 0, 0, 0.55);\r\n  --glass-tint: rgba(18, 25, 40, calc(0.28 * var(--gt-fill-k, 1)));\r\n  --glass-tint-strong: rgba(24, 33, 52, calc(0.62 * var(--gt-fill-k, 1)));\r\n  --glass-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate)) brightness(0.98);\r\n\r\n  /* 输入框专属磨砂（深色）：底色更沉，高光更弱，避免在暗背景上发灰 */\r\n  --glass-composer-fill: rgba(12, 18, 32, calc(0.3 * var(--gt-input-fill-k, 1)));\r\n  --glass-composer-blur: var(--gt-input-blur, 24px);\r\n  --glass-composer-glare: rgba(255, 255, 255, calc(0.13 * var(--gt-glare-k, 1)));\r\n  --glass-composer-glare-2: rgba(255, 255, 255, calc(0.1 * var(--gt-glare-k, 1)));\r\n  --glass-composer-rim: rgba(255, 255, 255, calc(0.32 * var(--gt-rim-k, 1)));\r\n\r\n  color: #e9eefb;\r\n  background-color: #070c18 !important;\r\n  background-image: var(--gt-bg-dark) !important;\r\n  background-attachment: fixed;\r\n  background-repeat: no-repeat;\r\n  background-size: cover;\r\n\r\n  --dsw-alias-bg-base: rgba(10, 15, 28, calc(0.18 * var(--gt-fill-k, 1)));\r\n  --dsw-alias-bg-layer-1: rgba(18, 25, 40, calc(0.52 * var(--gt-fill-k, 1)));\r\n  --dsw-alias-bg-layer-2: rgba(24, 33, 52, calc(0.62 * var(--gt-fill-k, 1)));\r\n  --dsw-alias-bg-layer-3: rgba(30, 41, 62, calc(0.7 * var(--gt-fill-k, 1)));\r\n  --dsw-alias-bg-mask-1: rgba(0, 0, 0, 0.60);\r\n  --dsw-alias-bg-mask-2: rgba(0, 0, 0, 0.32);\r\n  --dsw-alias-bg-mask-3: rgba(0, 0, 0, 0.72);\r\n  --dsw-alias-bg-mask-photo: rgba(4, 7, 14, 0.90);\r\n  --dsw-alias-bg-module-platform: rgba(24, 33, 52, 0.62);\r\n  --dsw-alias-bg-multi-select: rgba(124, 151, 255, 0.20);\r\n  --dsw-alias-bg-overlay: rgba(12, 18, 32, 0.82);\r\n  --dsw-alias-bg-skeleton: rgba(255, 255, 255, 0.06);\r\n  --dsw-alias-border-inverted: rgba(255, 255, 255, 0.60);\r\n  --dsw-alias-border-inverted2: rgba(255, 255, 255, 0.78);\r\n  --dsw-alias-border-l1: rgba(255, 255, 255, 0.08);\r\n  --dsw-alias-border-l2: rgba(255, 255, 255, 0.12);\r\n  --dsw-alias-border-l2-darkmode-thin: rgba(255, 255, 255, 0.10);\r\n  --dsw-alias-border-l3: rgba(255, 255, 255, 0.18);\r\n  --dsw-alias-border-l4: rgba(255, 255, 255, 0.26);\r\n  --dsw-alias-brand-primary: #7c97ff;\r\n  --dsw-alias-brand-primary-invert: #0a0f1c;\r\n  --dsw-alias-brand-primary-new-colorprimary-new-color: #7c97ff;\r\n  --dsw-alias-brand-text: #cfd9ff;\r\n  --dsw-alias-button-contrast-fill: #3c58c8;\r\n  --dsw-alias-button-elevated-fill: rgba(24, 33, 52, 0.78);\r\n  --dsw-alias-button-floating-fill: rgba(20, 28, 45, 0.86);\r\n  --dsw-alias-button-floating-hover: rgba(34, 46, 72, 0.92);\r\n  --dsw-alias-button-ghost-active-border: rgba(124, 151, 255, 0.45);\r\n  --dsw-alias-button-ghost-active-fill: rgba(124, 151, 255, 0.18);\r\n  --dsw-alias-button-ghost-active-hover: rgba(124, 151, 255, 0.26);\r\n  --dsw-alias-button-info-fill: #3c58c8;\r\n  --dsw-alias-button-info-hover: #4f6ce0;\r\n  --dsw-alias-button-primary-dimmed: rgba(124, 151, 255, 0.24);\r\n  --dsw-alias-button-primary-fill: #3c58c8;\r\n  --dsw-alias-button-primary-hover: #4f6ce0;\r\n  --dsw-alias-button-tool-bar-fill: rgba(124, 151, 255, 0.42);\r\n  --dsw-alias-button-tool-bar-fill-invisible: rgba(124, 151, 255, 0.28);\r\n  --dsw-alias-button-tool-bar-hover: rgba(124, 151, 255, 0.58);\r\n  --dsw-alias-interactive-bg-active: rgba(124, 151, 255, 0.18);\r\n  --dsw-alias-interactive-bg-hover: rgba(255, 255, 255, 0.06);\r\n  --dsw-alias-interactive-bg-hover-accent: rgba(124, 151, 255, 0.16);\r\n  --dsw-alias-interactive-bg-hover-danger: rgba(224, 92, 92, 0.14);\r\n  --dsw-alias-interactive-bg-hover-solid: rgba(34, 46, 72, 0.92);\r\n  --dsw-alias-label-caption: #7d88a3;\r\n  --dsw-alias-label-dimmed: #6b7691;\r\n  --dsw-alias-label-primary: #e9eefb;\r\n  --dsw-alias-label-primary-dimmed: #c6d0e6;\r\n  --dsw-alias-label-primary-foreground: #ffffff;\r\n  --dsw-alias-label-primary-inverted: #0a0f1c;\r\n  --dsw-alias-label-secondary: #b7c2d8;\r\n  --dsw-alias-label-tertiary: #8e9ab4;\r\n  --dsw-alias-markdown-citation: rgba(18, 25, 40, 0.66);\r\n  --dsw-alias-markdown-code-block: rgba(10, 16, 30, 0.62);\r\n  --dsw-alias-markdown-code-block-banner: rgba(14, 21, 36, 0.72);\r\n  --dsw-alias-markdown-code-segment-selected: rgba(38, 50, 79, 0.90);\r\n  --dsw-alias-markdown-code-segment-unselected: rgba(18, 25, 40, 0.70);\r\n  --dsw-alias-markdown-inline-code: rgba(255, 255, 255, 0.08);\r\n  --dsw-alias-markdown-placeholder: rgba(18, 25, 40, 0.70);\r\n  --dsw-alias-markdown-tag: rgba(255, 255, 255, 0.08);\r\n  --dsw-alias-scrollbar-bg-l1: rgba(255, 255, 255, 0.16);\r\n  --dsw-alias-scrollbar-bg-l2: rgba(255, 255, 255, 0.16);\r\n  --dsw-alias-scrollbar-hover-l1: rgba(255, 255, 255, 0.32);\r\n  --dsw-alias-scrollbar-hover-l2: rgba(255, 255, 255, 0.32);\r\n  --dsw-alias-state-business-primary: #7c97ff;\r\n  --dsw-alias-state-business-tertiary: rgba(124, 151, 255, 0.20);\r\n  --dsw-alias-state-error-primary: #e0736b;\r\n  --dsw-alias-state-error-secondary: #e88f88;\r\n  --dsw-alias-state-success-primary: #57b98a;\r\n  --dsw-alias-state-success-secondary: #6fc79b;\r\n  --dsw-alias-state-success-tertiary: rgba(87, 185, 138, 0.18);\r\n  --dsw-alias-state-warn-label: #d9a94f;\r\n  --dsw-alias-state-warn-primary: #d9a94f;\r\n  --dsw-alias-state-warn-secondary: #e3bb6d;\r\n  --dsw-alias-state-warn-tertiary: rgba(217, 169, 79, 0.18);\r\n  --dsw-alias-toast-bg: #3c58c8;\r\n  --dsw-alias-tooltip-bg: rgba(18, 25, 40, 0.94);\r\n  --dsw-alias-tooltip-fg: #e9eefb;\r\n  --dsw-specific-bubble: rgba(30, 41, 62, 0.72);\r\n  --dsw-specific-bubble-highlight: rgba(124, 151, 255, 0.22);\r\n  --dsw-specific-input-major: rgba(18, 25, 40, 0.62);\r\n  --dsw-specific-login-input: rgba(18, 25, 40, 0.62);\r\n  --dsw-specific-menu: rgba(14, 21, 36, 0.44);\r\n  --dsw-specific-selector: rgba(20, 28, 45, 0.90);\r\n  --dsw-specific-sidebar-fill: rgba(10, 16, 30, 0.16);\r\n  --dsw-specific-sidebar-nav-item-active: rgba(124, 151, 255, 0.18);\r\n  --dsw-specific-sidebar-nav-item-active-accent: rgba(124, 151, 255, 0.45);\r\n  --dsw-specific-sidebar-nav-item-hover: rgba(255, 255, 255, 0.06);\r\n  --dsw-specific-tip: rgba(20, 28, 45, 0.86);\r\n}/* --------------------------------------------------------------------------\r\n   2) 玻璃面板：四层叠加 = 顶部高光渐变 + 半透明底色 + 内描边 + 外投影\r\n   -------------------------------------------------------------------------- *//* 左导航列：磨砂最重的一层，给整页定调 */html[data-dsh-glass] [data-dsh-surface=\"sidebar\"],\nhtml[data-dsh-glass] [data-slot=\"sidebar\"]{\r\n  background-color: var(--glass-tint);\r\n  background-image: linear-gradient(\r\n    180deg,\r\n    var(--glass-sheen) 0%,\r\n    var(--glass-sheen-soft) 34%,\r\n    transparent 72%\r\n  );\r\n  backdrop-filter: var(--glass-filter);\r\n  box-shadow:\r\n    inset 0 0 0 1px var(--glass-edge),\r\n    inset 0 1px 0 var(--glass-sheen),\r\n    18px 0 40px -32px var(--glass-shadow);\r\n}/* 中栏：只上底色不上模糊——它承载弹出层与浮层，避免成为 fixed 后代的包含块。\r\n   该元素就是宿主的 .mP3x-q_centerCol，宿主本身已经给它刷过一层底色，\r\n   这里再刷一层只会把 body 上的彩色渐变再洗白一档，因此交给外框透出即可。 */html[data-dsh-glass] [data-dsh-surface=\"conversation\"]{\r\n  background-color: transparent;\r\n}/* 会话头：贴在滚动口顶部的第二条玻璃带 */html[data-dsh-glass] [data-dsh-surface=\"session-header\"],\nhtml[data-dsh-glass] [data-slot=\"conversation.session.header\"]{\r\n  background-color: var(--glass-tint);\r\n  background-image: linear-gradient(180deg, var(--glass-sheen) 0%, transparent 100%);\r\n  backdrop-filter: var(--glass-filter);\r\n  box-shadow:\r\n    inset 0 0 0 1px var(--glass-edge),\r\n    inset 0 -1px 0 var(--glass-edge),\r\n    inset 0 1px 0 var(--glass-sheen);\r\n}/* 输入区：真·磨砂玻璃。\r\n   宿主 DOM：\\`[data-slot=\"conversation.composer\"]\\`（composer outlet，被 skin-center 打上\r\n   data-dsh-surface=\"composer\"）只是外层槽位；真正画底色、带圆角的是里面的\r\n   \\`[data-composer-card]\\`。所以玻璃必须挂在卡片上，外层只做\"清空\"——\r\n   否则卡片自己的 --dsw-specific-input-major 实心底色会把磨砂层整个盖住，\r\n   这就是它此前看起来只有\"半透明白底 + 一圈边\"的原因。\r\n   卡片本身不设 backdrop-filter，模糊全部交给 ::before：既躲开 backdrop root\r\n   让内部菜单失真，也躲开 fixed 后代的包含块问题。 */html[data-dsh-glass] [data-dsh-surface=\"composer\"],\nhtml[data-dsh-glass] [data-slot=\"conversation.composer\"]{\r\n  background-color: transparent;\r\n  background-image: none;\r\n  box-shadow: none;\r\n}/* 旧壳（无 data-composer-card）退化为 outlet 自己当卡片，用 :has 排除，避免两层叠加 */html[data-dsh-glass] [data-composer-card],\nhtml[data-dsh-glass] [data-slot=\"conversation.composer\"]:not(:has([data-composer-card])){\r\n  position: relative;\r\n  isolation: isolate;\r\n  background-color: transparent;\r\n  background-image: none;\r\n  box-shadow: none;\r\n  /* 圆角交给宿主，::before 用 inherit 跟随，避免和宿主的半径打架 */\r\n}html[data-dsh-glass] [data-composer-card]::before,\nhtml[data-dsh-glass] [data-slot=\"conversation.composer\"]:not(:has([data-composer-card]))::before{\r\n  content: \"\";\r\n  position: absolute;\r\n  inset: 0;\r\n  z-index: -1;\r\n  border-radius: inherit;\r\n  pointer-events: none;\r\n  background-color: var(--glass-composer-fill);\r\n  background-image:\r\n    /* 左上角主高光：从圆角向内衰减的一团柔光 */\r\n    radial-gradient(78% 108% at 0% 0%, var(--glass-composer-glare) 0%, transparent 52%),\r\n    /* 右下角副高光：方向相反、强度更弱，形成对角受光 */\r\n    radial-gradient(74% 104% at 100% 100%, var(--glass-composer-glare-2) 0%, transparent 50%),\r\n    linear-gradient(180deg, var(--glass-sheen-soft) 0%, transparent 46%);\r\n  backdrop-filter: blur(var(--glass-composer-blur)) saturate(var(--glass-saturate));\r\n  -webkit-backdrop-filter: blur(var(--glass-composer-blur)) saturate(var(--glass-saturate));\r\n  box-shadow:\r\n    inset 0 0 0 1px var(--glass-edge-strong),\r\n    inset 0 1px 0 var(--glass-composer-glare),\r\n    inset 0 -12px 24px -20px var(--glass-shadow),\r\n    0 24px 52px -32px var(--glass-shadow),\r\n    0 4px 14px -8px var(--glass-shadow);\r\n}/* 镜面收边：遮罩只留 1px 渐变描边。光从左上来、在右下角再收一次亮，\r\n   中间段几乎熄灭——真实玻璃的高光边不是均匀一圈。 */html[data-dsh-glass] [data-composer-card]::after,\nhtml[data-dsh-glass] [data-slot=\"conversation.composer\"]:not(:has([data-composer-card]))::after{\r\n  content: \"\";\r\n  position: absolute;\r\n  inset: 0;\r\n  z-index: -1;\r\n  border-radius: inherit;\r\n  pointer-events: none;\r\n  padding: 1px;\r\n  background: linear-gradient(\r\n    135deg,\r\n    var(--glass-composer-rim) 0%,\r\n    rgba(255, 255, 255, 0.14) 24%,\r\n    rgba(255, 255, 255, 0.02) 50%,\r\n    rgba(255, 255, 255, 0.14) 76%,\r\n    var(--glass-composer-rim) 100%\r\n  );\r\n  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);\r\n  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);\r\n  -webkit-mask-composite: xor;\r\n  mask-composite: exclude;\r\n}/* 右详情列：与左栏对称的第二块大玻璃 */html[data-dsh-glass] [data-dsh-surface=\"details\"],\nhtml[data-dsh-glass] [data-rightbar-col]{\r\n  background-color: var(--glass-tint);\r\n  background-image: linear-gradient(\r\n    180deg,\r\n    var(--glass-sheen) 0%,\r\n    var(--glass-sheen-soft) 30%,\r\n    transparent 70%\r\n  );\r\n  backdrop-filter: var(--glass-filter);\r\n  box-shadow:\r\n    inset 0 0 0 1px var(--glass-edge),\r\n    inset 0 1px 0 var(--glass-sheen),\r\n    -18px 0 40px -32px var(--glass-shadow);\r\n}/* 设置模态与各类对话框：悬在背板之上的一整片厚玻璃 */html[data-dsh-glass] [role=\"dialog\"]{\r\n  background-color: var(--dsw-alias-bg-overlay);\r\n  background-image: linear-gradient(180deg, var(--glass-sheen) 0%, transparent 46%);\r\n  backdrop-filter: var(--glass-filter);\r\n  box-shadow:\r\n    inset 0 0 0 1px var(--glass-edge-strong),\r\n    inset 0 1px 0 var(--glass-sheen),\r\n    0 32px 80px -40px var(--glass-shadow),\r\n    0 2px 12px -8px var(--glass-shadow);\r\n}/* 菜单 / 选择器：宿主已经在 [data-menu-material] 里画了一层玻璃面，\r\n   里面的 role=menu 列表不要再叠一层白底 —— 两层相加会发白、发死。\r\n   注意：role=\"menu\"/\"listbox\" 就长在 [data-menu-material] 同一个元素上，\r\n   所以必须写“同元素”选择器，只写后代选择器命不中。 */html[data-dsh-glass] [data-menu-material][role=\"menu\"],\nhtml[data-dsh-glass] [data-menu-material][role=\"listbox\"],\nhtml[data-dsh-glass] [data-menu-material] [role=\"menu\"],\nhtml[data-dsh-glass] [data-menu-material] [role=\"listbox\"]{\r\n  background-color: transparent;\r\n  backdrop-filter: none;\r\n  -webkit-backdrop-filter: none;\r\n  box-shadow: none;\r\n}/* 不在材质层里的菜单兜底：只给很薄的一层，避免完全透明 */html[data-dsh-glass] [role=\"menu\"],\nhtml[data-dsh-glass] [role=\"listbox\"]{\r\n  background-color: rgba(255, 255, 255, 0.14);\r\n  backdrop-filter: blur(calc(var(--glass-blur) * 0.7)) saturate(150%);\r\n  box-shadow:\r\n    inset 0 0 0 1px var(--glass-edge),\r\n    0 24px 48px -28px var(--glass-shadow);\r\n}/* 提示气泡：浅色下是白玻璃、深色下是烟熏玻璃，文字用 tooltip 前景色 */html[data-dsh-glass] [role=\"tooltip\"]{\r\n  background-color: var(--dsw-alias-tooltip-bg);\r\n  color: var(--dsw-alias-tooltip-fg);\r\n  backdrop-filter: blur(calc(var(--gt-blur) * 0.5000)) saturate(150%);\r\n  box-shadow:\r\n    inset 0 0 0 1px var(--glass-edge),\r\n    0 14px 32px -20px var(--glass-shadow);\r\n}/* --------------------------------------------------------------------------\r\n   3) 文字与滚动：保证玻璃上的可读性\r\n   -------------------------------------------------------------------------- *//* 正文不描边、不加阴影——玻璃的对比度靠底色撑，任何 text-shadow 都会显脏 */html[data-dsh-glass] [data-dsh-part=\"message-body\"]{\r\n  text-shadow: none;\r\n}html[data-dsh-glass] ::selection{\r\n  background: rgba(63, 99, 224, 0.26);\r\n  color: inherit;\r\n}html[data-dsh-glass] body[data-ds-dark-theme]::selection{\r\n  background: rgba(124, 151, 255, 0.32);\r\n}html[data-dsh-glass] :focus-visible{\r\n  outline: 2px solid var(--dsw-alias-state-business-primary);\r\n  outline-offset: 2px;\r\n}/* 滚动条压细一档，减少在磨砂面板上的视觉噪声 */html[data-dsh-glass] ::-webkit-scrollbar{\r\n  width: 10px;\r\n  height: 10px;\r\n}html[data-dsh-glass] ::-webkit-scrollbar-thumb{\r\n  background-clip: padding-box;\r\n  border: 2px solid transparent;\r\n  border-radius: 6px;\r\n}html[data-dsh-glass] ::-webkit-scrollbar-thumb:hover{\r\n  background-clip: padding-box;\r\n  border: 2px solid transparent;\r\n}/* --------------------------------------------------------------------------\r\n   4) 代码与表格：玻璃上的实底块，避免代码被背板花纹干扰\r\n   -------------------------------------------------------------------------- */html[data-dsh-glass] pre,\nhtml[data-dsh-glass] code{\r\n  text-shadow: none;\r\n}/* --------------------------------------------------------------------------\r\n   5) 极简降级：不支持背景模糊时，把面板透明度整体拉高，宁可少一点玻璃感，\r\n      也不让文字压在光斑上读不清\r\n   -------------------------------------------------------------------------- */@supports not (backdrop-filter: blur(2px)){html[data-dsh-glass]{\r\n    --glass-tint: rgba(255, 255, 255, 0.82);\r\n    --glass-tint-strong: rgba(255, 255, 255, 0.90);\r\n  }\nhtml[data-dsh-glass] body{\r\n    --glass-tint: rgba(255, 255, 255, 0.82);\r\n    --glass-tint-strong: rgba(255, 255, 255, 0.90);\r\n  }html[data-dsh-glass] body[data-ds-dark-theme]{\r\n    --glass-tint: rgba(14, 21, 36, 0.88);\r\n    --glass-tint-strong: rgba(20, 28, 45, 0.92);\r\n  }\r\n}/* 高对比度偏好：直接退到近实底，系统级无障碍设置优先于玻璃观感 */@media (prefers-contrast: more){html[data-dsh-glass]{\r\n    --glass-tint: rgba(255, 255, 255, 0.94);\r\n    --glass-tint-strong: rgba(255, 255, 255, 0.98);\r\n    --glass-edge: rgba(15, 23, 42, 0.24);\r\n    --glass-edge-strong: rgba(15, 23, 42, 0.34);\r\n  }\nhtml[data-dsh-glass] body{\r\n    --glass-tint: rgba(255, 255, 255, 0.94);\r\n    --glass-tint-strong: rgba(255, 255, 255, 0.98);\r\n    --glass-edge: rgba(15, 23, 42, 0.24);\r\n    --glass-edge-strong: rgba(15, 23, 42, 0.34);\r\n  }html[data-dsh-glass] body[data-ds-dark-theme]{\r\n    --glass-tint: rgba(10, 15, 28, 0.96);\r\n    --glass-tint-strong: rgba(18, 25, 40, 0.98);\r\n    --glass-edge: rgba(255, 255, 255, 0.24);\r\n    --glass-edge-strong: rgba(255, 255, 255, 0.34);\r\n  }\r\n}/* ===================================================================\r\n   对话内容玻璃边框（追加层 v2）\r\n   覆盖对象：用户气泡 / 助手正文 / 工具卡 / 思考行 / 文件卡 / 代码块\r\n   玻璃四层 = 半透明冷调底 + 1px 高光描边 + 外圈发丝线 + 负扩散投影\r\n   =================================================================== */html[data-dsh-glass]{\r\n  --glass-card-fill: rgba(232, 238, 252, 0.55);\r\n  --glass-card-hi: rgba(255, 255, 255, 0.85);\r\n  --glass-card-rim: rgba(255, 255, 255, 0.85);\r\n  --glass-card-hair: rgba(74, 96, 158, 0.16);\r\n  --glass-card-shadow: rgba(38, 54, 96, 0.32);\r\n  --glass-card-blur: calc(var(--gt-blur, 24px) * 0.5);\r\n}\nhtml[data-dsh-glass] body{\r\n  --glass-card-fill: rgba(232, 238, 252, 0.55);\r\n  --glass-card-hi: rgba(255, 255, 255, 0.85);\r\n  --glass-card-rim: rgba(255, 255, 255, 0.85);\r\n  --glass-card-hair: rgba(74, 96, 158, 0.16);\r\n  --glass-card-shadow: rgba(38, 54, 96, 0.32);\r\n  --glass-card-blur: calc(var(--gt-blur, 24px) * 0.5);\r\n}html[data-dsh-glass] body[data-ds-dark-theme]{\r\n  --glass-card-fill: rgba(18, 26, 44, 0.62);\r\n  --glass-card-hi: rgba(255, 255, 255, 0.12);\r\n  --glass-card-rim: rgba(255, 255, 255, 0.18);\r\n  --glass-card-hair: rgba(0, 0, 0, 0.45);\r\n  --glass-card-shadow: rgba(0, 0, 0, 0.66);\r\n}/* 0) 会话根组件自带第二层白底，会垫在所有卡片后面，先让它透出来 */html[data-dsh-glass] [class*=\"an3WzG_root\"]{\r\n  background-color: transparent;\r\n}/* 1) 用户消息气泡：保留宿主底色，只加玻璃描边与投影 */html[data-dsh-glass] .LOmM4q_userRow .LOmM4q_userStack > *{\r\n  border-radius: 16px;\r\n  border: 1px solid var(--glass-card-rim);\r\n  backdrop-filter: blur(var(--glass-card-blur)) saturate(var(--glass-saturate));\r\n  -webkit-backdrop-filter: blur(var(--glass-card-blur)) saturate(var(--glass-saturate));\r\n  box-shadow:\r\n    inset 0 1px 0 var(--glass-card-hi),\r\n    0 0 0 1px var(--glass-card-hair),\r\n    0 14px 30px -24px var(--glass-card-shadow);\r\n}/* 2) 助手正文：玻璃卡 */html[data-dsh-glass] .xMeOpW_root{\r\n  padding: 14px 18px;\r\n  margin: 8px 0;\r\n  border-radius: 18px;\r\n  border: 1px solid var(--glass-card-rim);\r\n  background-color: var(--glass-card-fill) !important;\r\n  background-image:\r\n    linear-gradient(158deg, var(--glass-card-hi) 0%, rgba(255, 255, 255, 0) 38%),\r\n    linear-gradient(0deg, rgba(255, 255, 255, 0.10) 0%, rgba(255, 255, 255, 0) 46%);\r\n  backdrop-filter: blur(calc(var(--glass-blur) * 0.7)) saturate(var(--glass-saturate));\r\n  -webkit-backdrop-filter: blur(calc(var(--glass-blur) * 0.7)) saturate(var(--glass-saturate));\r\n  box-shadow:\r\n    inset 0 1px 0 var(--glass-card-hi),\r\n    0 0 0 1px var(--glass-card-hair),\r\n    0 24px 46px -30px var(--glass-card-shadow);\r\n}/* 3) 工具调用卡 / 思考行 / 文件卡 / 变更块 */html[data-dsh-glass] .cr4P6W_card,\nhtml[data-dsh-glass] .ZG377q_card,\nhtml[data-dsh-glass] .VJlF5q_row,\nhtml[data-dsh-glass] .BE0jCW_body,\nhtml[data-dsh-glass] .hSzSIW_body,\nhtml[data-dsh-glass] .EqXNNG_body,\nhtml[data-dsh-glass] .iFrn8G_body,\nhtml[data-dsh-glass] .LOmM4q_fileCard{\r\n  border-radius: 14px !important;\r\n  border: 1px solid var(--glass-card-rim) !important;\r\n  background-color: var(--glass-card-fill) !important;\r\n  backdrop-filter: blur(var(--glass-card-blur)) saturate(var(--glass-saturate));\r\n  -webkit-backdrop-filter: blur(var(--glass-card-blur)) saturate(var(--glass-saturate));\r\n  box-shadow:\r\n    inset 0 1px 0 var(--glass-card-hi),\r\n    0 0 0 1px var(--glass-card-hair),\r\n    0 14px 28px -24px var(--glass-card-shadow) !important;\r\n}/* 4) Markdown 代码块：玻璃壳 + 更实的底，保证代码对比度 */html[data-dsh-glass] .md-code-block{\r\n  border-radius: 12px !important;\r\n  border: 1px solid var(--glass-card-rim) !important;\r\n  background-color: rgba(236, 240, 252, 0.72) !important;\r\n  box-shadow:\r\n    inset 0 1px 0 var(--glass-card-hi),\r\n    0 0 0 1px var(--glass-card-hair),\r\n    0 12px 24px -22px var(--glass-card-shadow) !important;\r\n  overflow: hidden;\r\n}html[data-dsh-glass] body[data-ds-dark-theme] .md-code-block{\r\n  background-color: rgba(10, 16, 30, 0.72) !important;\r\n}/* 5) 正在流式输出的行不吃玻璃底，避免闪烁 */html[data-dsh-glass] .V4vHZW_running .xMeOpW_root{\r\n  background-color: transparent !important;\r\n  border-color: transparent !important;\r\n  box-shadow: none !important;\r\n  backdrop-filter: none;\r\n  -webkit-backdrop-filter: none;\r\n}/* ===================================================================\r\n   左侧导航整列：磨砂玻璃面板（追加层 v3）\r\n   与对话内容卡共用同一套玻璃参数：半透明冷调底 + 1px 高光描边 +\r\n   外圈发丝线 + 圆角 18px + 背景模糊。只改视觉，不改布局与尺寸。\r\n   =================================================================== */html[data-dsh-glass] [class*=\"sidebarCol\"]{\r\n  border-radius: 18px;\r\n  background-color: var(--glass-card-fill) !important;\r\n  background-image:\r\n    linear-gradient(158deg, var(--glass-card-hi) 0%, rgba(255, 255, 255, 0) 40%),\r\n    linear-gradient(0deg, rgba(255, 255, 255, 0.10) 0%, rgba(255, 255, 255, 0) 46%);\r\n  /* 刻意不在这层写 backdrop-filter：侧栏里「收起侧边栏」按钮是 \\`position:fixed;\r\n     left:12px; top:2px\\`（宿主 \\`.wtg9ga_toggle\\`，靠 fixed 逃到 32px 标题条里）。\r\n     一旦祖先有 backdrop-filter/filter/transform，这个 fixed 元素的包含块就从窗口\r\n     变成侧栏列，按钮会掉进侧栏、正好压在 deepseek logo 上。背景是平滑渐变，\r\n     这层磨砂本来也模糊不出差别，所以模糊留给内容卡，面板只做色面 + 描边。 */\r\n  box-shadow:\r\n    inset 0 1px 0 var(--glass-card-hi),\r\n    inset 0 0 0 1px var(--glass-card-rim),\r\n    0 0 0 1px var(--glass-card-hair),\r\n    0 24px 46px -30px var(--glass-card-shadow);\r\n}/* 内层 aside 不再重复上底色与模糊，否则面板会被叠白 */html[data-dsh-glass] [data-dsh-surface=\"sidebar\"],\nhtml[data-dsh-glass] [data-slot=\"sidebar\"]{\r\n  background-color: transparent;\r\n  background-image: none;\r\n  backdrop-filter: none;\r\n  -webkit-backdrop-filter: none;\r\n  box-shadow: none;\r\n}/* ==================================================================\r\n   v4 · 布局与参考图质感\r\n   ------------------------------------------------------------------\r\n   参考图是手机控制中心的双层：模糊彩照底 + 极淡的白色浮层 + 顶部一条\r\n   1px 高光 + 几乎为零的投影 + 大圆角。\r\n   本层做三件事：\r\n     1) 骨架：窗口 = 壁纸；左/中/右三栏 = 三张独立圆角卡片（B 双卡片\r\n        方案的落地形态），卡片之间留 8px 缝露出壁纸；\r\n     2) 质感：面板只留「淡填充 + 顶部 1px 高光 + 轻投影」，去掉原来\r\n        的 1px 全包围描边与重投影（那是\"盒中盒\"观感的来源）；\r\n     3) 底部输入面板：并入同一套玻璃语言（磨砂仍挂 ::before，卡片本体\r\n        不设 backdrop-filter，避免 fixed 后代包含块问题复发）。\r\n   ================================================================== *//* ---- 4.1 新材质变量（浅色）---- */html[data-dsh-glass]{\r\n  /* 大面板：几乎只是一层雾，壁纸的颜色要能透上来 */\r\n  --panel-fill: rgba(255, 255, 255, calc(0.2 * var(--gt-fill-k, 1)));\r\n  --panel-fill-strong: rgba(255, 255, 255, calc(0.32 * var(--gt-fill-k, 1)));\r\n  --panel-hi: rgba(255, 255, 255, calc(0.55 * var(--gt-glare-k, 1)));\r\n  --panel-shadow: rgba(24, 38, 74, 0.30);\r\n  --panel-radius: calc(24px * var(--gt-radius-k, 1));\r\n\r\n  /* 内容卡：比面板实一点，保证长文读得清，但仍弱于旧版 55% */\r\n  --card-fill: rgba(255, 255, 255, calc(0.28 * var(--gt-fill-k, 1)));\r\n  --card-fill-strong: rgba(255, 255, 255, calc(0.4 * var(--gt-fill-k, 1)));\r\n  --card-hi: rgba(255, 255, 255, calc(0.62 * var(--gt-glare-k, 1)));\r\n  --card-shadow: rgba(24, 38, 74, 0.26);\r\n  --card-radius: calc(18px * var(--gt-radius-k, 1));\r\n  --card-radius-sm: calc(14px * var(--gt-radius-k, 1));\r\n  --code-fill: rgba(255, 255, 255, calc(0.58 * var(--gt-fill-k, 1)));\r\n}\nhtml[data-dsh-glass] body{\r\n  /* 大面板：几乎只是一层雾，壁纸的颜色要能透上来 */\r\n  --panel-fill: rgba(255, 255, 255, calc(0.2 * var(--gt-fill-k, 1)));\r\n  --panel-fill-strong: rgba(255, 255, 255, calc(0.32 * var(--gt-fill-k, 1)));\r\n  --panel-hi: rgba(255, 255, 255, calc(0.55 * var(--gt-glare-k, 1)));\r\n  --panel-shadow: rgba(24, 38, 74, 0.30);\r\n  --panel-radius: calc(24px * var(--gt-radius-k, 1));\r\n\r\n  /* 内容卡：比面板实一点，保证长文读得清，但仍弱于旧版 55% */\r\n  --card-fill: rgba(255, 255, 255, calc(0.28 * var(--gt-fill-k, 1)));\r\n  --card-fill-strong: rgba(255, 255, 255, calc(0.4 * var(--gt-fill-k, 1)));\r\n  --card-hi: rgba(255, 255, 255, calc(0.62 * var(--gt-glare-k, 1)));\r\n  --card-shadow: rgba(24, 38, 74, 0.26);\r\n  --card-radius: calc(18px * var(--gt-radius-k, 1));\r\n  --card-radius-sm: calc(14px * var(--gt-radius-k, 1));\r\n  --code-fill: rgba(255, 255, 255, calc(0.58 * var(--gt-fill-k, 1)));\r\n}/* ---- 4.2 新材质变量（深色）---- */html[data-dsh-glass] body[data-ds-dark-theme]{\r\n  --panel-fill: rgba(14, 20, 34, calc(0.34 * var(--gt-fill-k, 1)));\r\n  --panel-fill-strong: rgba(18, 26, 44, calc(0.46 * var(--gt-fill-k, 1)));\r\n  --panel-hi: rgba(255, 255, 255, calc(0.14 * var(--gt-glare-k, 1)));\r\n  --panel-shadow: rgba(0, 0, 0, 0.55);\r\n\r\n  --card-fill: rgba(20, 28, 46, calc(0.42 * var(--gt-fill-k, 1)));\r\n  --card-fill-strong: rgba(26, 36, 58, calc(0.54 * var(--gt-fill-k, 1)));\r\n  --card-hi: rgba(255, 255, 255, calc(0.16 * var(--gt-glare-k, 1)));\r\n  --card-shadow: rgba(0, 0, 0, 0.50);\r\n  --code-fill: rgba(10, 16, 30, calc(0.62 * var(--gt-fill-k, 1)));\r\n}/* ---- 4.3 背板：独立固定装饰层 + body 彻底透明 ----\r\n   不能再依赖 body 背景：\r\n     ① 宿主会把白色写进 body 的 background-color（bootThemeStyle）；\r\n     ② 切皮肤时皮肤中心还会往 body 内联写背景，必须 !important 才能夺回；\r\n     ③ 部分布局下 body 背景不铺满画布，肉眼看到的是 #root 下方的白。\r\n   改为：body 透明，由客户端注入一个 position:fixed 的装饰层\r\n   #dsh-glass-theme-backdrop 来画渐变 —— 这和皮肤中心\r\n   contributes.backgroundMedia 的机制一致，且不依赖任何宿主状态。 */html[data-dsh-glass] body{\r\n  background-color: transparent !important;\r\n  background-image: none !important;\r\n}html[data-dsh-glass] body[data-ds-dark-theme]{\r\n  background-color: transparent !important;\r\n  background-image: none !important;\r\n}/* 背板装饰层（由 src/client.body.js 注入，见 ensureBackdrop） */html[data-dsh-glass] #dsh-glass-theme-backdrop{\r\n  position: fixed;\r\n  inset: 0;\r\n  z-index: -1;\r\n  pointer-events: none;\r\n  background-color: #e7edf8;\r\n  background-image: var(--gt-bg-light);\r\n  background-repeat: no-repeat;\r\n  background-size: cover;\r\n}html[data-dsh-glass] body[data-ds-dark-theme] #dsh-glass-theme-backdrop{\r\n  background-color: #0a1120;\r\n  background-image: var(--gt-bg-dark);\r\n}/* ---- 4.4 外框：让出四周 8px 边距，栏间 8px 缝 ----\r\n   padding-top 额外吃掉 Windows 的 32px 标题条；非 Windows 上\r\n   --dsh-windows-titlebar-height 未定义，回退 0 即普通 8px 边距。 *//* 注意：不能裸写 [class*=\"_frame\"] —— 宿主的图片附件框也叫 n-Yh7q_frame，\r\n   会被这里的标题条 padding 顶出一条空白（桌面上 --dsh-windows-titlebar-height\r\n   是 32px，正好在图片上方空一大块）。用 :has 把它限定在“含三栏的那个布局外框”。 */html[data-dsh-glass] [class*=\"_frame\"]:has([class*=\"sidebarCol\"], [class*=\"centerCol\"]){\r\n  padding: calc(var(--dsh-windows-titlebar-height, 0px) + 8px) 8px 8px !important;\r\n  column-gap: 8px !important;\r\n  background-color: transparent !important;\r\n  background-image: none !important;\r\n}/* 标题条原来那条实底色带会横贯整个窗口，改成透明，壁纸才连得起来 */html[data-dsh-glass] [class*=\"_frame\"]:has([class*=\"sidebarCol\"], [class*=\"centerCol\"])::before{\r\n  background: transparent !important;\r\n}/* ---- 4.5 左 / 中 / 右三栏：统一成同一张玻璃卡 ----\r\n   三栏的圆角、填充、高光、投影完全一致，只是宽度不同。\r\n   刻意不写 backdrop-filter：壁纸本身已经模糊过一遍，再加一层既看不出\r\n   差别，又会让面板成为 fixed 后代的包含块（收起按钮掉进侧栏的老问题）。 */html[data-dsh-glass] [class*=\"sidebarCol\"],\nhtml[data-dsh-glass] [class*=\"centerCol\"]{\r\n  border: 0 !important;\r\n  border-radius: var(--panel-radius) !important;\r\n  background-color: var(--panel-fill) !important;\r\n  background-image: linear-gradient(\r\n    180deg,\r\n    var(--panel-hi) 0%,\r\n    rgba(255, 255, 255, 0) 44%\r\n  ) !important;\r\n  background-clip: padding-box !important;\r\n  box-shadow:\r\n    inset 0 1px 0 var(--panel-hi),\r\n    0 14px 34px -24px var(--panel-shadow) !important;\r\n  backdrop-filter: none !important;\r\n  -webkit-backdrop-filter: none !important;\r\n}/* 右详情列：宿主给它 overflow:visible（要露出拖拽句柄和浮层），\r\n   所以不能裁子元素，只让背景自己跟着圆角走（background-clip）。 */html[data-dsh-glass] [data-rightbar-col],\nhtml[data-dsh-glass] [class*=\"rightbarCol\"]{\r\n  border: 0 !important;\r\n  border-radius: var(--panel-radius) !important;\r\n  background-color: var(--panel-fill) !important;\r\n  background-image: linear-gradient(\r\n    180deg,\r\n    var(--panel-hi) 0%,\r\n    rgba(255, 255, 255, 0) 44%\r\n  ) !important;\r\n  background-clip: padding-box !important;\r\n  box-shadow:\r\n    inset 0 1px 0 var(--panel-hi),\r\n    0 14px 34px -24px var(--panel-shadow) !important;\r\n  backdrop-filter: none !important;\r\n  -webkit-backdrop-filter: none !important;\r\n}/* 右栏内层详情面板自带一层底色，会把卡片叠白；让直接子层透出即可 */html[data-dsh-glass] [data-rightbar-col] > *{\r\n  background-color: transparent !important;\r\n}/* v5.4 右侧栏内层插件白底与溢出：\r\n   dsh-client-ui-sidebar-right 的 tabHost / 文件导航把 --dsw-alias-bg-base 当底色；\r\n   主题会把这个 token 放大成半透明白，但插件 DOM 在 display:contents 包装层里，\r\n   上一条直接子层规则选不到它。把右栏范围里的 token 置透明，露出右栏自己的玻璃层。\r\n   同时插件面板按 --dsh-sidebar-right-panel-width（默认 460px）绝对定位；窗口不够宽时\r\n   宿主只会收窄右栏列（本机 1280px 宽时为 428px），panel 左缘就溢出盖住聊天区。\r\n   max-width:100% 让面板跟随宿主列宽，同时保留用户可调的更小宽度。 */html[data-dsh-glass] [data-rightbar-col]{\r\n  --dsw-alias-bg-base: transparent !important;\r\n}html[data-dsh-glass] [data-rightbar-col] [data-sidebar-right-panel]{\r\n  max-width: 100% !important;\r\n}/* ---- 4.6 内容卡：淡填充 + 顶部高光，去掉边框与重投影 ---- *//* 用户气泡：圆角 16、无描边 */html[data-dsh-glass] .LOmM4q_userStack > *,\nhtml[data-dsh-glass] [class*=\"userStack\"] > *{\r\n  border: 0 !important;\r\n  border-radius: 16px !important;\r\n  background-color: var(--card-fill) !important;\r\n  background-image: linear-gradient(\r\n    180deg,\r\n    var(--card-hi) 0%,\r\n    rgba(255, 255, 255, 0) 42%\r\n  ) !important;\r\n  box-shadow:\r\n    inset 0 1px 0 var(--card-hi),\r\n    0 6px 18px -14px var(--card-shadow) !important;\r\n  backdrop-filter: none !important;\r\n  -webkit-backdrop-filter: none !important;\r\n}/* 助手正文：圆角 18、无描边 */html[data-dsh-glass] .xMeOpW_root{\r\n  padding: 14px 18px;\r\n  margin: 8px 0;\r\n  border: 0 !important;\r\n  border-radius: var(--card-radius) !important;\r\n  background-color: var(--card-fill) !important;\r\n  background-image: linear-gradient(\r\n    180deg,\r\n    var(--card-hi) 0%,\r\n    rgba(255, 255, 255, 0) 38%\r\n  ) !important;\r\n  box-shadow:\r\n    inset 0 1px 0 var(--card-hi),\r\n    0 8px 20px -18px var(--card-shadow) !important;\r\n  backdrop-filter: none !important;\r\n  -webkit-backdrop-filter: none !important;\r\n}/* 工具卡 / 思考行 / 文件卡 / 变更块 */html[data-dsh-glass] .cr4P6W_card,\nhtml[data-dsh-glass] .ZG377q_card,\nhtml[data-dsh-glass] .VJlF5q_row,\nhtml[data-dsh-glass] .BE0jCW_body,\nhtml[data-dsh-glass] .hSzSIW_body,\nhtml[data-dsh-glass] .EqXNNG_body,\nhtml[data-dsh-glass] .iFrn8G_body,\nhtml[data-dsh-glass] .LOmM4q_fileCard{\r\n  border: 0 !important;\r\n  border-radius: var(--card-radius-sm) !important;\r\n  background-color: var(--card-fill) !important;\r\n  background-image: linear-gradient(\r\n    180deg,\r\n    var(--card-hi) 0%,\r\n    rgba(255, 255, 255, 0) 40%\r\n  ) !important;\r\n  box-shadow:\r\n    inset 0 1px 0 var(--card-hi),\r\n    0 6px 16px -14px var(--card-shadow) !important;\r\n  backdrop-filter: none !important;\r\n  -webkit-backdrop-filter: none !important;\r\n}/* 代码块：比正文卡实一档，代码对比度优先于通透感 */html[data-dsh-glass] .md-code-block{\r\n  border: 0 !important;\r\n  border-radius: var(--card-radius-sm) !important;\r\n  background-color: var(--code-fill) !important;\r\n  box-shadow:\r\n    inset 0 1px 0 var(--card-hi),\r\n    0 6px 16px -14px var(--card-shadow) !important;\r\n  overflow: hidden;\r\n}/* 流式输出的行继续保持透明，避免逐字重绘时闪 */html[data-dsh-glass] .V4vHZW_running .xMeOpW_root{\r\n  background-color: transparent !important;\r\n  background-image: none !important;\r\n  box-shadow: none !important;\r\n}/* ---- 4.7 底部输入面板：同一套玻璃，磨砂挂 ::before ----\r\n   卡片本体不设 backdrop-filter，原因同前；模糊交给 z-index:-1 的伪元素，\r\n   / 命令菜单这类浮层因此不会被 backdrop root 抽干。 */html[data-dsh-glass] [data-dsh-surface=\"composer\"],\nhtml[data-dsh-glass] [data-slot=\"conversation.composer\"]{\r\n  background-color: transparent !important;\r\n  background-image: none !important;\r\n  box-shadow: none !important;\r\n  backdrop-filter: none !important;\r\n  -webkit-backdrop-filter: none !important;\r\n}html[data-dsh-glass] [data-composer-card],\nhtml[data-dsh-glass] [data-slot=\"conversation.composer\"]:not(:has([data-composer-card])){\r\n  border: 0 !important;\r\n  border-radius: 20px !important;\r\n  background-color: transparent !important;\r\n  background-image: none !important;\r\n  box-shadow: none !important;\r\n}html[data-dsh-glass] [data-composer-card]::before,\nhtml[data-dsh-glass] [data-slot=\"conversation.composer\"]:not(:has([data-composer-card]))::before{\r\n  background-color: var(--panel-fill-strong);\r\n  background-image: linear-gradient(\r\n    180deg,\r\n    var(--panel-hi) 0%,\r\n    rgba(255, 255, 255, 0) 42%\r\n  );\r\n  backdrop-filter: blur(calc(var(--gt-blur) * 0.7500)) saturate(160%);\r\n  -webkit-backdrop-filter: blur(calc(var(--gt-blur) * 0.7500)) saturate(160%);\r\n  box-shadow:\r\n    inset 0 1px 0 var(--panel-hi),\r\n    0 10px 26px -20px var(--panel-shadow);\r\n}/* 旧版那圈镜面收边与参考图不符（参考图只有顶部高光），去掉 */html[data-dsh-glass] [data-composer-card]::after,\nhtml[data-dsh-glass] [data-slot=\"conversation.composer\"]:not(:has([data-composer-card]))::after{\r\n  display: none !important;\r\n}/* ---- 4.8 无障碍降级：宁可少一点玻璃感，也不让字压花纹 ---- */@media (prefers-contrast: more){html[data-dsh-glass]{\r\n    --panel-fill: rgba(255, 255, 255, 0.88);\r\n    --panel-fill-strong: rgba(255, 255, 255, 0.94);\r\n    --card-fill: rgba(255, 255, 255, 0.90);\r\n    --card-fill-strong: rgba(255, 255, 255, 0.95);\r\n    --code-fill: rgba(255, 255, 255, 0.96);\r\n  }\nhtml[data-dsh-glass] body{\r\n    --panel-fill: rgba(255, 255, 255, 0.88);\r\n    --panel-fill-strong: rgba(255, 255, 255, 0.94);\r\n    --card-fill: rgba(255, 255, 255, 0.90);\r\n    --card-fill-strong: rgba(255, 255, 255, 0.95);\r\n    --code-fill: rgba(255, 255, 255, 0.96);\r\n  }html[data-dsh-glass] body[data-ds-dark-theme]{\r\n    --panel-fill: rgba(10, 15, 28, 0.92);\r\n    --panel-fill-strong: rgba(14, 20, 34, 0.96);\r\n    --card-fill: rgba(14, 20, 34, 0.94);\r\n    --card-fill-strong: rgba(18, 26, 44, 0.96);\r\n    --code-fill: rgba(6, 10, 20, 0.96);\r\n  }\r\n}/* ---- 4.9 微调（v1.2.0）：让壁纸再透一点，去掉会话头的独立色带 ---- */html[data-dsh-glass]{\r\n  --panel-fill: rgba(255, 255, 255, calc(0.15 * var(--gt-fill-k, 1)));\r\n  --card-fill: rgba(255, 255, 255, calc(0.24 * var(--gt-fill-k, 1)));\r\n}\nhtml[data-dsh-glass] body{\r\n  --panel-fill: rgba(255, 255, 255, calc(0.15 * var(--gt-fill-k, 1)));\r\n  --card-fill: rgba(255, 255, 255, calc(0.24 * var(--gt-fill-k, 1)));\r\n}html[data-dsh-glass] body[data-ds-dark-theme]{\r\n  --panel-fill: rgba(14, 20, 34, calc(0.3 * var(--gt-fill-k, 1)));\r\n  --card-fill: rgba(20, 28, 46, calc(0.38 * var(--gt-fill-k, 1)));\r\n}/* 会话头不再是一条独立玻璃带：它属于中间那张卡片，只留一条细分隔线 */html[data-dsh-glass] [data-dsh-surface=\"session-header\"],\nhtml[data-dsh-glass] [data-slot=\"conversation.session.header\"]{\r\n  background-color: transparent !important;\r\n  background-image: none !important;\r\n  backdrop-filter: none !important;\r\n  -webkit-backdrop-filter: none !important;\r\n  box-shadow: inset 0 -1px 0 rgba(15, 23, 42, 0.10) !important;\r\n}html[data-dsh-glass] body[data-ds-dark-theme] [data-dsh-surface=\"session-header\"],\nhtml[data-dsh-glass] body[data-ds-dark-theme] [data-slot=\"conversation.session.header\"]{\r\n  box-shadow: inset 0 -1px 0 rgba(255, 255, 255, 0.08) !important;\r\n}/* 输入区外的\"接缝渐变\"在卡片布局里会变成一圈雾，去掉 */html[data-dsh-glass] [class*=\"composerSeat\"]{\r\n  background: transparent !important;\r\n  background-image: none !important;\r\n}/* 底部输入面板：顶部高光再亮一档，让它读起来是玻璃而不是灰块 */html[data-dsh-glass] [data-composer-card]::before,\nhtml[data-dsh-glass] [data-slot=\"conversation.composer\"]:not(:has([data-composer-card]))::before{\r\n  box-shadow:\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.78),\r\n    inset 0 0 0 1px rgba(255, 255, 255, 0.22),\r\n    0 10px 26px -20px var(--panel-shadow);\r\n}html[data-dsh-glass] body[data-ds-dark-theme] [data-composer-card]::before,\nhtml[data-dsh-glass] body[data-ds-dark-theme] [data-slot=\"conversation.composer\"]:not(:has([data-composer-card]))::before{\r\n  box-shadow:\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.24),\r\n    inset 0 0 0 1px rgba(255, 255, 255, 0.08),\r\n    0 10px 26px -20px var(--panel-shadow);\r\n}/* ---- 4.10 底部状态行：不要白底截断整窗 ---- */html[data-dsh-glass] [class*=\"_bottomRow\"]{\r\n  background: transparent !important;\r\n  background-image: none !important;\r\n  border-top: 0 !important;\r\n}/* =============================================================\r\n * 4.11 底部工作台面板（dsh-better-sidebar 的文件 / 变更 / 任务抽屉）\r\n * 钩子：[data-dsh-bottom-panel]，容器绝对定位在中栏底部、z-index 40。\r\n * 原样式 background: var(--dsw-alias-bg-layer-1) + border-top，这里换成\r\n * 与三栏卡片同一套玻璃：半透明填充 + backdrop 模糊 + 顶部 1px 高光，\r\n * 只圆上角（下沿贴窗口底）。\r\n * ============================================================= */html[data-dsh-glass] [data-dsh-bottom-panel]{\r\n  background: rgba(255, 255, 255, 0.60) !important;\r\n  background-image: linear-gradient(\r\n    180deg,\r\n    rgba(255, 255, 255, 0.34) 0%,\r\n    rgba(255, 255, 255, 0.10) 46%,\r\n    rgba(255, 255, 255, 0.02) 100%\r\n  ) !important;\r\n  -webkit-backdrop-filter: blur(calc(var(--gt-blur) * 1.1667)) saturate(175%);\r\n  backdrop-filter: blur(calc(var(--gt-blur) * 1.1667)) saturate(175%);\r\n  border-top: 1px solid rgba(255, 255, 255, 0.92) !important;\r\n  border-radius: 18px 18px 0 0;\r\n  box-shadow:\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.78),\r\n    inset 0 0 0 1px rgba(255, 255, 255, 0.16),\r\n    0 -20px 44px -32px rgba(15, 23, 42, 0.45);\r\n}html[data-dsh-glass] body[data-ds-dark-theme] [data-dsh-bottom-panel]{\r\n  background: rgba(15, 21, 36, 0.66) !important;\r\n  background-image: linear-gradient(\r\n    180deg,\r\n    rgba(255, 255, 255, 0.10) 0%,\r\n    rgba(255, 255, 255, 0.04) 46%,\r\n    rgba(255, 255, 255, 0.01) 100%\r\n  ) !important;\r\n  border-top-color: rgba(255, 255, 255, 0.14) !important;\r\n  box-shadow:\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.16),\r\n    inset 0 0 0 1px rgba(255, 255, 255, 0.05),\r\n    0 -20px 44px -30px rgba(0, 0, 0, 0.6);\r\n}/* 标签栏：透明，只留底部一条发丝线 */html[data-dsh-glass] [data-dsh-bottom-panel] [class*=\"_tabBar\"],\nhtml[data-dsh-glass] [data-dsh-bottom-panel] [class*=\"_tabList\"],\nhtml[data-dsh-glass] [data-dsh-bottom-panel] [class*=\"_tabBarPlus\"],\nhtml[data-dsh-glass] [data-dsh-bottom-panel] [class*=\"_tabBarRightActions\"]{\r\n  background: transparent !important;\r\n}html[data-dsh-glass] [data-dsh-bottom-panel] [class*=\"_tabBar\"]{\r\n  border-bottom: 1px solid rgba(15, 23, 42, 0.08) !important;\r\n}html[data-dsh-glass] body[data-ds-dark-theme] [data-dsh-bottom-panel] [class*=\"_tabBar\"]{\r\n  border-bottom-color: rgba(255, 255, 255, 0.08) !important;\r\n}/* 选中的标签:半透明胶囊 */html[data-dsh-glass] [data-dsh-bottom-panel] [class*=\"_tabActive\"]{\r\n  background: rgba(255, 255, 255, 0.72) !important;\r\n  border-radius: 8px;\r\n  box-shadow:\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.9),\r\n    0 1px 2px rgba(15, 23, 42, 0.06);\r\n}html[data-dsh-glass] body[data-ds-dark-theme] [data-dsh-bottom-panel] [class*=\"_tabActive\"]{\r\n  background: rgba(255, 255, 255, 0.12) !important;\r\n  box-shadow:\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.18),\r\n    0 1px 2px rgba(0, 0, 0, 0.3);\r\n}/* 内容面板透明，让底部玻璃透出来 */html[data-dsh-glass] [data-dsh-bottom-panel] [class*=\"_pane\"],\nhtml[data-dsh-glass] [data-dsh-bottom-panel] [class*=\"_panelBody\"],\nhtml[data-dsh-glass] [data-dsh-bottom-panel] [class*=\"_split\"]{\r\n  background: transparent !important;\r\n}/* 工作台里的空状态卡片也换成玻璃小卡 */html[data-dsh-glass] [data-dsh-bottom-panel] [class*=\"_paneCard\"]{\r\n  background: rgba(255, 255, 255, 0.46) !important;\r\n  border-color: rgba(255, 255, 255, 0.7) !important;\r\n  box-shadow:\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.8),\r\n    0 6px 18px -14px rgba(15, 23, 42, 0.5);\r\n}html[data-dsh-glass] body[data-ds-dark-theme] [data-dsh-bottom-panel] [class*=\"_paneCard\"]{\r\n  background: rgba(255, 255, 255, 0.06) !important;\r\n  border-color: rgba(255, 255, 255, 0.10) !important;\r\n}/* 顶部 8px 拖拽热区在原样式里是透明的，这里不动，只把激活态调淡 */html[data-dsh-glass] [data-dsh-bottom-panel] [class*=\"_bottomResizeActive\"]{\r\n  background: rgba(122, 162, 255, 0.35) !important;\r\n}/* --------------------------------------------------------------------------\r\n   4.12 设置对话框 / 账号菜单 / 弹出层材质\r\n   宿主把「菜单底」「模态遮罩」「设置卡」都做成了主题变量，\r\n   覆盖变量即可让这些浮层跟整页同一套玻璃，不必追哈希类名。\r\n   -------------------------------------------------------------------------- */html[data-dsh-glass] body{\r\n  /* 弹层材质：默认是 #fcfdfeb3 + blur(40px)，改成更淡更亮的玻璃 */\r\n  --dsw-menu-surface-fill: rgba(255, 255, 255, 0.38);\r\n  --dsw-menu-backdrop-filter: blur(calc(var(--gt-blur) * 1.2500)) saturate(185%);\r\n  --dsw-elevation-stroke-color: rgba(255, 255, 255, 0.72);\r\n  --dsw-elevation-prominent:\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.86),\r\n    inset 0 0 0 1px rgba(255, 255, 255, 0.18),\r\n    0 24px 56px -24px rgba(15, 23, 42, 0.34),\r\n    0 4px 14px -8px rgba(15, 23, 42, 0.16);\r\n  /* 模态遮罩：浅色下别压成黑幕，改成冷调薄雾 + 轻模糊 */\r\n  --dsw-alias-bg-mask-1: rgba(20, 30, 55, 0.24);\r\n  --dsw-mask-blur: blur(calc(var(--gt-blur) * 0.3333)) saturate(120%);\r\n  /* 设置页里的白底卡片 */\r\n  --dsw-alias-settings-card-fill: rgba(255, 255, 255, 0.46);\r\n  --dsw-alias-settings-card-stroke: rgba(255, 255, 255, 0.72);\r\n  /* 插件侧菜单变量（早先设成了近实心，这里与主题材质对齐） */\r\n  --dsw-specific-menu: rgba(255, 255, 255, 0.38);\r\n  --dsw-specific-selector: rgba(255, 255, 255, 0.62);\r\n}html[data-dsh-glass] body[data-ds-dark-theme]{\r\n  --dsw-menu-surface-fill: rgba(17, 24, 39, 0.46);\r\n  --dsw-menu-backdrop-filter: blur(calc(var(--gt-blur) * 1.2500)) saturate(170%);\r\n  --dsw-elevation-stroke-color: rgba(255, 255, 255, 0.10);\r\n  --dsw-elevation-prominent:\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.10),\r\n    inset 0 0 0 1px rgba(255, 255, 255, 0.05),\r\n    0 24px 56px -24px rgba(0, 0, 0, 0.58),\r\n    0 4px 14px -8px rgba(0, 0, 0, 0.36);\r\n  --dsw-alias-bg-mask-1: rgba(2, 6, 16, 0.52);\r\n  --dsw-alias-settings-card-fill: rgba(255, 255, 255, 0.06);\r\n  --dsw-alias-settings-card-stroke: rgba(255, 255, 255, 0.10);\r\n  --dsw-specific-menu: rgba(17, 24, 39, 0.46);\r\n  --dsw-specific-selector: rgba(20, 28, 45, 0.72);\r\n}/* 设置对话框：宿主 .panel 用 --dsw-alias-bg-layer-2 铺成实心板，这里显式压成玻璃。\r\n   [data-shortcut-modal=\"settings\"] 是宿主给的稳定钩子，不随类名哈希变化。 */html[data-dsh-glass] [data-shortcut-modal=\"settings\"]{\r\n  background-color: rgba(255, 255, 255, 0.58) !important;\r\n  background-image: linear-gradient(\r\n    180deg,\r\n    rgba(255, 255, 255, 0.30) 0%,\r\n    rgba(255, 255, 255, 0.06) 48%,\r\n    transparent 100%\r\n  ) !important;\r\n  -webkit-backdrop-filter: blur(calc(var(--gt-blur) * 1.4167)) saturate(180%);\r\n  backdrop-filter: blur(calc(var(--gt-blur) * 1.4167)) saturate(180%);\r\n  box-shadow:\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.9),\r\n    inset 0 0 0 1px rgba(255, 255, 255, 0.22),\r\n    0 40px 92px -42px rgba(15, 23, 42, 0.46) !important;\r\n}html[data-dsh-glass] body[data-ds-dark-theme] [data-shortcut-modal=\"settings\"]{\r\n  background-color: rgba(15, 21, 36, 0.66) !important;\r\n  background-image: linear-gradient(\r\n    180deg,\r\n    rgba(255, 255, 255, 0.10) 0%,\r\n    rgba(255, 255, 255, 0.02) 48%,\r\n    transparent 100%\r\n  ) !important;\r\n  box-shadow:\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.10),\r\n    inset 0 0 0 1px rgba(255, 255, 255, 0.05),\r\n    0 40px 92px -42px rgba(0, 0, 0, 0.62) !important;\r\n}/* 设置页左侧导航：导航项换成磨砂胶囊，hover 才显形 */html[data-dsh-glass] [data-shortcut-modal=\"settings\"] [class*=\"_navCell\"]{\r\n  border-radius: 10px;\r\n}html[data-dsh-glass] [data-shortcut-modal=\"settings\"] [class*=\"_navCell\"]:hover{\r\n  background: rgba(255, 255, 255, 0.34);\r\n}html[data-dsh-glass] body[data-ds-dark-theme] [data-shortcut-modal=\"settings\"] [class*=\"_navCell\"]:hover{\r\n  background: rgba(255, 255, 255, 0.06);\r\n}/* 弹层材质（菜单/选择器）：外层只给投影，材质层自己画玻璃面 + 内高光。\r\n   注意：不要给 [data-menu-material] 写 border-radius: inherit —— 它本身就是\r\n   宿主 ._surface_1w4el_1 圆角层，inherit 会从 portal 容器继承 0 把圆角抹平。 */html[data-dsh-glass] [data-menu-material]{\r\n  box-shadow:\r\n    0 24px 56px -24px rgba(15, 23, 42, 0.34),\r\n    0 4px 14px -6px rgba(15, 23, 42, 0.14);\r\n}html[data-dsh-glass] [data-menu-material] > [aria-hidden]{\r\n  border-radius: inherit;\r\n  background: rgba(255, 255, 255, 0.26) !important;\r\n  backdrop-filter: blur(calc(var(--gt-blur) * 1.4167)) saturate(190%);\r\n  -webkit-backdrop-filter: blur(calc(var(--gt-blur) * 1.4167)) saturate(190%);\r\n  box-shadow:\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.92),\r\n    inset 0 0 0 1px rgba(255, 255, 255, 0.30);\r\n}html[data-dsh-glass] body[data-ds-dark-theme] [data-menu-material]{\r\n  box-shadow:\r\n    0 24px 56px -24px rgba(0, 0, 0, 0.55),\r\n    0 4px 14px -6px rgba(0, 0, 0, 0.35);\r\n}html[data-dsh-glass] body[data-ds-dark-theme] [data-menu-material] > [aria-hidden]{\r\n  background: rgba(16, 22, 36, 0.38) !important;\r\n  box-shadow:\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.12),\r\n    inset 0 0 0 1px rgba(255, 255, 255, 0.08);\r\n}/* ============================================================\r\n   4.15 悬停文件预览（HoverCard variant=\"preview\"）\r\n   -----------------------------------------------------------------\r\n   宿主结构：._card_l6gf9_9._preview_l6gf9_51（position:fixed; z-index:100）\r\n   背景走 var(--dsw-alias-bg-layer-1)，而本皮肤把 layer-1 压到了 0.6 左右，\r\n   于是预览卡一悬停就把背后的正文透出来，代码看不清。\r\n   这里只给\"preview 变体\"一个更高不透明度的玻璃底，不动 compact 便签。\r\n   ============================================================ */html[data-dsh-glass] [class*=\"_preview_l6gf9_\"]{\r\n  background-color: rgba(252, 253, 255, 0.90) !important;\r\n  border: 1px solid rgba(255, 255, 255, 0.72) !important;\r\n  box-shadow:\r\n    0 24px 56px -28px rgba(15, 23, 42, 0.34),\r\n    0 4px 14px -6px rgba(15, 23, 42, 0.14),\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.86) !important;\r\n  -webkit-backdrop-filter: blur(calc(var(--gt-blur) * 0.8333)) saturate(150%);\r\n  backdrop-filter: blur(calc(var(--gt-blur) * 0.8333)) saturate(150%);\r\n}html[data-dsh-glass] body[data-ds-dark-theme] [class*=\"_preview_l6gf9_\"]{\r\n  background-color: rgba(18, 24, 38, 0.92) !important;\r\n  border-color: rgba(255, 255, 255, 0.10) !important;\r\n  box-shadow:\r\n    0 28px 60px -28px rgba(0, 0, 0, 0.70),\r\n    0 6px 18px -8px rgba(0, 0, 0, 0.50),\r\n    inset 0 1px 0 rgba(255, 255, 255, 0.12) !important;\r\n}/* ---- 4.16 宽表收回到卡片里：不许横向滑出圆角边框 ----\r\n   宿主 .md-table-wide 的设计是向两侧\"出血\"（--dsh-table-lead/spare 用 100cqw 算），\r\n   在原生无卡片背景时看不出来；但本皮肤给消息加了大圆角半透明底，\r\n   出血会直接画到圆角外面，横向滚动时整块内容滑出卡片边框。\r\n   这里把出血归零 + 自身横向滚动，滚动条与内容都留在卡片内。 */html[data-dsh-glass] .xMeOpW_body .md-table-wide,\nhtml[data-dsh-glass] .xMeOpW_body .md-table{\r\n  --dsh-table-spare: 0px !important;\r\n  --dsh-table-lead: 0px !important;\r\n  box-sizing: border-box !important;\r\n  width: 100% !important;\r\n  max-width: 100% !important;\r\n  margin-left: 0 !important;\r\n  margin-right: 0 !important;\r\n  padding-left: 0 !important;\r\n  overflow-x: scroll !important;\r\n  overflow-y: hidden !important;\r\n  overscroll-behavior-x: contain;\r\n  border-radius: 0 !important;\r\n  /* 悬停时条上下轻跳 1–2px：150% 缩放下滚动条跟着\"小数 Y\"取整，\r\n     宿主自己的 hover 重绘路径换了一次取整方向。把滚动容器提升成独立合成层，\r\n     条交给合成器按整像素绘制，重绘不再受父级布局小数的取整漂移影响。 */\r\n  transform: translateZ(0);\r\n  contain: paint;\r\n}/* ---- 4.17 横向滚动条去抖 ----\r\n   4.16 把横向滚动挪进了卡片内的滚动容器，条因此变成\"在流内的经典滚动条\"。\r\n   4.17 先把条高度钉成 8px、hover 外观与静止态拉齐，解决了\"上下晃\"；\r\n   但用户仍反馈\"还会闪\"，看图算一下：条几乎占满整条轨道（thumb 1281/1281 物理像素），\r\n   说明表格只是**擦边溢出**——内容比容器宽几个像素。这种临界状态 + 150% 缩放下，\r\n   \\`overflow-x: auto\\` 会在\"要条/不要条\"之间反复判定：条出现占掉 8px → 表格重新换行\r\n   → 高度变一点 → 再判定一次，于是条一闪一闪，整块内容也跟着抖。\r\n   4.18 的解法是把临界状态直接消灭： */html[data-dsh-glass] .xMeOpW_body .md-table-wide::-webkit-scrollbar,\nhtml[data-dsh-glass] .xMeOpW_body .md-table::-webkit-scrollbar{\r\n  height: 8px;\r\n}/* ---- 4.18 横向滚动条钉成常驻 ----\r\n   \\`overflow-x: scroll\\`（而不是 auto）：条永远在，位置和占位都不再随内容宽度变化，\r\n   临界溢出时也不会出现\"条出现→表格重排→条消失\"的循环。\r\n   同时去掉滚动容器的 border-radius：圆角会把细条两端裁掉，150% 下重绘时\r\n   裁切边重新抗锯齿，是第二处可疑的\"闪烁源\"；表格本身的圆角由卡片负责。 */html[data-dsh-glass] .xMeOpW_body .md-table-wide::-webkit-scrollbar-thumb,\nhtml[data-dsh-glass] .xMeOpW_body .md-table::-webkit-scrollbar-thumb,\nhtml[data-dsh-glass] .xMeOpW_body .md-table-wide::-webkit-scrollbar-thumb:hover,\nhtml[data-dsh-glass] .xMeOpW_body .md-table::-webkit-scrollbar-thumb:hover{\r\n  background-color: var(--dsw-alias-scrollbar-bg-l1) !important;\r\n  background-clip: padding-box;\r\n  border: 1px solid transparent;\r\n  border-radius: 999px;\r\n  /* 把 hover 可能带来的任何额外绘制差异（描边/阴影/轮廓）也压掉，\r\n     只允许\"和静止态一模一样\"的画面出现。 */\r\n  box-shadow: none !important;\r\n  outline: 0 !important;\r\n}html[data-dsh-glass] .xMeOpW_body .md-table-wide::-webkit-scrollbar-track,\nhtml[data-dsh-glass] .xMeOpW_body .md-table::-webkit-scrollbar-track{\r\n  background: transparent;\r\n  border: 0;\r\n}/* ===================================================================\r\n   v5 · 参数化收尾（描边亮度 / 侧栏与对话区磨砂 / 回复内容独立参数）\r\n   -------------------------------------------------------------------\r\n   追加在原有规则之后，用同等或更高优先级覆盖；删掉本段即回到 v4 行为。\r\n   =================================================================== *//* ---- v5.1 描边亮度 ------------------------------------------------\r\n   原来 --gt-rim-k 只被输入框的一条高光线使用（--glass-composer-rim），\r\n   而 v4 把面板/内容卡的描边整体删掉了，所以滑块 0→220 在其它位置没有\r\n   可观察的量。这里把「描边亮度」定义成一圈 1px 内亮边 + 一圈 1px 外发\r\n   丝线，两者都乘以 rim-k：0 时完全消失，越大越亮。 */html[data-dsh-glass]{\r\n  --v5-rim-k: var(--gt-rim-k, 1);\r\n  --v5-rim-in: rgba(255, 255, 255, calc(0.18 * var(--v5-rim-k)));\r\n  --v5-rim-out: rgba(24, 38, 74, calc(0.05 * var(--v5-rim-k)));\r\n}\nhtml[data-dsh-glass] body{\r\n  --v5-rim-k: var(--gt-rim-k, 1);\r\n  --v5-rim-in: rgba(255, 255, 255, calc(0.18 * var(--v5-rim-k)));\r\n  --v5-rim-out: rgba(24, 38, 74, calc(0.05 * var(--v5-rim-k)));\r\n}/* 三栏面板：内亮边 + 外发丝线 */html[data-dsh-glass] [class*=\"sidebarCol\"],\nhtml[data-dsh-glass] [class*=\"centerCol\"],\nhtml[data-dsh-glass] [class*=\"rightbarCol\"],\nhtml[data-dsh-glass] [data-rightbar-col]{\r\n  position: relative !important;\r\n  isolation: isolate !important;\r\n  box-shadow:\r\n    inset 0 1px 0 var(--panel-hi),\r\n    inset 0 0 0 1px var(--v5-rim-in),\r\n    0 0 0 1px var(--v5-rim-out),\r\n    0 14px 34px -24px var(--panel-shadow) !important;\r\n}/* 内容卡：同一套描边语言 */html[data-dsh-glass] .LOmM4q_userStack > *,\nhtml[data-dsh-glass] [class*=\"userStack\"] > *,\nhtml[data-dsh-glass] .cr4P6W_card,\nhtml[data-dsh-glass] .ZG377q_card,\nhtml[data-dsh-glass] .VJlF5q_row,\nhtml[data-dsh-glass] .BE0jCW_body,\nhtml[data-dsh-glass] .hSzSIW_body,\nhtml[data-dsh-glass] .EqXNNG_body,\nhtml[data-dsh-glass] .iFrn8G_body,\nhtml[data-dsh-glass] .LOmM4q_fileCard,\nhtml[data-dsh-glass] .md-code-block{\r\n  box-shadow:\r\n    inset 0 1px 0 var(--card-hi),\r\n    inset 0 0 0 1px var(--v5-rim-in),\r\n    0 0 0 1px var(--v5-rim-out),\r\n    0 6px 18px -14px var(--card-shadow) !important;\r\n}/* 输入面板：顶部亮边跟随描边亮度（原来是写死的 0.78 / 0.24） */html[data-dsh-glass] [data-composer-card]::before,\nhtml[data-dsh-glass] [data-slot=\"conversation.composer\"]:not(:has([data-composer-card]))::before{\r\n  box-shadow:\r\n    inset 0 1px 0 rgba(255, 255, 255, calc(0.30 * var(--v5-rim-k))),\r\n    inset 0 0 0 1px var(--v5-rim-in),\r\n    0 0 0 1px var(--v5-rim-out),\r\n    0 10px 26px -20px var(--panel-shadow) !important;\r\n}/* ---- v5.2 侧栏 / 对话区的磨砂 --------------------------------------\r\n   这两块的面板本体原来显式写了 backdrop-filter: none，因为面板一旦带\r\n   filter 就会成为 fixed 后代的包含块（侧栏那颗 fixed 的收起按钮会掉进\r\n   侧栏）。这里改用 ::before 承载模糊：伪元素不是元素的祖先，不改变\r\n   fixed 子元素的包含块，照样能把背后的壁纸糊掉。 */html[data-dsh-glass] [class*=\"sidebarCol\"]::before,\nhtml[data-dsh-glass] [class*=\"centerCol\"]::before,\nhtml[data-dsh-glass] [class*=\"rightbarCol\"]::before{\r\n  content: \"\";\r\n  position: absolute;\r\n  inset: 0;\r\n  z-index: -1;\r\n  border-radius: inherit;\r\n  pointer-events: none;\r\n  backdrop-filter: var(--glass-filter);\r\n  -webkit-backdrop-filter: var(--glass-filter);\r\n}/* ---- v5.3 回复内容独立参数 ------------------------------------------\r\n   助手正文卡原来是 --card-fill × 全局 fill-k、磨砂跟全局 blur 走。\r\n   现在拆成自己的两条：--gt-msg-fill-k / --gt-msg-blur。 */html[data-dsh-glass]{\r\n  --msg-fill: rgba(255, 255, 255, calc(0.26 * var(--gt-msg-fill-k, 1)));\r\n}\nhtml[data-dsh-glass] body{\r\n  --msg-fill: rgba(255, 255, 255, calc(0.26 * var(--gt-msg-fill-k, 1)));\r\n}html[data-dsh-glass] body[data-ds-dark-theme]{\r\n  --msg-fill: rgba(20, 28, 46, calc(0.58 * var(--gt-msg-fill-k, 1)));\r\n}html[data-dsh-glass] .xMeOpW_root{\r\n  background-color: var(--msg-fill) !important;\r\n  backdrop-filter: blur(var(--gt-msg-blur, 0px)) saturate(var(--glass-saturate)) !important;\r\n  -webkit-backdrop-filter: blur(var(--gt-msg-blur, 0px)) saturate(var(--glass-saturate)) !important;\r\n}html[data-dsh-glass] .V4vHZW_running .xMeOpW_root{\r\n  backdrop-filter: none !important;\r\n  -webkit-backdrop-filter: none !important;\r\n}/* ===================================================================\r\n   v6.0 · 回复卡：真实玻璃的对角明暗 + 两点定光\r\n   -------------------------------------------------------------------\r\n   v5.6 的\"两颗径向光 + 暗角\"仍偏平：整张卡亮度接近，看不出玻璃的曲面。\r\n   v6 换成真实玻璃的四个特征：\r\n     ① 对角明暗：135° 从左上(白 .12) 渐变到右下(暗 .13)，整块面有朝向；\r\n     ② 一点定光：左上 13%×7.5% 的小亮核（.95），旁边一层 40%×28% 的柔光(.50)；\r\n     ③ 一道斜反光：115° 窄带（14%→20%→26%），像玻璃棱面反射的窗边；\r\n     ④ 右下暗部：55%×45% 的暗角 .10，再加 1px 暗棱；\r\n     ⑤ 棱边：左上 1px 亮线 .62、右下 1px 暗线 .10。\r\n   所有白色层乘 --gt-glare-k（高光滑杆），白色底也从 .16 降到 .08 让背景透出来。\r\n   =================================================================== */html[data-dsh-glass] .xMeOpW_root{\r\n  background-image:\r\n    radial-gradient(13% 7.5% at 6% 1%,\r\n      rgba(255, 255, 255, calc(0.95 * var(--gt-glare-k, 1))) 0%,\r\n      rgba(255, 255, 255, 0) 62%),\r\n    radial-gradient(40% 28% at 10% -2%,\r\n      rgba(255, 255, 255, calc(0.50 * var(--gt-glare-k, 1))) 0%,\r\n      rgba(255, 255, 255, 0) 90%),\r\n    linear-gradient(115deg,\r\n      rgba(255, 255, 255, 0) 14%,\r\n      rgba(255, 255, 255, calc(0.35 * var(--gt-glare-k, 1))) 20%,\r\n      rgba(255, 255, 255, 0) 26%),\r\n    radial-gradient(55% 45% at 100% 100%,\r\n      rgba(15, 23, 42, 0.10) 0%,\r\n      rgba(15, 23, 42, 0) 70%),\r\n    linear-gradient(135deg,\r\n      rgba(255, 255, 255, 0.12) 0%,\r\n      rgba(255, 255, 255, 0) 42%,\r\n      rgba(15, 23, 42, 0.13) 100%) !important;\r\n  box-shadow:\r\n    inset 1px 1px 0 rgba(255, 255, 255, 0.62),\r\n    inset -1px -1px 0 rgba(15, 23, 42, 0.10) !important;\r\n}html[data-dsh-glass] body[data-ds-dark-theme] .xMeOpW_root{\r\n  background-image:\r\n    radial-gradient(13% 7.5% at 6% 1%,\r\n      rgba(255, 255, 255, calc(0.34 * var(--gt-glare-k, 1))) 0%,\r\n      rgba(255, 255, 255, 0) 62%),\r\n    radial-gradient(40% 28% at 10% -2%,\r\n      rgba(255, 255, 255, calc(0.18 * var(--gt-glare-k, 1))) 0%,\r\n      rgba(255, 255, 255, 0) 90%),\r\n    linear-gradient(115deg,\r\n      rgba(255, 255, 255, 0) 14%,\r\n      rgba(255, 255, 255, calc(0.12 * var(--gt-glare-k, 1))) 20%,\r\n      rgba(255, 255, 255, 0) 26%),\r\n    radial-gradient(55% 45% at 100% 100%,\r\n      rgba(0, 0, 0, 0.28) 0%,\r\n      rgba(0, 0, 0, 0) 70%),\r\n    linear-gradient(135deg,\r\n      rgba(255, 255, 255, 0.05) 0%,\r\n      rgba(255, 255, 255, 0) 42%,\r\n      rgba(0, 0, 0, 0.18) 100%) !important;\r\n  box-shadow:\r\n    inset 1px 1px 0 rgba(255, 255, 255, 0.22),\r\n    inset -1px -1px 0 rgba(0, 0, 0, 0.22) !important;\r\n}/* 流式输出的行保持干净，避免逐字重绘时高光闪 */html[data-dsh-glass] .V4vHZW_running .xMeOpW_root{\r\n  background-image: none !important;\r\n}/* ===================================================================\r\n   v6.1 · 高光方案 01 / 03（可切换的玻璃合成方式）\r\n   -------------------------------------------------------------------\r\n   data-gt-mode=a  01 分层背滤 · CSS\r\n   data-gt-mode=c  03 菲涅尔着色器 · WebGL（失败时自动留在默认外观）\r\n   =================================================================== *//* ---- 01 分层背滤 · CSS ------------------------------------------------\r\n   把一张“磨砂面”拆成三层：透射（背滤）、边（顶部亮线和发丝描边）、\r\n   光（窄的左上高光 + 右下冷反弹）。不伪造边缘位移，靠明暗层级让面立起来。 */html[data-dsh-glass][data-gt-mode=\"a\"]{\r\n  --glass-saturate: var(--gt-sat, 165%);\r\n}html[data-dsh-glass][data-gt-mode=\"a\"] [class*=\"sidebarCol\"],\nhtml[data-dsh-glass][data-gt-mode=\"a\"] [class*=\"centerCol\"],\nhtml[data-dsh-glass][data-gt-mode=\"a\"] [class*=\"rightbarCol\"],\nhtml[data-dsh-glass][data-gt-mode=\"a\"] [data-rightbar-col]{\r\n  background-image:\r\n    linear-gradient(180deg,\r\n      rgba(255, 255, 255, calc(0.22 * var(--gt-glare-k, 1))) 0%,\r\n      rgba(255, 255, 255, 0) 16%),\r\n    linear-gradient(130deg,\r\n      rgba(255, 255, 255, calc(0.10 * var(--gt-glare-k, 1))) 0%,\r\n      rgba(255, 255, 255, 0) 36%,\r\n      rgba(96, 210, 255, calc(0.05 * var(--gt-glare-k, 1))) 100%) !important;\r\n  box-shadow:\r\n    inset 0 1px 0 rgba(255, 255, 255, calc(0.80 * var(--gt-rim-k, 1))),\r\n    inset 0 0 0 1px rgba(255, 255, 255, calc(0.22 * var(--gt-rim-k, 1))),\r\n    inset 0 -32px 40px -38px rgba(20, 120, 155, calc(0.22 * var(--gt-glare-k, 1))),\r\n    0 0 0 1px var(--v5-rim-out),\r\n    0 14px 34px -24px var(--panel-shadow) !important;\r\n}html[data-dsh-glass][data-gt-mode=\"a\"] [data-composer-card]::before,\nhtml[data-dsh-glass][data-gt-mode=\"a\"] [data-slot=\"conversation.composer\"]:not(:has([data-composer-card]))::before{\r\n  background-color: rgba(255, 255, 255, calc(0.22 * var(--gt-input-fill-k, 1))) !important;\r\n  background-image:\r\n    linear-gradient(180deg,\r\n      rgba(255, 255, 255, calc(0.30 * var(--gt-glare-k, 1))) 0%,\r\n      rgba(255, 255, 255, calc(0.05 * var(--gt-glare-k, 1))) 38%,\r\n      rgba(255, 255, 255, 0) 64%),\r\n    linear-gradient(135deg,\r\n      rgba(255, 255, 255, calc(0.12 * var(--gt-glare-k, 1))) 0%,\r\n      rgba(255, 255, 255, 0) 40%,\r\n      rgba(100, 222, 255, calc(0.06 * var(--gt-glare-k, 1))) 100%) !important;\r\n  backdrop-filter: blur(var(--gt-input-blur, 18px)) saturate(var(--glass-saturate, 165%)) !important;\r\n  -webkit-backdrop-filter: blur(var(--gt-input-blur, 18px)) saturate(var(--glass-saturate, 165%)) !important;\r\n  box-shadow:\r\n    inset 0 1.2px 0 rgba(255, 255, 255, calc(0.90 * var(--gt-rim-k, 1))),\r\n    inset 0 -1px 0 rgba(255, 255, 255, calc(0.32 * var(--gt-rim-k, 1))),\r\n    inset 0 18px 22px -24px rgba(255, 255, 255, calc(0.70 * var(--gt-glare-k, 1))),\r\n    inset 0 -22px 24px -24px rgba(30, 128, 166, calc(0.42 * var(--gt-glare-k, 1))),\r\n    0 16px 32px -22px rgba(32, 103, 151, 0.42),\r\n    0 2px 5px rgba(32, 103, 151, 0.10) !important;\r\n}/* ---- 03 菲涅尔着色器 · WebGL ------------------------------------------\r\n   canvas 由 JS 插到 body 最后（position:fixed / z-index:-1）；只有 WebGL\r\n   初始化成功才写 data-gt-webgl=\"on\"，此时才隐藏 CSS 面板底和背板，\r\n   失败时保持普通主题外观，不会白屏。 */html[data-dsh-glass] #dsh-glass-theme-webgl{\r\n  position: fixed;\r\n  inset: 0;\r\n  width: 100vw;\r\n  height: 100vh;\r\n  z-index: -1;\r\n  pointer-events: none;\r\n  display: none;\r\n}html[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] #dsh-glass-theme-webgl{\r\n  display: block;\r\n}html[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] #dsh-glass-theme-backdrop{\r\n  display: none !important;\r\n}html[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] body{\r\n  background-image: none !important;\r\n  background-color: #050a16 !important;\r\n}html[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [class*=\"sidebarCol\"],\nhtml[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [class*=\"centerCol\"],\nhtml[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [class*=\"rightbarCol\"],\nhtml[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [data-rightbar-col]{\r\n  background-color: transparent !important;\r\n  background-image: none !important;\r\n  box-shadow: none !important;\r\n  backdrop-filter: none !important;\r\n  -webkit-backdrop-filter: none !important;\r\n}html[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [class*=\"sidebarCol\"]::before,\nhtml[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [class*=\"centerCol\"]::before,\nhtml[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [class*=\"rightbarCol\"]::before,\nhtml[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [data-rightbar-col]::before{\r\n  display: none !important;\r\n}/* 03 输入框的白色覆盖要在滚动正文之上。canvas 位于根层 z-index:-1，正文会滚到\r\n   它上面；所以 50%→100% 的白色增量由输入卡自身 DOM 背景承担，shader 的 composer\r\n   whiteAmt 对应置 0。较低不透明度仍由 canvas 画玻璃，不受影响。 */html[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [data-composer-card],\nhtml[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [data-slot=\"conversation.composer\"]:not(:has([data-composer-card])){\r\n  background-color: rgba(255, 255, 255, var(--gt-input-white, 0)) !important;\r\n  background-image: none !important;\r\n  box-shadow: none !important;\r\n  backdrop-filter: none !important;\r\n  -webkit-backdrop-filter: none !important;\r\n}html[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [data-composer-card]::before,\nhtml[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [data-slot=\"conversation.composer\"]:not(:has([data-composer-card]))::before,\nhtml[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [data-composer-card]::after,\nhtml[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] [data-slot=\"conversation.composer\"]:not(:has([data-composer-card]))::after{\r\n  display: none !important;\r\n}/* C 方案下深色前端的正文卡不再自己磨砂（GL 只合成大面，正文卡保持清晰可读） */html[data-dsh-glass][data-gt-mode=\"c\"][data-gt-webgl=\"on\"] .xMeOpW_root{\r\n  backdrop-filter: none !important;\r\n  -webkit-backdrop-filter: none !important;\r\n}\n\n/* ===== 运行时契约（由 scripts/scope-theme-css.mjs 追加，勿手改） ===== */\n/* 宿主 #root 默认不透明；不置透明则 body 背景永远被盖住（皮肤中心靠同一条规则起效） */\nhtml[data-dsh-glass] [id=\"root\"] { background: transparent !important; }\n/* 宿主把代码块底色写进 --shiki-background，跟随本主题的代码块 token */\nhtml[data-dsh-glass] body { --shiki-background: var(--dsw-alias-markdown-code-block); }\n/* 背景由本插件接管：!important 用于压过皮肤中心写在 body 内联 style 上的残留背景 */\nhtml[data-dsh-glass] body { background-image: var(--gt-bg-light) !important; background-attachment: fixed !important; }\nhtml[data-dsh-glass] body[data-ds-dark-theme] { background-image: var(--gt-bg-dark) !important; }\n"
const PRESETS = JSON.parse("[{\"id\":\"aurora\",\"zh\":\"极光帘\",\"en\":\"Aurora veil\",\"swatch\":\"radial-gradient(58% 92% at 16% 100%, rgba(75,255,207,.95) 0%, rgba(75,255,207,0) 70%),\\nradial-gradient(44% 86% at 45% 26%, rgba(105,124,255,.9) 0%, rgba(105,124,255,0) 72%),\\nradial-gradient(54% 88% at 73% 86%, rgba(255,118,218,.76) 0%, rgba(255,118,218,0) 70%),\\nradial-gradient(50% 84% at 95% 10%, rgba(255,224,148,.78) 0%, rgba(255,224,148,0) 72%),\\nlinear-gradient(150deg,#061129 0%,#0c2448 52%,#06303a 100%)\"},{\"id\":\"neon\",\"zh\":\"雨夜霓虹\",\"en\":\"Rain neon\",\"swatch\":\"radial-gradient(circle at 16% 34%, rgba(255,98,188,.95) 0 12%, rgba(255,98,188,.2) 13% 21%, transparent 22%),\\nradial-gradient(circle at 39% 70%, rgba(68,233,255,.95) 0 14%, rgba(68,233,255,.2) 15% 23%, transparent 24%),\\nradial-gradient(circle at 66% 25%, rgba(255,200,112,.95) 0 11%, rgba(255,200,112,.2) 12% 20%, transparent 21%),\\nradial-gradient(circle at 86% 62%, rgba(191,116,255,.95) 0 16%, rgba(191,116,255,.22) 17% 26%, transparent 27%),\\nrepeating-linear-gradient(112deg, rgba(255,255,255,.2) 0 1px, transparent 1px 11px),\\nlinear-gradient(145deg,#0f0829 0%,#221040 50%,#061a31 100%)\"},{\"id\":\"stainedglass\",\"zh\":\"彩色玻璃窗\",\"en\":\"Stained glass\",\"swatch\":\"linear-gradient(36deg, transparent 0 36%, #0a0712 36% 44%, transparent 44% 74%, #0a0712 74% 82%, transparent 82%),\\nlinear-gradient(-32deg, transparent 0 46%, #0a0712 46% 54%, transparent 54%),\\nconic-gradient(from 18deg at 54% 48%, #c5445a 0 15%, #ee9a38 15% 29%, #22a99b 29% 45%, #416edc 45% 61%, #a55bd4 61% 76%, #eeac42 76% 88%, #27a897 88% 100%)\"}]")
const CUSTOM_PRESET = JSON.parse("{\"id\":\"custom\",\"zh\":\"自定义图片\",\"en\":\"Custom image\"}")
const PLUGIN_VERSION = "0.5.73"

// 以下 id 和 localStorage 键沿用旧包名前缀，改名时不要动，否则已有设置和样式节点会失配。
const STYLE_ID = 'dsh-glass-theme-style'
const ROOT_ATTR = 'data-dsh-glass'
const STATE_KEY = 'dsh-glass-theme:v2'
const LEGACY_STATE_KEY = 'dsh-glass-theme:v1'
const BG_KEY = 'dsh-glass-theme:bg:v1'
/** 存储结构版本。
 *  3 = 回复内容的「不透明度」改为占满 0.26/0.58 的新刻度（<3 按 0.31 折算一次）。
 *  4 = 玻璃参数拆成三组：每个高光方案各有一套（a/b/c）三维参数。
 *  5 = 不透明度 / 圆角也按三个高光方案分别保存（a/b/c 各 5 项）。
 *  6 = 每个方案再各加一档输入框的不透明度 / 磨砂度。
 *  7 = 移除 02 边缘折射；旧 mode b 回落为 01。
 *  8 = 回复内容不透明度取消独立设置，跟随当前方案的输入框（同一 fillK 曲线）。 */
const STATE_SCHEMA = 8
const FAB_ID = 'dsh-glass-theme-fab'
const FALLBACK_HOST_ID = 'dsh-glass-theme-fallback'
const BACKDROP_ID = 'dsh-glass-theme-backdrop'

const DEFAULTS = {
  enabled: true,
  preset: 'aurora',
  mode: 'a', // a=01 分层背滤（CSS） / c=03 菲涅尔着色器（WebGL）
  // 每个高光方案各自的一组参数（a/c 各 5 项），默认值与参考 Demo 的 METHODS 一致
  aBlur: 24, // 01 背景模糊（px）
  aSat: 165, // 01 背景饱和度（%）
  aHi: 78, // 01 高光 / 高光边（%）
  aOpacity: 50, // 01 面板填充 0 = 全透明，100 = 实心白
  aRadius: 18, // 01 圆角（px）
  cBlur: 18, // 03 毛玻璃半径（px）
  cRefract: 18, // 03 折射强度（px）
  cHi: 78, // 03 菲涅尔高光（%）
  cOpacity: 50,
  cRadius: 18,
  // 输入框单独一档，也按高光方案分别保存（不跟面板的不透明度 / 圆角混用）
  aInputOpacity: 50,
  aInputBlur: 18,
  cInputOpacity: 50,
  cInputBlur: 13,
  // 回复内容不透明度不再独立：跟随当前方案的输入框（复用 inputFillK + 同一条 fillK 曲线）。
  // 旧 msgOpacity 字段在 schema 7 升级到 8 时丢弃。磨砂度仍可单独调。
  msgBlur: 0, // px：助手正文卡的磨砂半径
}
const FILL_BASE = 50
const RADIUS_BASE = 18
// 50% → 1（原观感）；0% → 0；100% → 6.68，使 .15 × fillK 的浅色面板也撞到 1（实白）。
const FILL_CURVE = 2.74
const MODE_APPEARANCE = {
  a: { opacity: 'aOpacity', radius: 'aRadius', inputOpacity: 'aInputOpacity', inputBlur: 'aInputBlur' },
  c: { opacity: 'cOpacity', radius: 'cRadius', inputOpacity: 'cInputOpacity', inputBlur: 'cInputBlur' },
}

function fillKFor(opacity) {
  const value = Math.max(0, Math.min(100, Number(opacity) || 0))
  return Math.pow(value / FILL_BASE, FILL_CURVE)
}

// 输入框 50% 之后叠到玻璃上的纯白量；与 shader 原先的 whiteAmt 同一曲线。
function inputWhiteFor(fillK) {
  return Math.max(0, Math.min(1, (fillK - 1) / 5.68))
}

const MODE_SLIDERS = {
  a: [
    { key: 'aBlur', label: '背景模糊', min: 0, max: 40, step: 1, unit: 'px' },
    { key: 'aSat', label: '背景饱和度', min: 100, max: 220, step: 1, unit: '%' },
    { key: 'aHi', label: '高光 / 高光边', min: 0, max: 100, step: 1, unit: '%' },
  ],
  c: [
    { key: 'cBlur', label: '毛玻璃半径', min: 0, max: 32, step: 1, unit: 'px' },
    { key: 'cRefract', label: '折射强度', min: 0, max: 40, step: 1, unit: 'px' },
    { key: 'cHi', label: '菲涅尔高光', min: 0, max: 100, step: 1, unit: '%' },
  ],
}

/** 把三个方案的专属参数归一化成当前方案实际使用的数值。 */
function modeParams(state) {
  const mode = state.mode === 'c' ? 'c' : 'a'
  const clamp = (value, min, max, fallback) => Math.max(min, Math.min(max, modeNumber(value, fallback)))
  const appearance = MODE_APPEARANCE[mode]
  const opacity = clamp(state[appearance.opacity], 0, 100, DEFAULTS[appearance.opacity])
  const radius = clamp(state[appearance.radius], 0, 32, DEFAULTS[appearance.radius])
  const inputOpacity = clamp(state[appearance.inputOpacity], 0, 100, DEFAULTS[appearance.inputOpacity])
  const inputBlur = clamp(state[appearance.inputBlur], 0, 32, DEFAULTS[appearance.inputBlur])
  if (mode === 'c') {
    const hi = clamp(state.cHi, 0, 100, 78)
    return {
      mode,
      opacity,
      radius,
      inputOpacity,
      inputBlur,
      blur: clamp(state.cBlur, 0, 32, 18),
      refract: clamp(state.cRefract, 0, 40, 18),
      hi,
      sat: 165,
      glareK: hi / 78,
      rimK: hi / 78,
      disp: 0.76,
    }
  }
  const hi = clamp(state.aHi, 0, 100, 78)
  return {
    mode: 'a',
    opacity,
    radius,
    inputOpacity,
    inputBlur,
    blur: clamp(state.aBlur, 0, 40, 24),
    sat: clamp(state.aSat, 100, 220, 165),
    hi,
    glareK: hi / 78,
    rimK: hi / 78,
    disp: 0.76,
    refract: 0,
  }
}

// ---------------------------------------------------------------- 持久化

function normalizeState(parsed) {
  if (!parsed || typeof parsed !== 'object') return null
  const next = { ...DEFAULTS }
  for (const key of Object.keys(DEFAULTS)) {
    const value = parsed[key]
    if (key === 'preset') {
      if (typeof value === 'string' && (value === 'custom' || PRESETS.some((p) => p.id === value))) next.preset = value
    } else if (key === 'mode') {
      if (value === 'a' || value === 'c') next.mode = value
    } else if (key === 'enabled') {
      if (typeof value === 'boolean') next.enabled = value
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      next[key] = value
    }
  }
  return next
}

/** schema 4 及更早只有一份全局 opacity / radius；升级到 5 时复制给三个方案。 */
function withLegacyAppearance(parsed, source) {
  const next = { ...parsed }
  const rawOpacity = Number(source && source.opacity)
  const rawRadius = Number(source && source.radius)
  if (Number.isFinite(rawOpacity)) {
    const value = Math.max(0, Math.min(100, rawOpacity))
    next.aOpacity = value
    next.cOpacity = value
  }
  if (Number.isFinite(rawRadius)) {
    const value = Math.max(0, Math.min(32, rawRadius))
    next.aRadius = value
    next.cRadius = value
  }
  return next
}

/** 0.1.x / 早期 0.2.x 曾把「不透明度 100 / 磨砂 0 / 高光 0 / 描边 0 / 圆角 0」
 *  这组极端值当默认值写进 v1，结果面板被锁成纯白不透明、背景完全看不见。
 *  迁移时识别这组退化值并重置为正常默认，其余用户自定义原样保留。 */
function isDegenerateLegacyState(state) {
  return state.opacity >= 90 && state.blur <= 2 && state.glare <= 5 && state.rim <= 5 && state.radius <= 2
}

function readState() {
  try {
    const raw = window.localStorage.getItem(STATE_KEY)
    if (raw) {
      const source = JSON.parse(raw)
      const parsed = normalizeState(source)
      if (parsed) {
        const version = Number(source && source.schemaVersion) || 0
        if (version !== STATE_SCHEMA) {
          let migrated = parsed
          if (version < 5) migrated = withLegacyAppearance(migrated, source)
          writeState(migrated)
          return migrated
        }
        return parsed
      }
    }
    const legacyRaw = window.localStorage.getItem(LEGACY_STATE_KEY)
    if (legacyRaw) {
      const legacySource = JSON.parse(legacyRaw)
      const legacy = normalizeState(legacySource)
      if (legacy) {
        const migrated = isDegenerateLegacyState(legacySource) ? { ...DEFAULTS } : withLegacyAppearance(legacy, legacySource)
        writeState(migrated)
        try {
          window.localStorage.removeItem(LEGACY_STATE_KEY)
        } catch (error) {
          /* 清不掉旧 key 也不影响使用 */
        }
        return migrated
      }
    }
    return { ...DEFAULTS }
  } catch (error) {
    console.warn('[glass-theme] 读取设置失败，使用默认值', error)
    return { ...DEFAULTS }
  }
}

function writeState(state) {
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify({ ...state, schemaVersion: STATE_SCHEMA }))
    return true
  } catch (error) {
    console.warn('[glass-theme] 保存设置失败', error)
    return false
  }
}

function readCustomBg() {
  try {
    const value = window.localStorage.getItem(BG_KEY)
    if (typeof value === 'string' && value.startsWith('data:image/')) return value
  } catch (error) {
    console.warn('[glass-theme] 读取自定义背景失败', error)
  }
  return ''
}

function writeCustomBg(dataUrl) {
  try {
    if (!dataUrl) {
      window.localStorage.removeItem(BG_KEY)
      return { ok: true }
    }
    window.localStorage.setItem(BG_KEY, dataUrl)
    return { ok: true }
  } catch (error) {
    console.warn('[glass-theme] 自定义背景保存失败（可能超出浏览器存储配额）', error)
    return { ok: false, error }
  }
}

// ---------------------------------------------------------------- 背景解析

function presetById(id) {
  return PRESETS.find((preset) => preset.id === id) || PRESETS[0]
}

function customGradient(dataUrl) {
  // 背景原样输出；不再往后面叠白纱。可读性由面板/卡片的透明度负责。
  const image = `url("${dataUrl}")`
  return { light: image, dark: image }
}

function resolveBackground(state, customBg) {
  if (state.preset === 'custom' && customBg) return customGradient(customBg)
  const preset = presetById(state.preset === 'custom' ? 'aurora' : state.preset)
  const url = programBackgroundDataUrl(preset.id)
  if (!url) return { light: 'linear-gradient(180deg, #e7edf8, #dfe7f7)', dark: 'linear-gradient(180deg, #0b1223, #080d19)' }
  // 浅色 / 深色都直接用程序画出来的原图：不透明度只由界面玻璃层负责，
  // 不能再给背景叠提亮纱或暗角，否则把滑杆拉到 0 背景仍然是“洗白”的。
  const image = `url("${url}")`
  return { light: image, dark: image }
}

// ---------------------------------------------------------------- 程序背景（Canvas 2D）
//
// 三套内置背景都在本机用 Canvas 2D 画出来：不下载图片、不写 localStorage。
// 画布固定 1400 × 1114（约 1467:1167），CSS 与 WebGL 共用同一张画布。
// 浅色主题会在上面叠一层柔和的提亮纱；深色主题几乎原样使用。

const PROGRAM_W = 1400
const PROGRAM_H = 1114
const programCanvasCache = Object.create(null)
const programUrlCache = Object.create(null)

function bgBlob(x, cx, cy, rx, ry, stops) {
  x.save()
  x.translate(cx, cy)
  x.scale(rx, ry)
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 1)
  for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1])
  x.fillStyle = g
  x.beginPath()
  x.arc(0, 0, 1, 0, Math.PI * 2)
  x.fill()
  x.restore()
}

function bgDisc(x, cx, cy, r, fill) {
  x.fillStyle = fill
  x.beginPath()
  x.arc(cx, cy, r, 0, Math.PI * 2)
  x.fill()
}

function bgRng(seed) {
  let a = seed >>> 0
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function bgRgba(c, a) {
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'
}

/* 极光帘：深蓝夜空 + 七道带褶皱的极光帘幕 + 低雾与山脊。 */
function paintAurora(x, W, H) {
  let g = x.createLinearGradient(W * 0.1, 0, W * 0.9, H)
  g.addColorStop(0, '#020915')
  g.addColorStop(0.34, '#06142e')
  g.addColorStop(0.68, '#07253a')
  g.addColorStop(1, '#03101c')
  x.fillStyle = g
  x.fillRect(0, 0, W, H)

  bgBlob(x, W * 0.24, H * 0.20, W * 0.50, H * 0.36, [0, 'rgba(20,82,132,.55)', 0.52, 'rgba(17,64,113,.25)', 1, 'rgba(17,64,113,0)'])
  bgBlob(x, W * 0.88, H * 0.52, W * 0.28, H * 0.42, [0, 'rgba(82,44,154,.42)', 0.52, 'rgba(66,38,122,.18)', 1, 'rgba(66,38,122,0)'])
  bgBlob(x, W * 0.44, H * 0.98, W * 0.62, H * 0.26, [0, 'rgba(15,125,119,.38)', 0.5, 'rgba(9,80,96,.16)', 1, 'rgba(0,0,0,0)'])

  const rnd = bgRng(0x51a7a)
  x.save()
  for (let i = 0; i < 190; i++) {
    const px = rnd() * W
    const py = rnd() * H * 0.68
    const r = 0.35 + rnd() * 1.3
    x.fillStyle = 'rgba(214,236,255,' + (0.16 + rnd() * 0.52) + ')'
    x.beginPath()
    x.arc(px, py, r, 0, Math.PI * 2)
    x.fill()
  }
  for (let i = 0; i < 14; i++) {
    const px = rnd() * W
    const py = rnd() * H * 0.52
    const r = 1 + rnd() * 1.3
    bgBlob(x, px, py, r * 9, r * 9, [0, 'rgba(180,221,255,.25)', 0.5, 'rgba(160,209,255,.12)', 1, 'rgba(160,209,255,0)'])
    bgDisc(x, px, py, r, 'rgba(238,247,255,.92)')
  }
  x.restore()

  // [x fraction, width, sway, phase, frequency, tilt, rgb, peak alpha]
  const curtains = [
    [0.07, 150, 44, 0.2, 0.0062, 0.04, [64, 255, 203], 0.42],
    [0.20, 190, 64, 1.3, 0.0052, -0.07, [84, 245, 214], 0.55],
    [0.37, 160, 58, 2.5, 0.0049, 0.10, [91, 133, 255], 0.42],
    [0.55, 210, 70, 0.9, 0.0042, -0.04, [80, 239, 225], 0.46],
    [0.72, 150, 60, 3.4, 0.0056, 0.07, [178, 125, 255], 0.43],
    [0.86, 120, 48, 0.1, 0.0060, -0.02, [255, 125, 220], 0.34],
    [0.97, 170, 40, 2.1, 0.0050, 0.08, [70, 229, 255], 0.38],
  ]
  x.save()
  x.globalCompositeOperation = 'screen'
  for (const c of curtains) {
    const xf = c[0], w = c[1], amp = c[2], ph = c[3], f = c[4], tilt = c[5], col = c[6], alpha = c[7]
    const top = -70
    const bottom = H * 0.96
    const cxAt = (y) => xf * W + tilt * (y - H * 0.5) + amp * Math.sin(y * f + ph) + amp * 0.32 * Math.sin(y * f * 2.3 + ph * 1.8)
    const halfAt = (y) => w * 0.5 * (0.64 + 0.36 * Math.pow(Math.sin(y * f * 0.72 + ph + 1.1), 2))
    const body = x.createLinearGradient(0, top, 0, bottom)
    body.addColorStop(0, bgRgba(col, 0))
    body.addColorStop(0.18, bgRgba(col, alpha * 0.15))
    body.addColorStop(0.42, bgRgba(col, alpha))
    body.addColorStop(0.64, bgRgba(col, alpha * 0.62))
    body.addColorStop(0.84, bgRgba(col, alpha * 0.24))
    body.addColorStop(1, bgRgba(col, 0))

    x.beginPath()
    let first = true
    for (let y = top; y <= bottom; y += 20) {
      const cx = cxAt(y), h = halfAt(y)
      if (first) { x.moveTo(cx - h, y); first = false } else x.lineTo(cx - h, y)
    }
    for (let y = bottom; y >= top; y -= 20) x.lineTo(cxAt(y) + halfAt(y), y)
    x.closePath()
    x.fillStyle = body
    x.fill()

    for (const fold of [[-0.36, 0.18, 0.45], [0.06, 0.10, 0.62], [0.40, 0.20, 0.34]]) {
      const k = fold[0], hw = fold[1], a = fold[2]
      x.beginPath()
      first = true
      for (let y = top; y <= bottom; y += 20) {
        const cx = cxAt(y) + k * w
        const h = w * hw * (0.75 + 0.25 * Math.sin(y * 0.011 + ph))
        if (first) { x.moveTo(cx - h, y); first = false } else x.lineTo(cx - h, y)
      }
      for (let y = bottom; y >= top; y -= 20) {
        const cx = cxAt(y) + k * w
        x.lineTo(cx + w * hw * (0.75 + 0.25 * Math.sin(y * 0.011 + ph)), y)
      }
      x.closePath()
      const foldFill = x.createLinearGradient(0, top, 0, bottom)
      foldFill.addColorStop(0, bgRgba(col, 0))
      foldFill.addColorStop(0.3, bgRgba(col, alpha * a))
      foldFill.addColorStop(0.48, 'rgba(235,255,250,' + (alpha * a * 0.75) + ')')
      foldFill.addColorStop(0.68, bgRgba(col, alpha * a * 0.55))
      foldFill.addColorStop(1, bgRgba(col, 0))
      x.fillStyle = foldFill
      x.fill()
    }

    x.save()
    x.strokeStyle = body
    x.shadowColor = bgRgba(col, 0.95)
    x.shadowBlur = 30
    x.lineWidth = 2.4
    x.beginPath()
    first = true
    for (let y = top; y <= bottom; y += 18) {
      const px = cxAt(y) + halfAt(y) * 0.86
      if (first) { x.moveTo(px, y); first = false } else x.lineTo(px, y)
    }
    x.stroke()
    x.globalAlpha = 0.34
    x.shadowBlur = 46
    x.lineWidth = 7
    x.stroke()
    x.restore()
  }
  x.restore()

  const haze = x.createLinearGradient(0, H * 0.58, 0, H)
  haze.addColorStop(0, 'rgba(3,11,25,0)')
  haze.addColorStop(1, 'rgba(2,9,18,.74)')
  x.fillStyle = haze
  x.fillRect(0, H * 0.58, W, H * 0.42)

  const ridgeY = (px, base, amp, phase) => base + Math.sin(px * 0.0041 + phase) * amp + Math.sin(px * 0.011 + phase * 1.7) * amp * 0.38 + Math.sin(px * 0.021 + phase * 0.4) * amp * 0.12
  const ridge = (base, amp, phase, c1, c2) => {
    x.beginPath()
    x.moveTo(0, H)
    for (let px = 0; px <= W; px += 14) x.lineTo(px, ridgeY(px, base, amp, phase))
    x.lineTo(W, H)
    x.closePath()
    const fill = x.createLinearGradient(0, base - amp, 0, H)
    fill.addColorStop(0, c1)
    fill.addColorStop(1, c2)
    x.fillStyle = fill
    x.fill()
  }
  ridge(H * 0.865, 52, 0.7, '#0a263b', '#020913')
  ridge(H * 0.925, 38, 2.2, '#071a2e', '#01060d')
  x.strokeStyle = 'rgba(150,232,255,.18)'
  x.lineWidth = 2
  x.beginPath()
  for (let px = 0; px <= W; px += 14) {
    const py = ridgeY(px, H * 0.925, 38, 2.2)
    if (px === 0) x.moveTo(px, py); else x.lineTo(px, py)
  }
  x.stroke()
}

/* 雨夜霓虹：雨夜天际线 + 光斑、霓虹招牌、湿地倒影与斜雨丝。 */
function paintNeon(x, W, H) {
  let g = x.createLinearGradient(0, 0, W * 0.2, H)
  g.addColorStop(0, '#050416')
  g.addColorStop(0.34, '#0c0824')
  g.addColorStop(0.62, '#1a0c33')
  g.addColorStop(1, '#041424')
  x.fillStyle = g
  x.fillRect(0, 0, W, H)

  bgBlob(x, W * 0.82, H * 0.17, W * 0.58, H * 0.43, [0, 'rgba(255,52,158,.52)', 0.48, 'rgba(255,52,158,.18)', 1, 'rgba(255,52,158,0)'])
  bgBlob(x, W * 0.12, H * 0.60, W * 0.47, H * 0.39, [0, 'rgba(32,194,255,.46)', 0.5, 'rgba(32,194,255,.14)', 1, 'rgba(32,194,255,0)'])
  bgBlob(x, W * 0.60, H * 0.98, W * 0.55, H * 0.27, [0, 'rgba(255,138,48,.34)', 1, 'rgba(255,138,48,0)'])
  bgBlob(x, W * 0.97, H * 0.70, W * 0.40, H * 0.34, [0, 'rgba(147,87,255,.38)', 1, 'rgba(147,87,255,0)'])

  const rnd = bgRng(0xbeef11)
  const ground = H * 0.745
  x.save()
  for (let layer = 0; layer < 2; layer++) {
    let bx = -40
    while (bx < W + 20) {
      const bw = 44 + rnd() * (layer ? 118 : 80)
      const bh = 48 + rnd() * (layer ? 210 : 120) + layer * 20
      x.fillStyle = layer ? 'rgba(4,5,18,.86)' : 'rgba(10,9,34,.62)'
      x.fillRect(bx, ground - bh, bw, bh + 30)
      if (rnd() > 0.5) x.fillRect(bx + bw * 0.3, ground - bh - 22, 3, 22)
      if (layer) {
        const n = 4 + Math.floor(rnd() * 9)
        for (let i = 0; i < n; i++) {
          const wx = bx + 8 + rnd() * (bw - 16)
          const wy = ground - bh + 12 + rnd() * (bh - 24)
          x.fillStyle = rnd() > 0.55 ? 'rgba(255,204,124,.72)' : 'rgba(84,222,255,.62)'
          x.fillRect(wx, wy, 3 + rnd() * 4, 3 + rnd() * 5)
        }
      }
      bx += bw + 5 + rnd() * 24
    }
  }
  x.restore()

  x.save()
  x.globalCompositeOperation = 'screen'
  const reflectionCols = [[255, 78, 177], [58, 223, 255], [255, 181, 94], [157, 108, 255]]
  for (let i = 0; i < 22; i++) {
    const rx = rnd() * W
    const rw = 4 + rnd() * 16
    const rh = 40 + rnd() * 180
    const col = reflectionCols[i % 4]
    bgBlob(x, rx, H * (0.79 + rnd() * 0.15), rw, rh, [0, bgRgba(col, 0.34), 0.5, bgRgba(col, 0.18), 1, bgRgba(col, 0)])
  }
  x.restore()

  const roundPath = (rx, ry, rw, rh, rad) => {
    const r = Math.min(rad, rw / 2, rh / 2)
    x.beginPath()
    x.moveTo(rx + r, ry)
    x.lineTo(rx + rw - r, ry)
    x.arcTo(rx + rw, ry, rx + rw, ry + r, r)
    x.lineTo(rx + rw, ry + rh - r)
    x.arcTo(rx + rw, ry + rh, rx + rw - r, ry + rh, r)
    x.lineTo(rx + r, ry + rh)
    x.arcTo(rx, ry + rh, rx, ry + rh - r, r)
    x.lineTo(rx, ry + r)
    x.arcTo(rx, ry, rx + r, ry, r)
    x.closePath()
  }
  const drawGlow = (color, width, blur, alpha, draw) => {
    x.save()
    x.globalCompositeOperation = 'screen'
    x.globalAlpha = alpha
    x.strokeStyle = color
    x.lineWidth = width
    x.lineCap = 'round'
    x.lineJoin = 'round'
    x.shadowColor = color
    x.shadowBlur = blur
    draw()
    x.stroke()
    x.restore()
  }
  const glowLine = (pts, color, width, blur, alpha) => drawGlow(color, width, blur, alpha, () => {
    x.beginPath()
    x.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1])
  })
  const glowCircle = (cx, cy, r, color, width, blur, alpha) => drawGlow(color, width, blur, alpha, () => {
    x.beginPath()
    x.arc(cx, cy, r, 0, Math.PI * 2)
  })
  const glowRoundRect = (rx, ry, rw, rh, rad, color, width, blur, alpha) => drawGlow(color, width, blur, alpha, () => {
    roundPath(rx, ry, rw, rh, rad)
  })

  glowCircle(W * 0.165, H * 0.325, 96, '#ff4fb5', 10, 42, 0.92)
  glowCircle(W * 0.165, H * 0.325, 68, '#ffc4e4', 2.4, 13, 0.85)
  glowCircle(W * 0.165, H * 0.325, 22, '#ffd9f0', 3, 16, 0.65)
  for (const tick of [[0, -124], [0, 124], [-126, 0], [126, 0]]) {
    const tx = W * 0.165 + tick[0] * 0.92, ty = H * 0.325 + tick[1] * 0.92
    glowLine([[tx - 6, ty], [tx + 6, ty]], '#73eeff', 3.2, 15, 0.65)
  }

  const sx = W * 0.755, sy = H * 0.17, sw = W * 0.135, sh = H * 0.36
  glowRoundRect(sx, sy, sw, sh, 28, '#48e8ff', 7.5, 38, 0.92)
  glowRoundRect(sx + 18, sy + 18, sw - 36, sh - 36, 18, 'rgba(132,242,255,.56)', 1.6, 5, 0.64)
  for (let i = 0; i < 4; i++) {
    const yy = sy + 56 + i * 58
    glowLine([[sx + 36, yy], [sx + sw * 0.56, yy]], i === 1 ? '#ffb75f' : '#7af2ff', 5, 22, 0.78)
    glowLine([[sx + sw - 42, yy], [sx + sw - 42, yy + 30]], i === 2 ? '#ff78c7' : '#62ecff', 5, 22, 0.75)
  }
  glowCircle(sx + sw * 0.5, sy + sh - 60, 17, '#ffd39c', 4, 20, 0.82)

  glowLine([[W * 0.39, H * 0.115], [W * 0.58, H * 0.115]], '#ffbe6f', 4.5, 24, 0.72)
  glowLine([[W * 0.415, H * 0.115 + 13], [W * 0.455, H * 0.115 + 13]], '#ff9a58', 2.4, 10, 0.6)
  glowLine([[W * 0.47, H * 0.115 + 13], [W * 0.55, H * 0.115 + 13]], '#ffdca5', 2.4, 10, 0.5)

  x.save()
  x.globalCompositeOperation = 'screen'
  const bokeh = [
    [0.925, 0.105, 74, [255, 100, 190]], [0.055, 0.14, 44, [116, 134, 255]], [0.33, 0.075, 26, [72, 225, 255]],
    [0.88, 0.44, 48, [255, 193, 106]], [0.12, 0.56, 27, [75, 236, 255]], [0.48, 0.88, 34, [255, 156, 89]],
    [0.69, 0.90, 22, [255, 105, 200]], [0.965, 0.82, 58, [168, 112, 255]], [0.38, 0.20, 20, [255, 114, 204]],
    [0.045, 0.365, 18, [255, 192, 112]], [0.22, 0.91, 16, [93, 219, 255]],
  ]
  for (const b of bokeh) {
    const bx = W * b[0], by = H * b[1], br = b[2], col = b[3]
    bgBlob(x, bx, by, br * 1.3, br * 1.3, [0, bgRgba(col, 0.28), 0.68, bgRgba(col, 0.18), 0.86, bgRgba(col, 0.32), 0.95, bgRgba(col, 0.13), 1, bgRgba(col, 0)])
    x.strokeStyle = bgRgba(col, 0.3)
    x.lineWidth = 2
    x.beginPath()
    x.arc(bx, by, br * 0.82, 0, Math.PI * 2)
    x.stroke()
  }
  x.restore()

  x.save()
  for (let i = 0; i < 150; i++) {
    const px = rnd() * W, py = rnd() * H * 0.88, len = 24 + rnd() * 74, slant = len * 0.28
    x.strokeStyle = 'rgba(214,235,255,' + (0.05 + rnd() * 0.16) + ')'
    x.lineWidth = 0.7 + rnd() * 1.3
    x.beginPath()
    x.moveTo(px, py)
    x.lineTo(px - slant, py + len)
    x.stroke()
  }
  x.restore()

  const foot = x.createLinearGradient(0, H * 0.78, 0, H)
  foot.addColorStop(0, 'rgba(3,5,19,0)')
  foot.addColorStop(0.62, 'rgba(4,7,24,.35)')
  foot.addColorStop(1, 'rgba(2,5,17,.82)')
  x.fillStyle = foot
  x.fillRect(0, H * 0.78, W, H * 0.22)
}

/* 彩色玻璃窗：70 块不规则三角形玻璃 + 深色铅条 + 中央暗池（托住文字）。 */
function paintStainedGlass(x, W, H) {
  x.fillStyle = '#07050d'
  x.fillRect(0, 0, W, H)
  const palette = [
    ['#ff8ca3', '#c0385b', '#5f1029'],
    ['#ffd078', '#cc7e27', '#70390a'],
    ['#68e1ca', '#139585', '#074844'],
    ['#7fa6ff', '#3664d1', '#10296b'],
    ['#cf8dff', '#7e43bb', '#421766'],
    ['#7ed6ff', '#2193bd', '#0d425e'],
    ['#ff8cc2', '#bf4a87', '#6d1e47'],
    ['#ede075', '#9a9029', '#565211'],
    ['#69d8cf', '#1f9a9c', '#0a4d5a'],
  ]
  const xs = [0, 0.105, 0.235, 0.36, 0.515, 0.66, 0.81, 1].map((v) => v * W)
  const ys = [0, 0.17, 0.34, 0.54, 0.755, 1].map((v) => v * H)
  const tri = (a, b, c, pal, lw) => {
    const gx = (a[0] + b[0] + c[0]) / 3, gy = (a[1] + b[1] + c[1]) / 3
    const rad = Math.max(Math.hypot(a[0] - gx, a[1] - gy), Math.hypot(b[0] - gx, b[1] - gy), Math.hypot(c[0] - gx, c[1] - gy))
    const fill = x.createRadialGradient(gx, gy - rad * 0.18, rad * 0.04, gx, gy, rad * 0.98)
    fill.addColorStop(0, pal[0])
    fill.addColorStop(0.46, pal[1])
    fill.addColorStop(1, pal[2])
    x.beginPath()
    x.moveTo(a[0], a[1])
    x.lineTo(b[0], b[1])
    x.lineTo(c[0], c[1])
    x.closePath()
    x.fillStyle = fill
    x.fill()

    x.save()
    x.clip()
    const glint = x.createLinearGradient(a[0], a[1], b[0], b[1])
    glint.addColorStop(0, 'rgba(255,255,255,.16)')
    glint.addColorStop(0.5, 'rgba(255,255,255,.035)')
    glint.addColorStop(1, 'rgba(255,255,255,0)')
    x.strokeStyle = glint
    x.lineWidth = Math.min(18, lw * 1.4)
    x.beginPath()
    x.moveTo(a[0], a[1])
    x.lineTo(b[0], b[1])
    x.stroke()
    x.restore()

    x.lineJoin = 'round'
    x.strokeStyle = '#090611'
    x.lineWidth = lw
    x.stroke()
  }

  for (let r = 0; r < ys.length - 1; r++) {
    for (let c = 0; c < xs.length - 1; c++) {
      const x0 = xs[c], x1 = xs[c + 1], y0 = ys[r], y1 = ys[r + 1]
      const tl = [x0, y0], tr = [x1, y0], br = [x1, y1], bl = [x0, y1]
      const lw = 13 + ((r + c) % 3) * 1.6
      const pA = palette[(r * 5 + c * 3 + ((r * c) % 3)) % palette.length]
      const pB = palette[(r * 5 + c * 3 + 4 + ((r * c) % 3)) % palette.length]
      if ((r + c) % 2 === 0) {
        tri(tl, tr, br, pA, lw)
        tri(tl, br, bl, pB, lw)
      } else {
        tri(tl, tr, bl, pA, lw)
        tri(tr, br, bl, pB, lw)
      }
    }
  }

  x.save()
  x.globalCompositeOperation = 'screen'
  const shaft = x.createLinearGradient(W * 0.34, 0, W * 0.64, H)
  shaft.addColorStop(0, 'rgba(255,240,205,0)')
  shaft.addColorStop(0.42, 'rgba(255,240,205,.11)')
  shaft.addColorStop(0.58, 'rgba(255,240,205,.05)')
  shaft.addColorStop(1, 'rgba(255,240,205,0)')
  x.fillStyle = shaft
  x.fillRect(0, 0, W, H)
  x.restore()

  const pool = x.createRadialGradient(W * 0.5, H * 0.42, W * 0.04, W * 0.5, H * 0.42, W * 0.56)
  pool.addColorStop(0, 'rgba(5,6,18,.56)')
  pool.addColorStop(0.55, 'rgba(5,6,18,.34)')
  pool.addColorStop(1, 'rgba(5,6,18,0)')
  x.fillStyle = pool
  x.fillRect(0, 0, W, H)

  x.strokeStyle = '#07050d'
  x.lineWidth = 22
  x.strokeRect(0, 0, W, H)
}

function programCanvas(presetId) {
  const id = presetId === 'neon' || presetId === 'stainedglass' ? presetId : 'aurora'
  if (programCanvasCache[id]) return programCanvasCache[id]
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = PROGRAM_W
  canvas.height = PROGRAM_H
  // 测试 / 非浏览器环境可能只提供了极简的 <canvas> 替身；没有 2D 上下文时
  // 退回纯渐变底，不影响主题其余部分。
  const x = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null
  if (!x) return null
  if (id === 'neon') paintNeon(x, PROGRAM_W, PROGRAM_H)
  else if (id === 'stainedglass') paintStainedGlass(x, PROGRAM_W, PROGRAM_H)
  else paintAurora(x, PROGRAM_W, PROGRAM_H)
  programCanvasCache[id] = canvas
  return canvas
}

function programBackgroundDataUrl(presetId) {
  const id = presetId === 'neon' || presetId === 'stainedglass' ? presetId : 'aurora'
  if (programUrlCache[id]) return programUrlCache[id]
  const canvas = programCanvas(id)
  if (!canvas) return ''
  const url = canvas.toDataURL('image/jpeg', 0.88)
  programUrlCache[id] = url
  return url
}

// ---------------------------------------------------------------- 主题注入

function getStyleEl() {
  return document.getElementById(STYLE_ID)
}

function injectStyle() {
  const existing = getStyleEl()
  if (existing) {
    // 插件热更新 / 重载时，页面里可能已经留着上一版组件的 <style>。
    // 只复用 id 不刷新内容会让旧 CSS 永远盖住新版本（哪怕新脚本已经加载）。
    if (existing.textContent !== THEME_CSS) existing.textContent = THEME_CSS
    return
  }
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = THEME_CSS
  document.head.appendChild(style)
}

function removeStyle() {
  const style = getStyleEl()
  if (style) style.remove()
}

/** 皮肤中心切皮肤时会把 background-* 写进 body 的内联 style，内联样式优先级
 *  高于我们的样式表，会把渐变背景永久顶掉（背景没了，磨砂/高光/色板就都失效）。
 *  我们启用期间由我们接管 body 背景，所以每次生效时清掉这组内联残留。 */
function clearBodyBackground() {
  const body = typeof document !== 'undefined' ? document.body : null
  const style = body && body.style
  if (!style || typeof style.removeProperty !== 'function') return
  try {
    style.removeProperty('background-image')
    style.removeProperty('background-color')
  } catch (error) {
    /* 只影响背景接管，不影响主题本身；静默降级 */
  }
}

function applyVars(state, customBg) {
  const root = document.documentElement
  const params = modeParams(state)
  clearBodyBackground()
  const bg = resolveBackground(state, customBg)
  // 0% = 完全透明；50% = 原观感（fill-k = 1）；100% = fill-k 6.68，让 .15 的浅色面板也撞到 1（实白）。
  const fillK = fillKFor(params.opacity)
  const inputFillK = fillKFor(params.inputOpacity)
  root.style.setProperty('--gt-fill-k', String(fillK))
  root.style.setProperty('--gt-blur', `${params.blur}px`)
  root.style.setProperty('--gt-sat', `${params.sat}%`)
  root.style.setProperty('--gt-glare-k', String(params.glareK))
  root.style.setProperty('--gt-rim-k', String(params.rimK))
  root.style.setProperty('--gt-radius-k', String(Math.max(0, params.radius) / RADIUS_BASE))
  // 输入框的填充与磨砂单独走两个变量，不与面板的 fill-k / blur 混用。
  root.style.setProperty('--gt-input-fill-k', String(inputFillK))
  root.style.setProperty('--gt-input-blur', `${params.inputBlur}px`)
  // 03 的输入框白色由卡片 DOM 背景承担：WebGL canvas 在根层 z-index:-1，白色画在 canvas 里会被滚动正文盖穿。
  root.style.setProperty('--gt-input-white', String(inputWhiteFor(inputFillK)))
  // 回复内容的不透明度与输入框一致：同一滑杆值、同一条 fillK 曲线，仅磨砂度独立。
  root.style.setProperty('--gt-msg-fill-k', String(inputFillK))
  root.style.setProperty('--gt-msg-blur', `${Math.max(0, state.msgBlur)}px`)
  root.style.setProperty('--gt-bg-light', bg.light)
  root.style.setProperty('--gt-bg-dark', bg.dark)
  root.setAttribute(ROOT_ATTR, '')
  root.setAttribute('data-gt-mode', state.mode === 'c' ? 'c' : 'a')
  activeModeState = state
  activeModeCustomBg = customBg || ''
}

function removeVars() {
  const root = document.documentElement
  for (const prop of [
    '--gt-fill-k',
    '--gt-blur',
    '--gt-sat',
    '--gt-glare-k',
    '--gt-rim-k',
    '--gt-radius-k',
    '--gt-input-fill-k',
    '--gt-input-blur',
    '--gt-input-white',
    '--gt-msg-fill-k',
    '--gt-msg-blur',
    '--gt-bg-light',
    '--gt-bg-dark',
  ]) {
    root.style.removeProperty(prop)
  }
  root.removeAttribute(ROOT_ATTR)
  root.removeAttribute('data-gt-mode')
  root.removeAttribute('data-gt-webgl')
  activeModeState = null
  activeModeCustomBg = ''
}

// ---------------------------------------------------------------- 语义锚点
//
// 宿主样式用的是 CSS-module 带哈希的类名（.mP3x-q_frame / .xMeOpW_root …），
// 皮肤中心另外在运行时往 DOM 上打 data-dsh-surface / data-dsh-part 这种
// “这是哪块界面”的语义属性，皮肤/主题的样式按语义属性写就不会被哈希改名搞坏。
// 但这些属性是皮肤中心自己打的：不装、或没启用皮肤中心时，DOM 上根本没有。
// 于是所有 [data-dsh-surface=…] 规则全部落空，只剩 --dsw-alias-* token 那部分
// 生效 —— 表现就是“只有不透明度能调，背景/磨砂/高光/圆角都不动”。
// 这里自带一套同类锚点，规则与皮肤中心的 SEMANTIC_RULES 兼容。
const SEMANTIC_RULES = [
  ['[data-slot="root"]', 'data-dsh-surface', 'root'],
  ['[data-slot="sidebar"]', 'data-dsh-surface', 'sidebar'],
  ['[data-slot="conversation"], [class*="centerCol"]', 'data-dsh-surface', 'conversation'],
  ['[data-slot="conversation.session.header"]', 'data-dsh-surface', 'session-header'],
  ['[data-slot="conversation.composer"]', 'data-dsh-surface', 'composer'],
  ['[data-slot="details"], [data-rightbar-col]', 'data-dsh-surface', 'details'],
  ['[data-shell-overlay], [data-slot="shell.overlay"]', 'data-dsh-surface', 'overlay'],
  ['[role="dialog"]:has([data-slot="settings.section"])', 'data-dsh-surface', 'settings'],
  ['[data-chat-flow-kind]', 'data-dsh-part', 'message-row'],
  ['[data-streaming]', 'data-dsh-part', 'message-body'],
  ['[data-conversation-scroll]', 'data-dsh-part', 'scrollport'],
  ['textarea[data-phase], [data-composer-input]', 'data-dsh-part', 'composer-input'],
  ['[data-decoration="chip"]', 'data-dsh-part', 'composer-chip'],
  ['[data-queue-dock]', 'data-dsh-part', 'queue-dock'],
  ['[data-turn-tail]', 'data-dsh-part', 'turn-tail'],
  ['[data-side]', 'data-dsh-part', 'resize-handle'],
]

const OBSERVED_ANCHORS = [
  'data-slot',
  'data-rightbar-col',
  'data-ds-dark-theme',
  'data-streaming',
  'data-chat-flow-kind',
  'data-composer-input',
  'data-conversation-scroll',
  'data-turn-tail',
  'data-queue-dock',
  'data-side',
  'data-shell-overlay',
]

let semanticObserver = null
let semanticFrame = 0

function stampSemantics() {
  if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return
  for (const [selector, name, value] of SEMANTIC_RULES) {
    let nodes
    try {
      nodes = document.querySelectorAll(selector)
    } catch (error) {
      continue // 选择器不被支持（老内核 / :has 缺失）时跳过这一条
    }
    if (!nodes) continue
    for (const el of nodes) {
      if (el.getAttribute(name) !== value) el.setAttribute(name, value)
    }
  }
  if (activeModeState) scheduleModeEffects()
}

function scheduleStamp() {
  if (semanticFrame) return
  const run = () => {
    semanticFrame = 0
    stampSemantics()
  }
  if (typeof requestAnimationFrame === 'function') {
    semanticFrame = requestAnimationFrame(run)
  } else {
    semanticFrame = setTimeout(run, 16)
  }
}

function startSemanticAdapter() {
  stampSemantics()
  if (semanticObserver || typeof MutationObserver !== 'function') return
  const root = typeof document !== 'undefined' ? document.documentElement : null
  if (!root) return
  semanticObserver = new MutationObserver(scheduleStamp)
  semanticObserver.observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: OBSERVED_ANCHORS,
  })
}

function stopSemanticAdapter() {
  if (semanticObserver) {
    semanticObserver.disconnect()
    semanticObserver = null
  }
  if (semanticFrame) {
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(semanticFrame)
    else clearTimeout(semanticFrame)
    semanticFrame = 0
  }
}

/** 全量生效：注入样式 + 写入变量 + 打语义锚点。 */
function mountTheme(state, customBg) {
  if (!state.enabled) {
    unmountTheme()
    return
  }
  injectStyle()
  applyVars(state, customBg)
  ensureBackdrop()
  startSemanticAdapter()
  scheduleModeEffects()
}

function unmountTheme() {
  stopModeEffects()
  removeBackdrop()
  stopSemanticAdapter()
  removeStyle()
  removeVars()
}

/**
 * 背板装饰层：position:fixed 的纯装饰 div，画渐变/自定义背景图。
 * 为什么不用 body 背景：宿主把白色写在 body 上、皮肤中心切皮肤时还会往 body
 * 内联写背景，而且部分布局下 body 背景不铺满画布 —— 三层原因叠在一起，
 * 只靠 body 背景必然出现「面板透明了、背后还是白的」。独立图层不依赖任何
 * 宿主状态，和皮肤中心 contributes.backgroundMedia 是同一个思路。
 */
function ensureBackdrop() {
  if (typeof document === 'undefined' || !document.body) return
  if (document.getElementById(BACKDROP_ID)) return
  const layer = document.createElement('div')
  layer.id = BACKDROP_ID
  layer.setAttribute('aria-hidden', 'true')
  document.body.appendChild(layer)
}

function removeBackdrop() {
  if (typeof document === 'undefined') return
  const layer = document.getElementById(BACKDROP_ID)
  if (layer) layer.remove()
}

// ---------------------------------------------------------------- 高光方案（01 / 03）
//
// 01 只用 CSS（theme.source.css 里的 data-gt-mode="a"）。
// 03 用一块 fixed 的全屏 WebGL 画布重画背景 + 四周玻璃面；失败时去掉 data-gt-webgl，
//    旧主题（CSS）继续生效。

let activeModeState = null
let activeModeCustomBg = ''
let modeFrame = 0
let modeResizeBound = false
let modeGL = null
let modeGLFailed = false

function modeNumber(value, fallback) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function findVisibleTarget(selectors) {
  for (const selector of selectors) {
    let nodes
    try {
      nodes = document.querySelectorAll(selector)
    } catch (error) {
      continue
    }
    for (const el of nodes) {
      const rect = el.getBoundingClientRect()
      if (rect.width >= 8 && rect.height >= 8) return el
    }
  }
  return null
}

function collectModeTargets() {
  if (typeof document === 'undefined' || !document.body) return []
  const specs = [
    { key: 'sidebar', selectors: ['[class*="sidebarCol"]'] },
    { key: 'center', selectors: ['[class*="centerCol"]'] },
    { key: 'rightbar', selectors: ['[data-rightbar-col]', '[class*="rightbarCol"]'] },
    { key: 'composer', selectors: ['[data-composer-card]', '[data-slot="conversation.composer"]:not(:has([data-composer-card]))'] },
  ]
  const out = []
  for (const spec of specs) {
    const el = findVisibleTarget(spec.selectors)
    if (el) out.push({ key: spec.key, el })
  }
  return out
}

function measureTarget(target, state) {
  const rect = target.el.getBoundingClientRect()
  const w = rect.width
  const h = rect.height
  const radiusRaw = typeof getComputedStyle === 'function' ? parseFloat(getComputedStyle(target.el).borderTopLeftRadius) : 0
  const radius = Math.max(0, Math.min(Number.isFinite(radiusRaw) ? radiusRaw : 0, Math.min(w, h) / 2))
  const composer = target.key === 'composer'
  const bevel = composer
    ? Math.max(8, Math.min(40, Math.min(w, h) * 0.2))
    : Math.max(10, Math.min(56, Math.min(w, h) * 0.05))
  // 02 / 03 的折射强度直接按 px 使用。不要按 bevel 截断：0.5.2 的
  // min(refract, bevel*1.2) 会让侧栏从 16.8px 起、输入框从 24px 起就不再增长，
  // 看起来就是“滑杆拖了没反应”。边缘宽度 bevel 仍只控制柔化范围，位移量原样传给
  // feDisplacementMap / shader。
  const params = modeParams(state)
  const refract = Math.max(0, params.refract)
  return { key: target.key, el: target.el, rect, radius, bevel, refract }
}

const MODE_GL_VERT = [
  'attribute vec2 a_pos;',
  'void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }',
].join('\n')

const MODE_GL_FRAG = `
precision highp float;

uniform sampler2D u_bg;
uniform vec2 u_res;
uniform float u_scale;
uniform vec4 u_sh0;
uniform vec4 u_sh1;
uniform vec4 u_sh2;
uniform vec4 u_sh3;
uniform vec4 u_p0; // radius, bevel, refract(px), kind
uniform vec4 u_p1;
uniform vec4 u_p2;
uniform vec4 u_p3;
uniform float u_blur;
uniform float u_hi;
uniform float u_fill;
uniform float u_inputBlur;
uniform float u_inputFill;
uniform vec2 u_uvScale;

float sdRoundBox(vec2 p, vec2 c, vec2 hs, float r) {
  vec2 q = abs(p - c) - (hs - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec2 sdfNormal(vec2 p, vec2 c, vec2 hs, float r) {
  float e = 0.75;
  float dx = sdRoundBox(p + vec2(e, 0.0), c, hs, r) - sdRoundBox(p - vec2(e, 0.0), c, hs, r);
  float dy = sdRoundBox(p + vec2(0.0, e), c, hs, r) - sdRoundBox(p - vec2(0.0, e), c, hs, r);
  vec2 n = vec2(dx, dy);
  return n / (length(n) + 1e-5);
}

vec3 saturateColor(vec3 c, float s) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return mix(vec3(l), c, s);
}

vec3 bgAt(vec2 uv) {
  vec2 q = clamp((uv - 0.5) * u_uvScale + 0.5, vec2(0.001), vec2(0.999));
  // 原图直出：不再在浅色模式下覆提亮纱，背景透明度只由玻璃层决定。
  return texture2D(u_bg, q).rgb;
}

vec3 blurBg(vec2 uv, float radius) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 20; i++) {
    float fi = float(i);
    float ang = fi * 2.39996323 + 0.35;
    float rr = sqrt((fi + 0.5) / 20.0) * radius;
    vec2 off = vec2(cos(ang), sin(ang)) * rr / u_res;
    acc += bgAt(clamp(uv + off, vec2(0.002), vec2(0.998)));
  }
  return acc / 20.0;
}

// kind = 0: big glass pane; kind = 1: composer sheet
vec3 glassColor(vec2 uv, vec2 p, vec4 g, vec4 pm, float kind) {
  vec2 c = g.xy;
  vec2 hs = g.zw;
  float d = sdRoundBox(p, c, hs, pm.x);
  vec2 n = sdfNormal(p, c, hs, pm.x);
  float bevel = max(pm.y, 1.0);
  float refract = pm.z;

  float t = 1.0 - smoothstep(0.0, bevel, -d);
  t = pow(t, 1.35);
  vec2 uvRef = uv + (n * refract * t * ((kind < 0.5) ? 1.0 : 1.6)) / u_res;
  float useBlur = (kind < 0.5) ? u_blur : u_inputBlur;
  vec3 trans = blurBg(uvRef, useBlur);
  trans = saturateColor(trans, (kind < 0.5) ? 1.62 : 1.54);
  float useFill = (kind < 0.5) ? u_fill : u_inputFill;
  trans = mix(trans, vec3(0.985, 0.985, 1.0), clamp(useFill, 0.0, 1.0) * ((kind < 0.5) ? 0.045 : 0.065));

  float yn = (p.y - c.y) / hs.y;
  trans *= mix(1.0, 0.965, smoothstep(0.0, 1.0, yn));
  vec3 col = trans;

  float hiK = u_hi * ((kind < 0.5) ? 1.0 : 0.9);
  float nl = max(dot(n, normalize(vec2(-0.55, -0.835))), 0.0);
  float nb = max(dot(n, normalize(vec2(0.5, 0.866))), 0.0);

  float rim = pow(t, 1.4);
  col += vec3(1.0, 0.985, 0.97) * rim * (0.18 + 0.82 * pow(nl, 1.5)) * 0.30 * hiK;
  col += vec3(0.56, 0.93, 1.0) * pow(rim, 1.6) * nb * 0.22 * hiK;

  float ring = exp(-pow((-d - 2.4) / 1.05, 2.0));
  col += vec3(1.0, 0.99, 0.975) * ring * (0.10 + 0.90 * nl * nl) * 0.72 * hiK;

  vec2 rel = (p - c) / hs;
  float topBand = exp(-pow((rel.y + 0.93) / 0.075, 2.0)) * (1.0 - smoothstep(0.18, 0.9, abs(rel.x + 0.38)));
  topBand *= (kind < 0.5) ? 0.20 : 0.13;
  col += vec3(1.0, 1.0, 1.0) * topBand * hiK;

  float leftSheen = exp(-pow((rel.x + 0.955) / 0.05, 2.0)) * (1.0 - smoothstep(0.25, 0.9, abs(rel.y + 0.25)));
  col += vec3(1.0, 0.995, 0.985) * leftSheen * 0.14 * hiK;
  return col;
}

void applyShape(inout vec3 col, vec2 p, vec2 uv, vec4 g, vec4 pm) {
  if (g.z <= 0.0 || g.w <= 0.0) return;
  float kind = pm.w;
  float useFill = (kind < 0.5) ? u_fill : u_inputFill;
  float shadowDepth = (kind < 0.5) ? 14.0 : 7.0;
  float shadowSpread = (kind < 0.5) ? 52.0 : 26.0;
  float shadowDark = (kind < 0.5) ? 0.85 : 0.94;
  // opacity → fill-k：0 = 不进玻璃（原背景），1 = 完整玻璃（默认 50%），
  // 6.68 = 白色覆盖（100%）。面板的 whiteAmt 仍与 --gt-fill-k 同一曲线；
  // 输入框的白色改由 --gt-input-white + 卡片 DOM 背景承担，避免被滚动正文盖穿。
  float glassAmt = clamp(useFill, 0.0, 1.0);
  float whiteAmt = (kind < 0.5) ? clamp((useFill - 1.0) / 5.68, 0.0, 1.0) : 0.0;
  float dSh = sdRoundBox(p - vec2(0.0, shadowDepth), g.xy, g.zw, pm.x);
  col *= mix(1.0, shadowDark, (1.0 - smoothstep(0.0, shadowSpread, dSh)) * glassAmt);
  float d = sdRoundBox(p, g.xy, g.zw, pm.x);
  if (d < 1.5) {
    vec3 gc = glassColor(uv, p, g, pm, kind);
    float edgeA = (kind < 0.5) ? smoothstep(-0.9, 1.1, d) : smoothstep(-0.8, 1.0, d);
    float inside = 1.0 - edgeA;
    col = mix(col, gc, inside * glassAmt);
    col = mix(col, vec3(1.0), inside * whiteAmt);
  }
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_res.y * u_scale - gl_FragCoord.y) / u_scale;
  vec2 uv = p / u_res;
  vec3 col = bgAt(uv);
  applyShape(col, p, uv, u_sh0, u_p0);
  applyShape(col, p, uv, u_sh1, u_p1);
  applyShape(col, p, uv, u_sh2, u_p2);
  applyShape(col, p, uv, u_sh3, u_p3);
  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  col += dither / 255.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`

function initModeGL() {
  const canvas = document.createElement('canvas')
  canvas.id = 'dsh-glass-theme-webgl'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.appendChild(canvas)
  const attrs = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }
  const gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs)
  if (!gl) {
    canvas.remove()
    throw new Error('WebGL 不可用')
  }
  const compile = (type, source) => {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(shader))
    return shader
  }
  try {
    const vs = compile(gl.VERTEX_SHADER, MODE_GL_VERT)
    const fs = compile(gl.FRAGMENT_SHADER, MODE_GL_FRAG)
    const program = gl.createProgram()
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const U = {}
    for (const name of [
      'u_bg', 'u_res', 'u_scale', 'u_sh0', 'u_sh1', 'u_sh2', 'u_sh3',
      'u_p0', 'u_p1', 'u_p2', 'u_p3', 'u_blur', 'u_hi', 'u_fill', 'u_inputBlur', 'u_inputFill', 'u_uvScale',
    ]) U[name] = gl.getUniformLocation(program, name)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const pos = gl.getAttribLocation(program, 'a_pos')
    gl.enableVertexAttribArray(pos)
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    gl.disable(gl.CULL_FACE)
    return { canvas, gl, program, U, buffer, texture, pos, texPreset: '', sig: '' }
  } catch (error) {
    canvas.remove()
    throw error
  }
}

function destroyModeGL() {
  if (modeGL) {
    try {
      modeGL.canvas.remove()
    } catch (error) {
      /* ignore */
    }
    modeGL = null
  }
  if (typeof document !== 'undefined' && document.documentElement) document.documentElement.removeAttribute('data-gt-webgl')
}

function applyGLMode(state) {
  const params = modeParams(state)
  const targets = collectModeTargets().map((target) => measureTarget(target, state))
  if (!targets.length) {
    destroyModeGL()
    return
  }
  if (!modeGL) modeGL = initModeGL()
  const runtime = modeGL
  const gl = runtime.gl
  const W = Math.max(1, window.innerWidth)
  const H = Math.max(1, window.innerHeight)
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const cw = Math.max(1, Math.round(W * dpr))
  const ch = Math.max(1, Math.round(H * dpr))
  const presetKey = state.preset === 'custom' ? 'aurora' : (presetById(state.preset).id || 'aurora')
  const sig = JSON.stringify([
    W, H, dpr, params.blur, params.refract, params.hi, params.opacity, params.inputBlur, params.inputOpacity, presetKey,
    targets.map((m) => [
      m.key, Math.round(m.rect.left * 10), Math.round(m.rect.top * 10),
      Math.round(m.rect.width * 10), Math.round(m.rect.height * 10), Math.round(m.radius * 10),
    ]),
  ])
  if (runtime.sig === sig) return

  if (runtime.canvas.width !== cw || runtime.canvas.height !== ch) {
    runtime.canvas.width = cw
    runtime.canvas.height = ch
  }
  gl.viewport(0, 0, cw, ch)
  gl.useProgram(runtime.program)
  gl.bindBuffer(gl.ARRAY_BUFFER, runtime.buffer)
  gl.enableVertexAttribArray(runtime.pos)
  gl.vertexAttribPointer(runtime.pos, 2, gl.FLOAT, false, 0, 0)

  const bg = programCanvas(presetKey)
  if (!bg) throw new Error('程序背景不可用')
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, runtime.texture)
  if (runtime.texPreset !== presetKey) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bg)
    runtime.texPreset = presetKey
  }

  const U = runtime.U
  gl.uniform1i(U.u_bg, 0)
  gl.uniform2f(U.u_res, W, H)
  gl.uniform1f(U.u_scale, cw / W)
  gl.uniform1f(U.u_blur, params.blur)
  gl.uniform1f(U.u_hi, params.hi / 100)
  gl.uniform1f(U.u_fill, fillKFor(params.opacity))
  gl.uniform1f(U.u_inputBlur, params.inputBlur)
  gl.uniform1f(U.u_inputFill, fillKFor(params.inputOpacity))
  const viewAspect = W / H
  const imageAspect = PROGRAM_W / PROGRAM_H
  gl.uniform2f(U.u_uvScale, viewAspect > imageAspect ? 1 : viewAspect / imageAspect, viewAspect > imageAspect ? imageAspect / viewAspect : 1)
  for (let i = 0; i < 4; i++) {
    const m = targets[i]
    const g = m || { rect: { left: 0, top: 0, width: 0, height: 0 }, radius: 0, bevel: 0, refract: 0, key: '' }
    gl.uniform4f(U['u_sh' + i], g.rect.left + g.rect.width / 2, g.rect.top + g.rect.height / 2, g.rect.width / 2, g.rect.height / 2)
    gl.uniform4f(U['u_p' + i], g.radius, g.bevel, g.refract, m && m.key === 'composer' ? 1 : 0)
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  document.documentElement.setAttribute('data-gt-webgl', 'on')
  runtime.sig = sig
}

function runModeEffects() {
  modeFrame = 0
  const state = activeModeState
  if (!state || typeof document === 'undefined' || !document.body || !document.documentElement) return
  const root = document.documentElement
  const mode = state.mode === 'c' ? 'c' : 'a'
  root.setAttribute('data-gt-mode', mode)
  if (mode === 'c') {
    // 自定义图片无法交给着色器做像素级重绘：回退到默认 CSS 外观，不假装成功。
    if (state.preset === 'custom' && activeModeCustomBg) {
      destroyModeGL()
      return
    }
    if (modeGLFailed) return
    try {
      applyGLMode(state)
    } catch (error) {
      modeGLFailed = true
      destroyModeGL()
      console.warn('[glass-theme] WebGL 高光不可用，已回退到默认 CSS 外观：', error && error.message ? error.message : error)
    }
    return
  }
  destroyModeGL()
}

function scheduleModeEffects() {
  if (!activeModeState || typeof document === 'undefined') return
  if (!modeResizeBound && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('resize', scheduleModeEffects)
    modeResizeBound = true
  }
  if (modeFrame) return
  if (typeof requestAnimationFrame === 'function') {
    modeFrame = requestAnimationFrame(runModeEffects)
  } else {
    modeFrame = setTimeout(runModeEffects, 16)
  }
}

function stopModeEffects() {
  if (modeFrame) {
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(modeFrame)
    else clearTimeout(modeFrame)
    modeFrame = 0
  }
  if (modeResizeBound && typeof window !== 'undefined') {
    window.removeEventListener('resize', scheduleModeEffects)
    modeResizeBound = false
  }
  destroyModeGL()
  modeGLFailed = false
}

// ---------------------------------------------------------------- 图片压缩

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('图片解码失败'))
    image.src = dataUrl
  })
}

async function prepareBackground(file) {
  const raw = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('读取文件失败'))
    reader.readAsDataURL(file)
  })
  // 小于 900KB 的原图直接用，省一次重编码
  if (raw.length < 900 * 1024) return raw
  const image = await loadImage(raw)
  const maxSide = 2000
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight))
  if (scale >= 1 && raw.length < 2.2 * 1024 * 1024) return raw
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  const context = canvas.getContext('2d')
  if (!context) return raw
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.82)
}

// 其他外观插件/注入的冲突侦察（纯 DOM，不依赖宿主 API）
const CONFLICT_ATTR_RE = /style|theme|skin|appearance|glass|claude|palette|brand|typeface|mascot/i
const CONFLICT_ATTR_ALLOW = new Set(['data-dsh-glass', 'data-dsh-skin', 'data-dsh-theme'])
// 同一插件会往页面上写一堆同前缀的功能标记（palette / card / typeface / mascot …），
// 它们是“一个插件的多个特性”，不是多个插件；按前缀归组后再报。
const CONFLICT_GROUP_LABEL = {
  claude: 'dsh-claude-style（claude 系列外观插件）',
  skin: '皮肤中心',
  theme: '其他主题插件',
}

function scanThemeConflicts() {
  const found = []
  try {
    const html = document.documentElement
    const body = document.body
    const skin = html.getAttribute('data-dsh-skin')
    if (skin) found.push(`皮肤中心：正在应用「${skin}」皮肤`)

    const groups = new Map()
    const collect = (el) => {
      if (!el || !el.attributes) return
      for (const attr of Array.from(el.attributes)) {
        const attrName = attr.name
        if (!/^data-dsh-/.test(attrName) || CONFLICT_ATTR_ALLOW.has(attrName)) continue
        if (!CONFLICT_ATTR_RE.test(attrName)) continue
        const rest = attrName.replace(/^data-dsh-/, '')
        const key = rest.split('-')[0] || rest
        if (!groups.has(key)) groups.set(key, { count: 0, sample: [] })
        const group = groups.get(key)
        group.count += 1
        if (group.sample.length < 3 && group.sample.indexOf(attrName) === -1) group.sample.push(attrName)
      }
    }
    collect(html)
    collect(body)

    for (const [key, group] of groups) {
      if (key === 'skin' && skin) continue // 皮肤中心已用 data-dsh-skin 报过
      const label = CONFLICT_GROUP_LABEL[key] || `未知插件（标记前缀 ${key}）`
      found.push(`${label}：${group.count} 个外观标记（如 ${group.sample.join('、')}）`)
    }

    // 大体积「重定义设计令牌」的样式表：<style> 与 adoptedStyleSheets 都要看
    const own = document.getElementById(STYLE_ID)
    let foreign = 0
    let foreignBytes = 0
    const consider = (text) => {
      if (!text || text.length < 20000) return
      if (text.indexOf('--dsw-alias-bg-base:') === -1) return
      foreign += 1
      foreignBytes += text.length
    }
    for (const node of Array.from(document.querySelectorAll('style'))) {
      if (node === own) continue
      consider(node.textContent || '')
    }
    for (const sheet of Array.from(document.adoptedStyleSheets || [])) {
      try {
        consider(Array.from(sheet.cssRules, (rule) => rule.cssText).join(''))
      } catch (error) {
        // 跨域样式表读不到 cssRules，跳过
      }
    }
    if (foreign > 0) {
      found.push(`外来主题样式表：${foreign} 段（合计约 ${Math.round(foreignBytes / 1024)} KB），会覆盖玻璃主题底色`)
    }
  } catch (error) {
    // 侦察失败不影响主题本体
  }
  return found
}

// ---------------------------------------------------------------- 设置界面

const panelStyles = {
  wrap: { display: 'flex', flexDirection: 'column', gap: 14, padding: '4px 0 12px' },
  section: {
    border: '1px solid var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.12))',
    background: 'var(--dsw-alias-bg-layer-2, rgba(255, 255, 255, 0.62))',
    borderRadius: 12,
    padding: '14px 16px',
  },
  title: {
    margin: '0 0 10px',
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--dsw-alias-label-primary, #16233d)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  hint: { margin: '8px 0 0', fontSize: 12, lineHeight: 1.6, color: 'var(--dsw-alias-label-caption, #6b7894)' },
  presets: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 8 },
  modes: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 },
  modeButton: (active) => ({
    display: 'block',
    width: '100%',
    textAlign: 'left',
    cursor: 'pointer',
    padding: '9px 10px',
    borderRadius: 10,
    border: active
      ? '2px solid var(--dsw-alias-brand-primary, #3f63e0)'
      : '1px solid var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.12))',
    background: active ? 'var(--dsw-alias-bg-layer-1, rgba(255, 255, 255, 0.82))' : 'transparent',
    color: 'var(--dsw-alias-label-primary, #16233d)',
  }),
  modeName: { display: 'block', marginTop: 2, fontSize: 12, fontWeight: 600 },
  modeSub: { display: 'block', marginTop: 3, fontSize: 10.5, lineHeight: 1.45, color: 'var(--dsw-alias-label-caption, #6b7894)' },
  swatch: (active) => ({
    position: 'relative',
    height: 58,
    borderRadius: 10,
    border: active
      ? '2px solid var(--dsw-alias-brand-primary, #3f63e0)'
      : '1px solid var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.12))',
    cursor: 'pointer',
    overflow: 'hidden',
    padding: 0,
    background: 'transparent',
  }),
  swatchLabel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: '3px 6px',
    fontSize: 11,
    textAlign: 'left',
    color: '#0f172a',
    background: 'rgba(255, 255, 255, 0.72)',
    backdropFilter: 'blur(6px)',
  },
  row: { display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 },
  rowLabel: { width: 84, fontSize: 12, color: 'var(--dsw-alias-label-secondary, #44506b)', flexShrink: 0 },
  slider: { flex: 1, accentColor: 'var(--dsw-alias-brand-primary, #3f63e0)', cursor: 'pointer' },
  value: { width: 46, textAlign: 'right', fontSize: 12, fontVariantNumeric: 'tabular-nums', color: 'var(--dsw-alias-label-caption, #6b7894)' },
  button: {
    fontSize: 12,
    padding: '5px 12px',
    borderRadius: 8,
    border: '1px solid var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.12))',
    background: 'var(--dsw-alias-button-elevated-fill, rgba(255, 255, 255, 0.72))',
    color: 'var(--dsw-alias-label-primary, #16233d)',
    cursor: 'pointer',
  },
  dangerButton: {
    fontSize: 12,
    padding: '5px 12px',
    borderRadius: 8,
    border: '1px solid rgba(192, 0, 0, 0.28)',
    background: 'transparent',
    color: '#c00000',
    cursor: 'pointer',
  },
  thumb: { width: 64, height: 40, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.12))' },
  message: (ok) => ({ marginTop: 10, fontSize: 12, color: ok ? 'var(--dsw-alias-label-caption, #6b7894)' : '#c00000' }),
  switchRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  // 「回复内容」实时示例：用同一组变量渲染一张假回复卡，避免设置弹窗挡住对话区时"调了看不到"
  sampleStage: {
    position: 'relative',
    marginTop: 4,
    padding: 12,
    height: 104,
    boxSizing: 'border-box',
    borderRadius: 12,
    overflow: 'hidden',
    border: '1px solid var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.12))',
    backgroundColor: '#e7edf8',
    backgroundImage: 'var(--gt-bg-light)',
    backgroundSize: 'cover',
    display: 'flex',
    alignItems: 'center',
  },
  sampleCard: (msgBlur) => ({
    width: '100%',
    boxSizing: 'border-box',
    padding: '10px 14px',
    borderRadius: 14,
    fontSize: 12,
    lineHeight: 1.6,
    color: 'var(--dsw-alias-label-primary, #16233d)',
    background: 'var(--msg-fill, rgba(255, 255, 255, 0.28))',
    border: '1px solid var(--v5-rim-in, rgba(255, 255, 255, 0.2))',
    backdropFilter: `blur(${msgBlur}px) saturate(var(--glass-saturate, 175%))`,
    WebkitBackdropFilter: `blur(${msgBlur}px) saturate(var(--glass-saturate, 175%))`,
    boxShadow: '0 6px 18px -14px rgba(15, 23, 42, 0.4)',
  }),
  warnBox: {
    marginTop: 12,
    padding: '10px 12px',
    borderRadius: 10,
    border: '1px solid rgba(180, 83, 9, 0.35)',
    background: 'rgba(250, 204, 21, 0.12)',
  },
  warnHead: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    fontSize: 12,
    color: 'var(--dsw-alias-label-primary, #16233d)',
  },
  warnClose: {
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    fontSize: 16,
    lineHeight: 1,
    padding: '0 2px',
    color: 'var(--dsw-alias-label-caption, #6b7894)',
  },
  warnList: {
    margin: '8px 0 0',
    paddingLeft: 18,
    fontSize: 12,
    lineHeight: 1.7,
    color: 'var(--dsw-alias-label-secondary, #44506b)',
  },
  warnHint: { margin: '8px 0 0', fontSize: 11, lineHeight: 1.6, color: 'var(--dsw-alias-label-caption, #6b7894)' },
}

function Slider({ label, value, min, max, step, unit, onChange }) {
  return React.createElement(
    'div',
    { style: panelStyles.row },
    React.createElement('div', { style: panelStyles.rowLabel }, label),
    React.createElement('input', {
      type: 'range',
      style: panelStyles.slider,
      min,
      max,
      step: step || 1,
      value,
      onChange: (event) => onChange(Number(event.target.value)),
    }),
    React.createElement('div', { style: panelStyles.value }, `${value}${unit || ''}`),
  )
}

function GlassSettingsPanel(props) {
  const [state, setState] = React.useState(readState)
  const [customBg, setCustomBg] = React.useState(readCustomBg)
  const [message, setMessage] = React.useState({ text: '', ok: true })
  const [conflicts, setConflicts] = React.useState(() => scanThemeConflicts())
  const [conflictsHidden, setConflictsHidden] = React.useState(false)
  const fileRef = React.useRef(null)

  React.useEffect(() => {
    let timer = 0
    const refresh = () => setConflicts(scanThemeConflicts())
    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(refresh, 400)
    }
    const observer = new MutationObserver(schedule)
    observer.observe(document.documentElement, { attributes: true })
    if (document.head) observer.observe(document.head, { childList: true, subtree: true })
    refresh()
    return () => {
      observer.disconnect()
      clearTimeout(timer)
    }
  }, [])

  const update = (patch, note) => {
    const next = { ...state, ...patch }
    setState(next)
    writeState(next)
    mountTheme(next, customBg)
    if (note) setMessage({ text: note, ok: true })
  }

  const reset = () => {
    const keys = MODE_SLIDERS[activeMode].map((item) => item.key).concat([
      appearance.opacity,
      appearance.radius,
      appearance.inputOpacity,
      appearance.inputBlur,
    ])
    const next = { ...state }
    for (const key of keys) next[key] = DEFAULTS[key]
    setState(next)
    writeState(next)
    mountTheme(next, customBg)
    setMessage({ text: '已恢复当前高光方案的默认参数（其他方案与背景保留）', ok: true })
  }

  const pickPreset = (id) => update({ preset: id, enabled: true })

  const uploadBg = async (event) => {
    const file = event.target.files && event.target.files[0]
    event.target.value = ''
    if (!file) return
    if (!/^image\//.test(file.type)) {
      setMessage({ text: '请选择图片文件（png / jpg / webp）', ok: false })
      return
    }
    if (file.size > 12 * 1024 * 1024) {
      setMessage({ text: '图片超过 12MB，先压缩一下再上传', ok: false })
      return
    }
    try {
      setMessage({ text: '正在处理图片…', ok: true })
      const dataUrl = await prepareBackground(file)
      const saved = writeCustomBg(dataUrl)
      setCustomBg(dataUrl)
      const next = { ...state, preset: 'custom', enabled: true }
      setState(next)
      writeState(next)
      mountTheme(next, dataUrl)
      if (saved.ok) {
        setMessage({ text: `已设为自定义背景（约 ${Math.round(dataUrl.length / 1024)}KB）`, ok: true })
      } else {
        setMessage({ text: '图片在当前会话已生效，但浏览器存储空间不足，刷新后会丢失——换小一点的图试试', ok: false })
      }
    } catch (error) {
      setMessage({ text: `图片处理失败：${error && error.message ? error.message : error}`, ok: false })
    }
  }

  const clearBg = () => {
    writeCustomBg('')
    setCustomBg('')
    const next = { ...state, preset: state.preset === 'custom' ? 'aurora' : state.preset }
    setState(next)
    writeState(next)
    mountTheme(next, '')
    setMessage({ text: '已移除自定义背景图片', ok: true })
  }

  const toggleEnabled = (enabled) => update({ enabled })

  const activeMode = state.mode === 'c' ? 'c' : 'a'
  const appearance = MODE_APPEARANCE[activeMode]
  const cards = []
  cards.push(
    React.createElement(
      'div',
      { key: 'switch', style: panelStyles.section },
      React.createElement(
        'div',
        { style: panelStyles.switchRow },
        React.createElement(
          'div',
          null,
          React.createElement('div', { style: { ...panelStyles.title, margin: 0 } }, '玻璃主题'),
          React.createElement(
            'div',
            { style: { fontSize: 12, color: 'var(--dsw-alias-label-caption, #6b7894)' } },
            `v${PLUGIN_VERSION} · 所有设置即时生效并保存在本机`,
          ),
        ),
        React.createElement('input', {
          type: 'checkbox',
          checked: state.enabled,
          style: { width: 18, height: 18, cursor: 'pointer', accentColor: 'var(--dsw-alias-brand-primary, #3f63e0)' },
          onChange: (event) => toggleEnabled(event.target.checked),
        }),
      ),
      conflicts.length > 0 && !conflictsHidden
        ? React.createElement(
            'div',
            { style: panelStyles.warnBox },
            React.createElement(
              'div',
              { style: panelStyles.warnHead },
              React.createElement('strong', null, `检测到 ${conflicts.length} 处可能冲突的外观注入`),
              React.createElement(
                'button',
                {
                  type: 'button',
                  style: panelStyles.warnClose,
                  title: '忽略本次提示',
                  onClick: () => setConflictsHidden(true),
                },
                '×',
              ),
            ),
            React.createElement(
              'ul',
              { style: panelStyles.warnList },
              conflicts.map((text, index) => React.createElement('li', { key: index }, text)),
            ),
            React.createElement(
              'p',
              { style: panelStyles.warnHint },
              '这些插件会注入自己的底色与设计令牌，和玻璃主题叠加时会出现「开关有效、主题不透明」。到「插件」页停用对应插件后刷新即可；同一时间只用一套外观主题最稳。',
            ),
          )
        : null,
      React.createElement('p', { style: panelStyles.hint }, '停用开关会立刻移除全部玻璃样式，不会留下残留。'),
    ),
  )

  const modeItems = [
    { id: 'a', name: '分层背滤 · CSS', sub: '磨砂 + 边线 + 左上高光' },
    { id: 'c', name: '菲涅尔着色器 · WebGL', sub: '20 次采样 + 方向高光' },
  ].map((item) =>
    React.createElement(
      'button',
      {
        key: item.id,
        type: 'button',
        'aria-pressed': state.mode === item.id,
        style: panelStyles.modeButton(state.mode === item.id),
        onClick: () => update({ mode: item.id }),
      },
      React.createElement('span', { style: panelStyles.modeName }, item.name),
      React.createElement('span', { style: panelStyles.modeSub }, item.sub),
    ),
  )
  cards.push(
    React.createElement(
      'div',
      { key: 'mode', style: panelStyles.section },
      React.createElement('h3', { style: panelStyles.title }, '高光方案'),
      React.createElement('div', { style: panelStyles.modes }, modeItems),
      React.createElement(
        'p',
        { style: panelStyles.hint },
        '分层背滤靠背滤与边线，不弯背景；菲涅尔着色器用 WebGL 同时做折射、模糊和方向高光。每个方案各有自己的默认值：第一次切到该方案时使用默认，之后切回会恢复该方案上次的设置。WebGL 不可用或使用自定义图片时，菲涅尔着色器会自动回退到默认 CSS 外观。',
      ),
    ),
  )

  const swatchItems = PRESETS.map((preset) =>
    React.createElement(
      'button',
      {
        key: preset.id,
        type: 'button',
        title: preset.en,
        style: { ...panelStyles.swatch(state.preset === preset.id), backgroundImage: preset.swatch, backgroundSize: 'cover' },
        onClick: () => pickPreset(preset.id),
      },
      React.createElement('span', { style: panelStyles.swatchLabel }, `${preset.zh} ${preset.en}`),
    ),
  )
  if (customBg) {
    swatchItems.push(
      React.createElement(
        'button',
        {
          key: 'custom',
          type: 'button',
          title: CUSTOM_PRESET.en,
          style: { ...panelStyles.swatch(state.preset === 'custom'), backgroundImage: `url("${customBg}")`, backgroundSize: 'cover' },
          onClick: () => pickPreset('custom'),
        },
        React.createElement('span', { style: panelStyles.swatchLabel }, CUSTOM_PRESET.zh),
      ),
    )
  }

  cards.push(
    React.createElement(
      'div',
      { key: 'bg', style: panelStyles.section },
      React.createElement('h3', { style: panelStyles.title }, '背景'),
      React.createElement('div', { style: panelStyles.presets }, swatchItems),
      React.createElement(
        'div',
        { style: { ...panelStyles.row, marginTop: 12 } },
        React.createElement('input', {
          ref: fileRef,
          type: 'file',
          accept: 'image/*',
          style: { display: 'none' },
          onChange: uploadBg,
        }),
        React.createElement(
          'button',
          { type: 'button', style: panelStyles.button, onClick: () => fileRef.current && fileRef.current.click() },
          customBg ? '更换自定义图片' : '上传自定义图片',
        ),
        customBg ? React.createElement('img', { src: customBg, style: panelStyles.thumb, alt: 'custom background' }) : null,
        customBg ? React.createElement('button', { type: 'button', style: panelStyles.dangerButton, onClick: clearBg }, '移除') : null,
      ),
      React.createElement(
        'p',
        { style: panelStyles.hint },
        '三张程序背景都在本机用 Canvas 现画（不读取文件），在深浅色模式下都原样显示，不叠加白纱或暗角。自定义图片会压缩到长边 2000px 后存在本机浏览器里，不上传任何服务器。',
      ),
    ),
  )

  cards.push(
    React.createElement(
      'div',
      { key: 'params', style: panelStyles.section },
      React.createElement('h3', { style: panelStyles.title }, '玻璃参数 · 当前方案'),
      ...MODE_SLIDERS[activeMode].map((item) =>
        React.createElement(Slider, {
          key: item.key,
          label: item.label,
          value: state[item.key],
          min: item.min,
          max: item.max,
          step: item.step,
          unit: item.unit,
          onChange: (value) => update({ [item.key]: value }),
        }),
      ),
      React.createElement(
        'p',
        { style: panelStyles.hint },
        '只显示当前高光方案的参数；切换上方方案后，专属三项、不透明度、圆角与输入框都会换成该方案自己的值。',
      ),
      React.createElement(
        'div',
        { style: { marginTop: 14, fontSize: 12, fontWeight: 600, color: 'var(--dsw-alias-label-secondary, #44506b)' } },
        '本方案外观',
      ),
      React.createElement(Slider, {
        label: '不透明度',
        value: state[appearance.opacity],
        min: 0,
        max: 100,
        unit: '%',
        onChange: (value) => update({ [appearance.opacity]: value }),
      }),
      React.createElement(Slider, {
        label: '圆角',
        value: state[appearance.radius],
        min: 0,
        max: 32,
        unit: 'px',
        onChange: (value) => update({ [appearance.radius]: value }),
      }),
      React.createElement(
        'div',
        { style: { ...panelStyles.row, marginTop: 14 } },
        React.createElement('button', { type: 'button', style: panelStyles.button, onClick: reset }, '恢复当前方案默认'),
      ),
    ),
    React.createElement(
      'section',
      { key: 'input', style: panelStyles.section },
      React.createElement('h3', { style: panelStyles.title }, '输入框 · 当前方案'),
      React.createElement(Slider, {
        label: '不透明度',
        value: state[appearance.inputOpacity],
        min: 0,
        max: 100,
        unit: '%',
        onChange: (value) => update({ [appearance.inputOpacity]: value }),
      }),
      React.createElement(Slider, {
        label: '磨砂度',
        value: state[appearance.inputBlur],
        min: 0,
        max: 32,
        unit: 'px',
        onChange: (value) => update({ [appearance.inputBlur]: value }),
      }),
      React.createElement(
        'p',
        { style: panelStyles.hint },
        '只作用于输入框，与上方玻璃方案参数互不影响；随当前高光方案分别保存。不透明度 0% 时直接透出背景，100% 时为白色遮挡；回复内容的不透明度也跟随这里（同一滑杆值、同一 fillK 曲线）。磨砂度单位为 px。',
      ),
    ),
    React.createElement(
      'section',
      { key: 'reply', style: panelStyles.section },
      React.createElement('h3', { style: panelStyles.title }, '回复内容'),
      React.createElement(Slider, {
        label: '不透明度',
        value: state[appearance.inputOpacity],
        min: 0,
        max: 100,
        unit: '%',
        onChange: (value) => update({ [appearance.inputOpacity]: value }),
      }),
      React.createElement(Slider, {
        label: '磨砂度',
        value: state.msgBlur,
        min: 0,
        max: 40,
        unit: 'px',
        onChange: (value) => update({ msgBlur: value }),
      }),
      React.createElement(
        'div',
        { style: panelStyles.sampleStage },
        React.createElement(
          'div',
          { style: panelStyles.sampleCard(state.msgBlur) },
          '示例回复卡片：拖上面两个滑杆，这张卡的底色和磨砂会立刻变化，真实回复卡同步生效。',
        ),
      ),
      React.createElement(
        'p',
        { style: panelStyles.hint },
        '不透明度跟随当前方案的输入框（这里和「输入框」两处滑杆是同一个值，共用同一条 fillK 曲线）；磨砂度仍只作用于助手回复卡。设置弹窗会盖住对话区，关掉弹窗即可看到真实回复卡。',
      ),
    ),
  )

  if (message.text) {
    cards.push(React.createElement('p', { key: 'msg', style: panelStyles.message(message.ok) }, message.text))
  }

  return React.createElement('div', { style: panelStyles.wrap }, cards)
}

// ---------------------------------------------------------------- 降级入口（槽注册失败时）

function installFallbackEntry(getState) {
  if (document.getElementById(FAB_ID)) return
  let ReactDOM = null
  try {
    ReactDOM = require('react-dom/client')
  } catch (error) {
    console.warn('[glass-theme] react-dom/client 不可用，浮动入口失效', error)
  }
  if (!ReactDOM || !ReactDOM.createRoot) return

  const fab = document.createElement('button')
  fab.id = FAB_ID
  fab.type = 'button'
  fab.textContent = '玻璃'
  fab.title = '打开玻璃主题设置'
  fab.style.cssText = [
    'position:fixed',
    'right:18px',
    'bottom:92px',
    'z-index:2147483000',
    'height:34px',
    'padding:0 14px',
    'border-radius:999px',
    'border:1px solid rgba(255,255,255,.55)',
    'background:rgba(255,255,255,.72)',
    'backdrop-filter:blur(12px)',
    'color:#16233d',
    'font-size:12px',
    'cursor:pointer',
    'box-shadow:0 8px 24px rgba(15,23,42,.18)',
  ].join(';')
  document.body.appendChild(fab)

  const host = document.createElement('div')
  host.id = FALLBACK_HOST_ID
  host.style.cssText = [
    'position:fixed',
    'right:18px',
    'bottom:136px',
    'z-index:2147483000',
    'width:min(420px, calc(100vw - 36px))',
    'max-height:min(70vh, 720px)',
    'overflow:auto',
    'padding:14px 16px',
    'border-radius:16px',
    'border:1px solid rgba(15,23,42,.12)',
    'background:rgba(255,255,255,.92)',
    'backdrop-filter:blur(20px)',
    'box-shadow:0 24px 60px rgba(15,23,42,.24)',
    'display:none',
  ].join(';')
  document.body.appendChild(host)

  const root = ReactDOM.createRoot(host)
  let open = false
  const render = () => {
    host.style.display = open ? 'block' : 'none'
    if (open) root.render(React.createElement(GlassSettingsPanel, { compact: true }))
  }
  fab.addEventListener('click', () => {
    open = !open
    render()
  })
}

// ---------------------------------------------------------------- 插件入口

function apply(ctx) {
  console.info('[glass-theme] 客户端插件已加载 v' + PLUGIN_VERSION)
  const state = readState()
  const customBg = readCustomBg()
  try {
    mountTheme(state, customBg)
  } catch (error) {
    console.error('[glass-theme] 注入主题失败', error)
  }

  // 设置页入口：settings.section 槽（0.2.2+ 的客户端 UI 槽位）。
  // 官方客户端插件都走 slots.inject(槽名, 工厂)：直接 register 不会等槽就绪，
  // 槽还没渲染时注册等于注册到一个不存在的槽上，界面里什么都不会出现。
  try {
    if (ctx && ctx.slots && typeof ctx.slots.register === 'function') {
      const spec = {
        name: 'settings.section',
        id: 'glass-theme',
        order: 130,
        label: () => '玻璃主题',
      }
      if (typeof ctx.slots.inject === 'function') {
        ctx.slots.inject('settings.section', () => ctx.slots.register(spec, GlassSettingsPanel))
      } else {
        ctx.slots.register(spec, GlassSettingsPanel)
      }
      return
    }
    console.warn('[glass-theme] 未找到 settings.section 槽，降级为浮动入口')
  } catch (error) {
    console.warn('[glass-theme] 设置页注册失败，降级为浮动入口', error)
  }
  try {
    installFallbackEntry()
  } catch (error) {
    console.warn('[glass-theme] 浮动入口安装失败', error)
  }
}

function dispose() {
  unmountTheme()
  const fab = document.getElementById(FAB_ID)
  if (fab) fab.remove()
  const host = document.getElementById(FALLBACK_HOST_ID)
  if (host) host.remove()
}

module.exports.name = "@xiong356/dsh-glass-theme"
module.exports.apply = apply
module.exports.inject = ['slots']
module.exports.dispose = dispose

    return module.exports;
  },
})
