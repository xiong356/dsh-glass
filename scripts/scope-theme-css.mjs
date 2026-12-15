// 把「未加作用域」的主题源样式限定到本插件自己的作用域，并补齐宿主侧运行时契约。
//
// 为什么必须做这一步：
//   宿主 <html> 上没有任何可识别的主题标记，样式表里的
//   `body { background-image: … }`、`[data-dsh-surface="sidebar"] { … }` 是全页生效的，
//   会跟官方主题、皮肤中心、其它主题插件互相覆盖；而且宿主 #root 容器默认是不透明白底，
//   不显式置透明，body 上的渐变永远透不出来（这正是「皮肤中心里好好的、独立插件里全白」
//   的直接原因：皮肤中心的 transformSkinCss 会追加 [id="root"]{background:transparent}）。
//
// 本脚本复刻皮肤中心管线的三步：
//   1. 所有选择器限定到 html[data-dsh-glass]；
//   2. :root 规则额外克隆一份到 html[data-dsh-glass] body（用更高特异性压过宿主同名 token）；
//   3. 追加运行时契约： #root 透明、shiki 变量映射、body 背景 !important。
//
// 输入： src/theme.source.css（干净、无作用域的主题源）
// 输出： src/theme.css（带作用域，供 scripts/build.mjs 内联进 lib/client.js）

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, '..')
const SRC = join(repo, 'src/theme.source.css')
const OUT = join(repo, 'src/theme.css')

const ATTR = 'data-dsh-glass'
const SCOPE = `html[${ATTR}]`

// ---------------------------------------------------------------- CSS 扫描

function matchBrace(css, openIndex) {
  let depth = 0
  let i = openIndex
  let str = null
  let comment = false
  for (; i < css.length; i += 1) {
    const ch = css[i]
    const next = css[i + 1]
    if (comment) {
      if (ch === '*' && next === '/') {
        comment = false
        i += 1
      }
      continue
    }
    if (str) {
      if (ch === '\\') i += 1
      else if (ch === str) str = null
      continue
    }
    if (ch === '/' && next === '*') {
      comment = true
      i += 1
      continue
    }
    if (ch === '"' || ch === "'") {
      str = ch
      continue
    }
    if (ch === '{') depth += 1
    else if (ch === '}') {
      depth -= 1
      if (depth === 0) return i
    }
  }
  throw new Error('CSS 大括号不配对')
}

function splitSelectors(text) {
  const list = []
  let buf = ''
  let depth = 0
  let str = null
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (str) {
      buf += ch
      if (ch === '\\') {
        buf += text[i + 1] || ''
        i += 1
      } else if (ch === str) str = null
      continue
    }
    if (ch === '"' || ch === "'") {
      str = ch
      buf += ch
      continue
    }
    if (ch === '(' || ch === '[') depth += 1
    else if (ch === ')' || ch === ']') depth -= 1
    if (ch === ',' && depth === 0) {
      list.push(buf)
      buf = ''
      continue
    }
    buf += ch
  }
  if (buf.trim()) list.push(buf)
  return list.map((s) => s.trim()).filter(Boolean)
}

function scopeSelector(selector) {
  const s = selector.trim()
  if (!s) return s
  if (s === ':root') return SCOPE
  if (s.startsWith(':root')) return SCOPE + s.slice(5)
  if (s.startsWith('html')) return SCOPE + s.slice(4)
  if (s.startsWith('body')) return `${SCOPE} ${s}`
  if (s.startsWith(':')) return `${SCOPE} ${s}` // 伪类 / 伪元素
  return `${SCOPE} ${s}`
}

const GROUPING = new Set(['media', 'supports', 'layer', 'container', 'document', 'scope'])

