/* eslint-disable no-undef */
/**
 * dsh-glass-theme — 客户端包（由 scripts/build.mjs 内联 theme.css / presets 后产出 lib/client.js）
 *
 * 设计要点：
 *  - 玻璃本身不依赖皮肤中心：整套 CSS 由本插件注入，插件停用即完全回滚。
 *  - 参数全部走 CSS 变量（--gt-*），样式源里没有硬编码的用户可调数值。
 *  - 设置页通过 settings.section 槽挂载；槽不可用时退化为右下角浮动入口。
 *  - 背景图存 localStorage（压缩到 2000px / JPEG 0.82，约 200–500KB），失败不抛错。
 */
const React = require('react')

const THEME_CSS = __THEME_CSS__
const PRESETS = JSON.parse(__PRESETS__)
const CUSTOM_PRESET = JSON.parse(__CUSTOM_PRESET__)
const PLUGIN_VERSION = __VERSION__

const STYLE_ID = 'dsh-glass-theme-style'
const ROOT_ATTR = 'data-dsh-glass'
const STATE_KEY = 'dsh-glass-theme:v2'
const LEGACY_STATE_KEY = 'dsh-glass-theme:v1'
const BG_KEY = 'dsh-glass-theme:bg:v1'
/** 存储结构版本。
 *  3 = 回复内容的「不透明度」改为占满 0.26/0.58 的新刻度（<3 按 0.31 折算一次）。
 *  4 = 玻璃参数拆成三组：每个高光方案各有一套（a/b/c）三维参数。
 *  5 = 不透明度 / 圆角也按三个高光方案分别保存（a/b/c 各 5 项）。
 *  6 = 恢复三种高光方案；每个方案再各加一档输入框的不透明度 / 磨砂度。 */
const STATE_SCHEMA = 6
const FAB_ID = 'dsh-glass-theme-fab'
const FALLBACK_HOST_ID = 'dsh-glass-theme-fallback'
const BACKDROP_ID = 'dsh-glass-theme-backdrop'

const DEFAULTS = {
  enabled: true,
  preset: 'aurora',
  mode: 'a', // a=01 分层背滤（CSS） / b=02 边缘折射（SVG 背滤） / c=03 菲涅尔着色器（WebGL）
  // 每个高光方案各自的一组参数（a/b/c 各 5 项），默认值与参考 Demo 的 METHODS 一致
  aBlur: 24, // 01 背景模糊（px）
  aSat: 165, // 01 背景饱和度（%）
  aHi: 78, // 01 高光 / 高光边（%）
  aOpacity: 50, // 01 面板填充 0 = 全透明，100 = 实心白
  aRadius: 18, // 01 圆角（px）
  bRefract: 30, // 02 边缘折射位移（px）
  bDisp: 76, // 02 色散边强度（%）
  bBlur: 8, // 02 内部模糊（px）
  bOpacity: 50,
  bRadius: 18,
  cBlur: 18, // 03 毛玻璃半径（px）
  cRefract: 18, // 03 折射强度（px）
  cHi: 78, // 03 菲涅尔高光（%）
  cOpacity: 50,
  cRadius: 18,
  // 输入框单独一档，也按高光方案分别保存（不跟面板的不透明度 / 圆角混用）
  aInputOpacity: 50,
  aInputBlur: 18,
  bInputOpacity: 50,
  bInputBlur: 8,
  cInputOpacity: 50,
  cInputBlur: 13,
  // 回复内容（助手正文卡）单独一档，与面板参数互不影响
  msgOpacity: 31, // 0–100：助手正文卡底色占满刻度（浅 .26 / 深 .58）的比例；31 ≈ 0.08/0.18 的原有观感
  msgBlur: 0, // px：助手正文卡的磨砂半径
}
const FILL_BASE = 50
const RADIUS_BASE = 18
// 50% → 1（原观感）；0% → 0；100% → 6.68，使 .15 × fillK 的浅色面板也撞到 1（实白）。
const FILL_CURVE = 2.74
const MODE_APPEARANCE = {
  a: { opacity: 'aOpacity', radius: 'aRadius', inputOpacity: 'aInputOpacity', inputBlur: 'aInputBlur' },
  b: { opacity: 'bOpacity', radius: 'bRadius', inputOpacity: 'bInputOpacity', inputBlur: 'bInputBlur' },
  c: { opacity: 'cOpacity', radius: 'cRadius', inputOpacity: 'cInputOpacity', inputBlur: 'cInputBlur' },
}

