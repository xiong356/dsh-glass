// 构建：把 src/theme.css 与 src/presets.js 内联进 lib/client.js
// lib/client.js 是 DSH 客户端模块（window.__ModuleLoader__.load 形式），不能用 import。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, '..')
const read = (rel) => readFileSync(join(repo, rel), 'utf8')

const pkg = JSON.parse(read('package.json'))
const { PRESETS, CUSTOM_PRESET } = await import(pathToFileURL(join(repo, 'src/presets.js')).href)
const themeCss = read('src/theme.css')
let body = read('src/client.body.js')

// 模板字面量里必须转义反斜杠、反引号和 ${，否则 CSS / JSON 会炸。
const tpl = (s) => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')

const replacements = [
  ['__THEME_CSS__', () => JSON.stringify(tpl(themeCss))],
  ['__PRESETS__', () => JSON.stringify(JSON.stringify(PRESETS))],
  ['__CUSTOM_PRESET__', () => JSON.stringify(JSON.stringify(CUSTOM_PRESET))],
  ['__VERSION__', () => JSON.stringify(pkg.version)],
  ['__PACKAGE_NAME__', () => JSON.stringify(pkg.name)],
]
for (const [token, make] of replacements) {
  if (!body.includes(token)) throw new Error(`client.body.js 缺少占位符 ${token}`)
  body = body.replace(token, make)
}

// 与官方客户端包一致的包装：factory 里提供 module/exports，最后返回 module.exports。
const out = `// 本文件由 scripts/build.mjs 生成，请不要手改；源文件：src/client.body.js + src/theme.css
window.__ModuleLoader__.load({
  id: ${JSON.stringify(pkg.name)},
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
${body}
    return module.exports;
  },
})
`

mkdirSync(join(repo, 'lib'), { recursive: true })
writeFileSync(join(repo, 'lib/client.js'), out, 'utf8')
console.log(`lib/client.js written: ${Buffer.byteLength(out, 'utf8')} bytes`)