// 把皮肤中心的手写皮肤（../skin.css 源）机械改造成可参数化的主题样式源。
//
// 做四件事（每一步都断言命中数，改坏会直接报错而不是默默生成错样式）：
//   1. 浅/深背板 5 层渐变 → var(--gt-bg-light) / var(--gt-bg-dark)
//   2. 背板字面量 blur(14px) → 跟随磨砂度
//   3. 其余 backdrop-filter 字面量 blur(Npx) → 按 24px 基准换算成 --gt-blur 比例
//   4. 玻璃底色/高光/描边/圆角的字面量 alpha → 乘上用户参数倍率
//
// 输出 src/theme.css（运行时由 scripts/build.mjs 内联进 lib/client.js）。
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, '..')
const SRC = process.env.GLASS_SKIN_SRC ||
  'C:\\Users\\32346\\.dsh\\skins\\glass\\skin.css'
const OUT = join(repo, 'src/theme.css')

let css = readFileSync(SRC, 'utf8')
const stats = {}

const swap = (text, from, to, expected, label) => {
  const n = text.split(from).length - 1
  if (n !== expected) throw new Error(`${label}: expected ${expected} occurrences, found ${n}`)
  stats[label] = n
  return text.split(from).join(to)
}

// ---- 1) 背板 ----
const LIGHT_OLD = `  background-image:
    radial-gradient(78vw 62vw at 8% -12%, rgba(122, 162, 255, 0.95), transparent 64%),
    radial-gradient(70vw 56vw at 92% 2%, rgba(255, 168, 196, 0.88), transparent 62%),
    radial-gradient(64vw 58vw at 82% 98%, rgba(116, 226, 214, 0.86), transparent 64%),
    radial-gradient(60vw 50vw at 0% 92%, rgba(178, 148, 255, 0.82), transparent 62%),
    linear-gradient(180deg, #e5edfb 0%, #d8e2f6 48%, #dfe7f7 100%);`
const DARK_OLD = `  background-image:
    radial-gradient(72vw 58vw at 12% -8%, rgba(58, 86, 196, 0.72), transparent 62%),
    radial-gradient(66vw 52vw at 88% 6%, rgba(140, 58, 120, 0.56), transparent 60%),
    radial-gradient(62vw 54vw at 78% 94%, rgba(28, 110, 120, 0.60), transparent 62%),
    radial-gradient(58vw 48vw at 4% 88%, rgba(86, 60, 150, 0.55), transparent 60%),
    linear-gradient(180deg, #0a1020 0%, #0b1223 50%, #080d19 100%);`
css = swap(css, LIGHT_OLD, '  background-image: var(--gt-bg-light);', 1, '背板-浅色')
css = swap(css, DARK_OLD, '  background-image: var(--gt-bg-dark);', 1, '背板-深色')

// ---- 2) 背板字面量 blur ----
css = swap(css, 'blur(14px)', 'blur(calc(var(--glass-blur) * 0.7))', 3, '背板 blur(14px)')

// ---- 3) 其余 backdrop-filter 字面量 blur → 按 24px 基准换算 ----
let scaled = 0
css = css
  .split(/\r?\n/)
  .map((line) => {
    const prop =
      /^\s*(?:-webkit-)?backdrop-filter:\s*blur\(\d+px\)/.test(line) ||
      /^\s*--dsw-(?:menu-backdrop-filter|mask-blur):\s*blur\(\d+px\)/.test(line)
    if (!prop) return line
    return line.replace(/blur\((\d+)px\)/g, (_m, n) => {
      scaled += 1
      return `blur(calc(var(--gt-blur) * ${(Number(n) / 24).toFixed(4)}))`
    })
  })
  .join('\n')
if (scaled !== 14) throw new Error(`backdrop blur: expected 14 declarations, found ${scaled}`)
stats['backdrop blur 换算'] = scaled

