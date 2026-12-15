// 玻璃质感回归测试：不依赖浏览器，用与 CSS 等价的合成公式算"卡片 vs 背景"的亮度关系。
// 断言三件事，任何一条不满足都说明主题被改坏了：
//   1) 卡片绝大部分区域比背景暗（玻璃本体透光后偏灰）；
//   2) 比背景亮的面积只允许是那一小片高光（<= 8%）；
//   3) 深色正文 #16233d 压在最亮处仍有 >= 4.5:1 对比度（WCAG AA）。
import test from 'node:test'
import assert from 'node:assert/strict'

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const over = (base, rgb, a) => {
  if (a <= 0) return base
  const k = clamp01(a)
  return base.map((v, j) => v * (1 - k) + rgb[j] * k)
}
const dirOf = (deg) => {
  const rad = (deg * Math.PI) / 180
  const dx = Math.sin(rad)
  const dy = -Math.cos(rad)
  return { dx, dy, len: Math.abs(dx) + Math.abs(dy) }
}
const axisPos = (x, y, deg) => {
  const { dx, dy, len } = dirOf(deg)
  return clamp01((x * dx + y * dy) / len + 0.5)
}
const lumOf = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
const relLum = (c) => {
  const f = (v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
}
const contrast = (a, b) => {
  const l1 = relLum(a)
  const l2 = relLum(b)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

// aurora 浅色背景（与 src/presets.js 一致）
const AURORA = {
  radials: [
    { rx: 0.78, ry: 0.62, cx: 0.08, cy: -0.12, a: 0.94, end: 0.64, rgb: [122, 162, 255] },
    { rx: 0.7, ry: 0.56, cx: 0.92, cy: 0.02, a: 0.88, end: 0.62, rgb: [255, 168, 196] },
    { rx: 0.64, ry: 0.58, cx: 0.82, cy: 0.98, a: 0.86, end: 0.64, rgb: [116, 226, 214] },
    { rx: 0.6, ry: 0.5, cx: 0, cy: 0.92, a: 0.82, end: 0.62, rgb: [178, 148, 255] },
  ],
  linear: [[0, [229, 237, 251]], [0.48, [216, 226, 246]], [1, [223, 231, 247]]],
}

// 卡片参数：与 theme.source.css 的 v6.0 段一一对应
const CARD = {
  fillWhite: 0.04,
  ramp: { hiA: 0.12, hiEnd: 0.42, loA: 0.18, loFrom: 0.55 },
  darkCorner: { rx: 0.55, ry: 0.45, cx: 1, cy: 1, a: 0.14, end: 0.7 },
  streak: { deg: 115, center: 0.2, half: 0.06, a: 0.35 },
  glintSoft: { rx: 0.4, ry: 0.28, cx: 0.1, cy: -0.02, a: 0.5, end: 0.9 },
  glintHot: { rx: 0.13, ry: 0.075, cx: 0.06, cy: 0.01, a: 0.95, end: 0.62 },
}

const lerpStops = (stops, t) => {
  for (let i = 1; i < stops.length; i += 1) {
    const [p1, c1] = stops[i]
    const [p0, c0] = stops[i - 1]
    if (t <= p1) {
      const k = (t - p0) / (p1 - p0)
      return c0.map((v, j) => v + (c1[j] - v) * k)
    }
  }
  return stops[stops.length - 1][1]
}

const backdrop = (x, y) => {
  let rgb = lerpStops(AURORA.linear, y)
  for (let i = AURORA.radials.length - 1; i >= 0; i -= 1) {
    const g = AURORA.radials[i]
    const d = Math.sqrt(((x - g.cx) / g.rx) ** 2 + ((y - g.cy) / g.ry) ** 2)
    rgb = over(rgb, g.rgb, d >= g.end ? 0 : g.a * (1 - d / g.end))
  }
  return rgb
}

const radialAlpha = (x, y, g) =>
  g.a * (1 - clamp01(Math.sqrt(((x - g.cx) / g.rx) ** 2 + ((y - g.cy) / g.ry) ** 2) / g.end))
const bandAlpha = (x, y, g) => {
  const d = Math.abs(axisPos(x, y, g.deg) - g.center)
  return d >= g.half ? 0 : g.a * (1 - d / g.half)
}

const cardAt = (x, y) => {
  let rgb = over(backdrop(x, y), [255, 255, 255], CARD.fillWhite)
  const t = axisPos(x, y, 135)
  if (t < CARD.ramp.hiEnd) rgb = over(rgb, [255, 255, 255], CARD.ramp.hiA * (1 - t / CARD.ramp.hiEnd))
  if (t > CARD.ramp.loFrom) {
    rgb = over(rgb, [15, 23, 42], (CARD.ramp.loA * (t - CARD.ramp.loFrom)) / (1 - CARD.ramp.loFrom))
  }
  rgb = over(rgb, [15, 23, 42], radialAlpha(x, y, CARD.darkCorner))
  rgb = over(rgb, [255, 255, 255], bandAlpha(x, y, CARD.streak))
  rgb = over(rgb, [255, 255, 255], radialAlpha(x, y, CARD.glintSoft))
  return over(rgb, [255, 255, 255], radialAlpha(x, y, CARD.glintHot))
}

const sample = () => {
  const deltas = []
  let brighter = 0
  let worstContrast = 99
  const N = 96
  const M = 40
  for (let iy = 0; iy < M; iy += 1) {
    for (let ix = 0; ix < N; ix += 1) {
      const x = (ix + 0.5) / N
      const y = (iy + 0.5) / M
      const bg = backdrop(x, y)
      const c = cardAt(x, y)
      const d = lumOf(c) - lumOf(bg)
      deltas.push(d)
      if (d > 1) brighter += 1
      worstContrast = Math.min(worstContrast, contrast(c, [22, 35, 61]))
    }
  }
  deltas.sort((a, b) => a - b)
  return {
    median: deltas[Math.floor(deltas.length * 0.5)],
    p05: deltas[Math.floor(deltas.length * 0.05)],
    max: deltas[deltas.length - 1],
    brighterPct: (brighter / deltas.length) * 100,
    worstContrast,
  }
}

test('卡片整体比背景暗，且暗得够明显', () => {
  const s = sample()
  assert.ok(s.median <= -20, `卡片中位亮度差应 <= -20，实际 ${s.median.toFixed(1)}`)
  assert.ok(s.p05 <= -25, `95% 分位亮差应 <= -25，实际 ${s.p05.toFixed(1)}`)
})

test('只有一小片高光比背景亮', () => {
  const s = sample()
  assert.ok(s.brighterPct <= 8, `比背景亮的面积应 <= 8%，实际 ${s.brighterPct.toFixed(1)}%`)
  assert.ok(s.max > 30, `高光峰值应明显高于背景，实际 ${s.max.toFixed(1)}`)
})

test('正文在最亮处仍满足 4.5:1 对比度', () => {
  const s = sample()
  assert.ok(s.worstContrast >= 4.5, `最差对比度应 >= 4.5，实际 ${s.worstContrast.toFixed(2)}`)
})
