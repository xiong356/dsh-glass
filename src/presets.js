/**
 * 内置程序背景预设。
 *
 * 画布由客户端运行时用 Canvas 2D 生成（见 client.body.js 的 paint* 函数），
 * 不依赖网络图片；每套同时导出浅色 / 深色两份 background-image。
 * swatch 只用于设置面板里的小缩略图，和完整画布同一套配色。
 *
 * 第 4 个入口「自定义图片」不在这里，由用户上传后在运行时拼成
 * `linear-gradient(压暗层), url("<dataURL>")`。
 */
export const PRESETS = [
  {
    id: 'aurora',
    zh: '极光帘',
    en: 'Aurora veil',
    swatch: `radial-gradient(58% 92% at 16% 100%, rgba(75,255,207,.95) 0%, rgba(75,255,207,0) 70%),
radial-gradient(44% 86% at 45% 26%, rgba(105,124,255,.9) 0%, rgba(105,124,255,0) 72%),
radial-gradient(54% 88% at 73% 86%, rgba(255,118,218,.76) 0%, rgba(255,118,218,0) 70%),
radial-gradient(50% 84% at 95% 10%, rgba(255,224,148,.78) 0%, rgba(255,224,148,0) 72%),
linear-gradient(150deg,#061129 0%,#0c2448 52%,#06303a 100%)`,
  },
  {
    id: 'neon',
    zh: '雨夜霓虹',
    en: 'Rain neon',
    swatch: `radial-gradient(circle at 16% 34%, rgba(255,98,188,.95) 0 12%, rgba(255,98,188,.2) 13% 21%, transparent 22%),
radial-gradient(circle at 39% 70%, rgba(68,233,255,.95) 0 14%, rgba(68,233,255,.2) 15% 23%, transparent 24%),
radial-gradient(circle at 66% 25%, rgba(255,200,112,.95) 0 11%, rgba(255,200,112,.2) 12% 20%, transparent 21%),
radial-gradient(circle at 86% 62%, rgba(191,116,255,.95) 0 16%, rgba(191,116,255,.22) 17% 26%, transparent 27%),
repeating-linear-gradient(112deg, rgba(255,255,255,.2) 0 1px, transparent 1px 11px),
linear-gradient(145deg,#0f0829 0%,#221040 50%,#061a31 100%)`,
  },
  {
    id: 'stainedglass',
    zh: '彩色玻璃窗',
    en: 'Stained glass',
    swatch: `linear-gradient(36deg, transparent 0 36%, #0a0712 36% 44%, transparent 44% 74%, #0a0712 74% 82%, transparent 82%),
linear-gradient(-32deg, transparent 0 46%, #0a0712 46% 54%, transparent 54%),
conic-gradient(from 18deg at 54% 48%, #c5445a 0 15%, #ee9a38 15% 29%, #22a99b 29% 45%, #416edc 45% 61%, #a55bd4 61% 76%, #eeac42 76% 88%, #27a897 88% 100%)`,
  },
]

/** 自定义图片默认入口（上传后替换 light/dark）。 */
export const CUSTOM_PRESET = { id: 'custom', zh: '自定义图片', en: 'Custom image' }