function fillKFor(opacity) {
  const value = Math.max(0, Math.min(100, Number(opacity) || 0))
  return Math.pow(value / FILL_BASE, FILL_CURVE)
}

const MODE_SLIDERS = {
  a: [
    { key: 'aBlur', label: '背景模糊', min: 0, max: 40, step: 1, unit: 'px' },
    { key: 'aSat', label: '背景饱和度', min: 100, max: 220, step: 1, unit: '%' },
    { key: 'aHi', label: '高光 / 高光边', min: 0, max: 100, step: 1, unit: '%' },
  ],
  b: [
    { key: 'bRefract', label: '边缘折射位移', min: 0, max: 48, step: 1, unit: 'px' },
    { key: 'bDisp', label: '色散边强度', min: 0, max: 100, step: 1, unit: '%' },
    { key: 'bBlur', label: '内部模糊', min: 0, max: 30, step: 1, unit: 'px' },
  ],
  c: [
    { key: 'cBlur', label: '毛玻璃半径', min: 0, max: 32, step: 1, unit: 'px' },
    { key: 'cRefract', label: '折射强度', min: 0, max: 40, step: 1, unit: 'px' },
    { key: 'cHi', label: '菲涅尔高光', min: 0, max: 100, step: 1, unit: '%' },
  ],
}