// ---- 4) 玻璃材质数值参数化 ----
const FILL_VARS = new Set([
  '--glass-tint', '--glass-tint-strong', '--glass-composer-fill',
  '--dsw-alias-bg-base', '--dsw-alias-bg-layer-1', '--dsw-alias-bg-layer-2', '--dsw-alias-bg-layer-3',
  '--panel-fill', '--panel-fill-strong', '--card-fill', '--card-fill-strong', '--code-fill',
])
const GLARE_VARS = new Set([
  '--glass-composer-glare', '--glass-composer-glare-2', '--glass-sheen', '--glass-sheen-soft',
  '--panel-hi', '--card-hi',
])
const RIM_VARS = new Set(['--glass-composer-rim'])
const RADIUS_VARS = new Map([
  ['--panel-radius', ['24', '18']],
  ['--card-radius', ['18', '18']],
  ['--card-radius-sm', ['14', '18']],
])

let fillN = 0
let glareN = 0
let rimN = 0
let radiusN = 0
let blurTokenN = 0
const lines = css.split(/\r?\n/)
const out = lines.map((line) => {
  // 4.1 半径：<var>: Npx → calc(Npx * --gt-radius-k)
  const radius = line.match(/^(\s*)(--panel-radius|--card-radius|--card-radius-sm)\s*:\s*(\d+)px;/)
  if (radius) {
    radiusN += 1
    return `${radius[1]}${radius[2]}: calc(${radius[3]}px * var(--gt-radius-k, 1));`
  }
  // 4.2 模糊 token 本身
  if (/^\s*--glass-blur:\s*20px;/.test(line)) {
    blurTokenN += 1
    return '  --glass-blur: var(--gt-blur, 24px);'
  }
  if (/^\s*--glass-card-blur:\s*12px;/.test(line)) {
    blurTokenN += 1
    return '  --glass-card-blur: calc(var(--gt-blur, 24px) * 0.5);'
  }
  // 4.3 底色 / 高光 / 描边的 alpha
  const m = line.match(/^(\s*)(--[a-z0-9-]+)\s*:\s*rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\);(.*)$/)
  if (m) {
    const [, indent, name, r, g, b, alpha, rest] = m
    const a = Number(alpha)
    let k = null
    if (FILL_VARS.has(name) && a < 0.8) { k = 'fill'; fillN += 1 }
    else if (GLARE_VARS.has(name) && a < 0.8) { k = 'glare'; glareN += 1 }
    else if (RIM_VARS.has(name)) { k = 'rim'; rimN += 1 }
    if (k) {
      const factor = k === 'fill' ? 'var(--gt-fill-k, 1)' : k === 'glare' ? 'var(--gt-glare-k, 1)' : 'var(--gt-rim-k, 1)'
      return `${indent}${name}: rgba(${r}, ${g}, ${b}, calc(${a} * ${factor}));${rest}`
    }
  }
  return line
})
css = out.join('\n')
stats['底色 alpha'] = fillN
stats['高光 alpha'] = glareN
stats['描边 alpha'] = rimN
stats['圆角'] = radiusN
stats['模糊 token'] = blurTokenN
if (fillN < 20) throw new Error(`fill alpha: 命中过少 (${fillN})，检查变量名单`)
if (glareN < 8) throw new Error(`glare alpha: 命中过少 (${glareN})`)
if (rimN < 2) throw new Error(`rim alpha: 命中过少 (${rimN})`)
if (radiusN !== 3) throw new Error(`radius: expected 3, found ${radiusN}`)
if (blurTokenN !== 2) throw new Error(`blur token: expected 2, found ${blurTokenN}`)

const leftovers = {
  'data-dsh-skin': (css.match(/data-dsh-skin/g) || []).length,
  '未替换占位符': (css.match(/__[A-Z_]+__/g) || []).length,
  '字面量 blur(Npx)': (css.match(/blur\(\d+px\)/g) || []).length,
  'url(': (css.match(/url\(/g) || []).length,
}

const header = `/* 由 scripts/make-theme-css.mjs 从皮肤中心的 glass 皮肤生成，请勿手改。 */
`
writeFileSync(OUT, header + css, 'utf8')
console.log(`theme.css written: ${OUT}`)
console.log(`bytes=${Buffer.byteLength(header + css, 'utf8')} lines=${(header + css).split('\n').length}`)
console.log('stats', JSON.stringify(stats))
console.log('leftovers', JSON.stringify(leftovers))