function walk(css) {
  let out = ''
  let buf = ''
  let i = 0
  while (i < css.length) {
    const ch = css[i]
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2)
      const stop = end === -1 ? css.length : end + 2
      out += css.slice(i, stop)
      i = stop
      buf = ''
      continue
    }
    if (ch === '{') {
      const end = matchBrace(css, i)
      const prelude = buf.trim()
      const body = css.slice(i + 1, end)
      buf = ''
      if (prelude.startsWith('@')) {
        const name = (prelude.match(/^@([a-zA-Z-]+)/) || [])[1]?.toLowerCase() ?? ''
        if (GROUPING.has(name)) out += `${prelude}{${walk(body)}}`
        else out += `${prelude}{${body}}` // @keyframes / @font-face / @property 原样保留
      } else {
        const selectors = splitSelectors(prelude)
        const scoped = selectors.map(scopeSelector)
        out += `${scoped.join(`,\n`)}{${body}}`
        // 皮肤中心同款：把 :root 令牌再克隆到 body，压过宿主在 body 上写的同名 token
        if (selectors.some((s) => s === ':root' || s.startsWith(':root'))) {
          out += `\n${SCOPE} body{${body}}`
        }
      }
      i = end + 1
      continue
    }
    if (ch === ';') {
      out += `${buf};`
      buf = ''
      i += 1
      continue
    }
    buf += ch
    i += 1
  }
  return out + buf
}

// ---------------------------------------------------------------- 主流程

const source = readFileSync(SRC, 'utf8')

// 校验前先去掉注释，避免注释里「没有 @import」这类说明文字造成误报
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const bare = stripComments(source)
if (/@import\b/.test(bare)) throw new Error('theme.source.css 里不允许 @import')
if (/(^|[^-\w])url\(\s*['"]?(https?:)?\/\//.test(bare)) throw new Error('theme.source.css 里不允许远程 URL')

const scoped = walk(source)

const CONTRACT = `
/* ===== 运行时契约（由 scripts/scope-theme-css.mjs 追加，勿手改） ===== */
/* 宿主 #root 默认不透明；不置透明则 body 背景永远被盖住（皮肤中心靠同一条规则起效） */
${SCOPE} [id="root"] { background: transparent !important; }
/* 宿主把代码块底色写进 --shiki-background，跟随本主题的代码块 token */
${SCOPE} body { --shiki-background: var(--dsw-alias-markdown-code-block); }
/* 背景由本插件接管：!important 用于压过皮肤中心写在 body 内联 style 上的残留背景 */
${SCOPE} body { background-image: var(--gt-bg-light) !important; background-attachment: fixed !important; }
${SCOPE} body[data-ds-dark-theme] { background-image: var(--gt-bg-dark) !important; }
`

const header = `/* 本文件由 scripts/scope-theme-css.mjs 从 src/theme.source.css 生成，请勿手改。 */
/* 作用域：${SCOPE} · 契约： #root 透明 / body 背景接管 / shiki 变量映射 */
`

const output = header + scoped.trimEnd() + '\n' + CONTRACT
writeFileSync(OUT, output, 'utf8')

// ---------------------------------------------------------------- 自检

const problems = []
const scopedBare = stripComments(scoped)
if (/(^|[\s,{>])body\s*\{/.test(scopedBare) && !/html\[data-dsh-glass\]\s+body\s*\{/.test(scopedBare)) {
  problems.push('仍存在未加作用域的 body 选择器')
}
if (/^:root\b/m.test(scopedBare)) problems.push('仍存在未加作用域的 :root')
if (!output.includes(`${SCOPE} [id="root"]`)) problems.push('缺少 #root 透明契约')
if (!output.includes(`--shiki-background`)) problems.push('缺少 shiki 变量映射')

const ruleCount = (scoped.match(/\{/g) || []).length
console.log(`theme.css written: ${OUT}`)
console.log(`bytes=${Buffer.byteLength(output, 'utf8')} rules=${ruleCount} scope=${SCOPE}`)
if (problems.length) {
  console.error('自检失败:')
  for (const p of problems) console.error(` - ${p}`)
  process.exit(1)
}
console.log('自检通过')