/** 把三个方案的专属参数归一化成当前方案实际使用的数值。 */
function modeParams(state) {
  const mode = state.mode === 'b' || state.mode === 'c' ? state.mode : 'a'
  const clamp = (value, min, max, fallback) => Math.max(min, Math.min(max, modeNumber(value, fallback)))
  const appearance = MODE_APPEARANCE[mode]
  const opacity = clamp(state[appearance.opacity], 0, 100, DEFAULTS[appearance.opacity])
  const radius = clamp(state[appearance.radius], 0, 32, DEFAULTS[appearance.radius])
  const inputOpacity = clamp(state[appearance.inputOpacity], 0, 100, DEFAULTS[appearance.inputOpacity])
  const inputBlur = clamp(state[appearance.inputBlur], 0, 32, DEFAULTS[appearance.inputBlur])
  if (mode === 'b') {
    return {
      mode,
      opacity,
      radius,
      inputOpacity,
      inputBlur,
      blur: clamp(state.bBlur, 0, 30, 8),
      refract: clamp(state.bRefract, 0, 48, 30),
      disp: clamp(state.bDisp, 0, 100, 76) / 100,
      sat: 158,
      glareK: 1,
      rimK: 1,
    }
  }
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
      if (value === 'a' || value === 'b' || value === 'c') next.mode = value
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
    next.bOpacity = value
    next.cOpacity = value
  }
  if (Number.isFinite(rawRadius)) {
    const value = Math.max(0, Math.min(32, rawRadius))
    next.aRadius = value
    next.bRadius = value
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
        // schema < 3 的回复内容旧刻度（0.08 白度 = 100）按 0.31 折算一次；
        // 3 → 4 只新增三种方案各自的参数，不能把已经折算过的 msgOpacity 再乘一次。
        const version = Number(source && source.schemaVersion) || 0
        if (version !== STATE_SCHEMA) {
          let migrated = version < 3
            ? { ...parsed, msgOpacity: Math.max(0, Math.min(100, Math.round(parsed.msgOpacity * 0.31))) }
            : parsed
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
  root.style.setProperty('--gt-fill-k', String(fillK))
  root.style.setProperty('--gt-blur', `${params.blur}px`)
  root.style.setProperty('--gt-sat', `${params.sat}%`)
  root.style.setProperty('--gt-glare-k', String(params.glareK))
  root.style.setProperty('--gt-rim-k', String(params.rimK))
  root.style.setProperty('--gt-disp', String(params.disp))
  root.style.setProperty('--gt-radius-k', String(Math.max(0, params.radius) / RADIUS_BASE))
  // 输入框的填充与磨砂单独走两个变量，不与面板的 fill-k / blur 混用。
  root.style.setProperty('--gt-input-fill-k', String(fillKFor(params.inputOpacity)))
  root.style.setProperty('--gt-input-blur', `${params.inputBlur}px`)
  root.style.setProperty('--gt-msg-fill-k', String(Math.max(0, Math.min(100, state.msgOpacity)) / 100))
  root.style.setProperty('--gt-msg-blur', `${Math.max(0, state.msgBlur)}px`)
  root.style.setProperty('--gt-bg-light', bg.light)
  root.style.setProperty('--gt-bg-dark', bg.dark)
  root.setAttribute(ROOT_ATTR, '')
  root.setAttribute('data-gt-mode', state.mode === 'b' || state.mode === 'c' ? state.mode : 'a')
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
    '--gt-disp',
    '--gt-radius-k',
    '--gt-input-fill-k',
    '--gt-input-blur',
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

// ---------------------------------------------------------------- 高光方案（01–03）
//
// 01 只用 CSS（theme.source.css 里的 data-gt-mode="a"）。
// 02 在这里为每块玻璃生成 SDF 位移贴图和 SVG 滤镜，再把 --gt-edge-filter 写到元素上。
// 03 用一块 fixed 的全屏 WebGL 画布重画背景 + 四周玻璃面；失败时去掉 data-gt-webgl，
//    旧主题（CSS）继续生效。

const EDGE_SVG_ID = 'dsh-glass-theme-edge-filters'
let activeModeState = null
let activeModeCustomBg = ''
let modeFrame = 0
let modeResizeBound = false
let edgeApplied = []
let edgeRevision = 0
let edgeMapCache = Object.create(null)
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

function makeEdgeMapDataURL(w, h, r, bevel) {
  w = Math.max(8, Math.round(w))
  h = Math.max(8, Math.round(h))
  const factor = Math.min(1, 640 / Math.max(w, h))
  const mw = Math.max(8, Math.round(w * factor))
  const mh = Math.max(8, Math.round(h * factor))
  const rr = r * factor
  const bw = Math.max(1, bevel * factor)
  const c = document.createElement('canvas')
  c.width = mw
  c.height = mh
  const x = c.getContext('2d')
  if (!x) return ''
  const img = x.createImageData(mw, mh)
  const d = img.data
  const sdf = (px, py) => {
    const qx = Math.abs(px - mw / 2) - (mw / 2 - rr)
    const qy = Math.abs(py - mh / 2) - (mh / 2 - rr)
    return Math.sqrt(Math.max(qx, 0) ** 2 + Math.max(qy, 0) ** 2) + Math.min(Math.max(qx, qy), 0) - rr
  }
  for (let y = 0; y < mh; y++) {
    for (let px = 0; px < mw; px++) {
      const dist = sdf(px + 0.5, y + 0.5)
      let t = 1 - Math.max(0, -dist) / bw
      t = Math.max(0, Math.min(1, t))
      t = t * t * (3 - 2 * t)
      const eps = 0.75
      let nx = sdf(px + 0.5 + eps, y + 0.5) - sdf(px + 0.5 - eps, y + 0.5)
      let ny = sdf(px + 0.5, y + 0.5 + eps) - sdf(px + 0.5, y + 0.5 - eps)
      const len = Math.hypot(nx, ny) || 1
      nx /= len
      ny /= len
      const i = (y * mw + px) * 4
      // sdf 是「内部为负、外部为正」的距离场：它的梯度指向外侧。
      // feDisplacementMap 用的是「采样点 − 0.5」的方向，因此要取负号，
      // 让边缘的采样点移向玻璃内部。取正号会把采样点推到元素外，
      // 背景采样被截图边界截断 → 顶部/左侧白线、左上角星形裂口，且弯折几乎不可见。
      d[i] = Math.round(128 - nx * t * 127)
      d[i + 1] = Math.round(128 - ny * t * 127)
      d[i + 2] = 128
      d[i + 3] = 255
    }
  }
  x.putImageData(img, 0, 0)
  return c.toDataURL('image/png')
}

/**
 * @param {object} state
 * @param {boolean} [skipCache] true 时忽略复用，用来读回当前状态。
 */
function getEdgeMap(w, h, r, bevel, skipCache) {
  const key = [Math.round(w), Math.round(h), Math.round(r * 10), Math.round(bevel * 10)].join('|')
  if (!skipCache && edgeMapCache[key]) return edgeMapCache[key]
  const url = makeEdgeMapDataURL(w, h, r, bevel)
  if (Object.keys(edgeMapCache).length > 32) edgeMapCache = Object.create(null)
  edgeMapCache[key] = url
  return url
}

function clearEdgeEffects() {
  for (const item of edgeApplied) {
    try {
      item.el.style.removeProperty('--gt-edge-filter')
    } catch (error) {
      /* 元素已销毁也无所谓 */
    }
  }
  edgeApplied = []
  if (typeof document === 'undefined') return
  const svg = document.getElementById(EDGE_SVG_ID)
  if (svg) svg.remove()
}

function applyEdgeMode(state) {
  const params = modeParams(state)
  const targets = collectModeTargets()
  const items = []
  for (const target of targets) {
    const m = measureTarget(target, state)
    const blur = m.key === 'composer' ? params.inputBlur : params.blur
    const sig = [
      m.key,
      Math.round(m.rect.width * 10),
      Math.round(m.rect.height * 10),
      Math.round(m.radius * 10),
      Math.round(m.bevel * 10),
      Math.round(m.refract * 10),
      Math.round(blur * 10),
      Math.round(params.disp * 100),
    ].join(':')
    items.push({ ...m, sig, blur })
  }
  const same =
    items.length === edgeApplied.length &&
    items.every((item, index) => {
      const old = edgeApplied[index]
      return old && old.el === item.el && old.key === item.key && old.sig === item.sig
    })
  if (same) return
  clearEdgeEffects()
  if (!items.length) return

  const svgNS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(svgNS, 'svg')
  svg.id = EDGE_SVG_ID
  svg.setAttribute('aria-hidden', 'true')
  svg.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none;opacity:0'
  const defs = document.createElementNS(svgNS, 'defs')
  svg.appendChild(defs)

  const applied = []
  for (const item of items) {
    const mapUrl = getEdgeMap(item.rect.width, item.rect.height, item.radius, item.bevel, false)
    if (!mapUrl) continue
    const w = item.rect.width
    const h = item.rect.height
    // feDisplacementMap 会把采样点移到元素外面：位移最大 48px，内部模糊还要再吃 2×半径。
    // 过滤器区域必须按像素向外留足，否则 48px 时边缘会采样到透明像素，出现白线/星形撕裂。
    // 同时用 userSpaceOnUse 明确坐标：滤镜区域是 [-pad, w+pad]×[-pad, h+pad]，
    // feImage 的 0,0,w,h 就精确等于元素盒；原来用百分比时会被扩大的 filter region 一起拉伸。
    const pad = Math.ceil(item.refract + item.blur * 2 + 12)
    // 每次重建都换一个 filter id：只改 scale 时 CSS 里的 url(#…) 字符串不变，
    // 部分 Chromium 合成器会复用旧的 backdrop 结果；带版本号的 id 可强制重新取样。
    const id = 'gt-edge-filter-' + item.key + '-' + (++edgeRevision)
    const filter = document.createElementNS(svgNS, 'filter')
    filter.setAttribute('id', id)
    filter.setAttribute('filterUnits', 'userSpaceOnUse')
    filter.setAttribute('x', String(-pad))
    filter.setAttribute('y', String(-pad))
    filter.setAttribute('width', String(w + pad * 2))
    filter.setAttribute('height', String(h + pad * 2))
    filter.setAttribute('color-interpolation-filters', 'sRGB')
    const image = document.createElementNS(svgNS, 'feImage')
    image.setAttribute('x', '0')
    image.setAttribute('y', '0')
    image.setAttribute('width', String(w))
    image.setAttribute('height', String(h))
    image.setAttribute('preserveAspectRatio', 'none')
    image.setAttribute('href', mapUrl)
    image.setAttribute('result', 'map')
    const disp = document.createElementNS(svgNS, 'feDisplacementMap')
    disp.setAttribute('in', 'SourceGraphic')
    disp.setAttribute('in2', 'map')
    disp.setAttribute('scale', String(item.refract * 2))
    disp.setAttribute('xChannelSelector', 'R')
    disp.setAttribute('yChannelSelector', 'G')
    filter.appendChild(image)
    filter.appendChild(disp)
    defs.appendChild(filter)
    // 面板用“内部模糊”，输入框用自己的“磨砂度”（都是 px）。
    item.el.style.setProperty('--gt-edge-filter', `url(#${id}) blur(${item.blur.toFixed(2)}px) saturate(${params.sat}%)`)
    applied.push(item)
  }
  if (!applied.length) return
  document.body.appendChild(svg)
  edgeApplied = applied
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
  // 6.68 = 白色覆盖（100%）。glassAmt / whiteAmt 与 CSS 的 --gt-fill-k 同一曲线。
  float glassAmt = clamp(useFill, 0.0, 1.0);
  float whiteAmt = clamp((useFill - 1.0) / 5.68, 0.0, 1.0);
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
  const mode = state.mode === 'b' || state.mode === 'c' ? state.mode : 'a'
  root.setAttribute('data-gt-mode', mode)
  if (mode === 'b') {
    destroyModeGL()
    applyEdgeMode(state)
    return
  }
  clearEdgeEffects()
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
  clearEdgeEffects()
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

  const activeMode = state.mode === 'b' || state.mode === 'c' ? state.mode : 'a'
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
    { id: 'b', name: '边缘折射 · SVG', sub: '描边内侧弯折 + 冷暖色散' },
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
        '分层背滤靠背滤与边线，不弯背景；边缘折射只弯描边内侧的窄带，在「彩色玻璃窗」上最容易看清；菲涅尔着色器用 WebGL 同时做折射、模糊和方向高光。每个方案各有自己的默认值：第一次切到该方案时使用默认，之后切回会恢复该方案上次的设置。WebGL 不可用或使用自定义图片时，菲涅尔着色器会自动回退到默认 CSS 外观。',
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
        '只作用于输入框，与上方玻璃方案参数、回复内容互不影响；随当前高光方案分别保存。不透明度 0% 时直接透出背景，100% 时为白色遮挡；磨砂度单位为 px。',
      ),
    ),
    React.createElement(
      'section',
      { key: 'reply', style: panelStyles.section },
      React.createElement('h3', { style: panelStyles.title }, '回复内容'),
      React.createElement(Slider, {
        label: '不透明度',
        value: state.msgOpacity,
        min: 0,
        max: 100,
        unit: '%',
        onChange: (value) => update({ msgOpacity: value }),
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
        '只作用于助手回复卡，与上面的面板参数互不影响；设置弹窗会盖住对话区，关掉弹窗即可看到真实回复卡。',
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

module.exports.name = __PACKAGE_NAME__
module.exports.apply = apply
module.exports.inject = ['slots']
module.exports.dispose = dispose
