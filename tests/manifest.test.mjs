// 打包前的自检：不联网、不依赖 DSH，纯 Node 就能跑。
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'
import test from 'node:test'

const repo = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => readFileSync(join(repo, rel), 'utf8')
const pkg = JSON.parse(read('package.json'))

test('package.json 基本字段', () => {
  assert.equal(pkg.name, '@xiong356/dsh-glass-theme')
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/)
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.main, 'lib/index.js')
  assert.equal(pkg.license, 'MIT')
})

test('package.json 的 DSH 清单', () => {
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.equal(pkg.dsh.client.inject, undefined, 'client bundle 不得声明 inject：宿主会等待一个不存在的客户端模块 id，导致插件静默不加载')
  assert.match(pkg.engines.dsh, /0\.2\.2/)
  assert.ok(pkg.files.includes('lib'))
  assert.ok(pkg.files.includes('cordis.patch.yml'))
})

test('cordis.patch.yml 注册了插件', () => {
  const patch = read('cordis.patch.yml')
  assert.match(patch, /-?\s*insert:/)
  assert.match(patch, /id:\s*glass-theme/)
  assert.match(patch, /name:\s*["']@xiong356\/dsh-glass-theme["']/)
})

test('宿主入口导出 name 与 apply', async () => {
  const mod = await import(pathToFileURL(join(repo, 'lib/index.js')).href)
  assert.equal(mod.name, 'glass-theme')
  assert.equal(typeof mod.apply, 'function')
})

test('客户端包是 ModuleLoader 形式且内联了主题', () => {
  const client = read('lib/client.js')
  assert.ok(client.startsWith('// 本文件由 scripts/build.mjs 生成'))
  assert.match(client, /window\.__ModuleLoader__\.load\(\{/)
  assert.ok(client.includes(`id: ${JSON.stringify(pkg.name)}`), 'client bundle 的模块 id 必须是包名')
  assert.match(client, /settings\.section/)
  for (const marker of ['--gt-fill-k', '--gt-blur', '--gt-bg-light']) {
    assert.ok(client.includes(marker), `client.js 缺少 ${marker}`)
  }
  for (const preset of ['aurora', 'neon', 'stainedglass']) {
    assert.ok(client.includes(preset), `client.js 缺少预设 ${preset}`)
  }
})

test('主题样式没有远程资源与 @import', () => {
  const css = read('src/theme.css').replace(/\/\*[\s\S]*?\*\//g, '')
  assert.ok(!/@import/.test(css), 'theme.css 不允许 @import')
  assert.ok(!/url\(\s*['"]?https?:/.test(css), 'theme.css 不允许远程 URL')
})

test('主题样式的参数化变量齐全', () => {
  const css = read('src/theme.css')
  for (const token of [
    'var(--gt-fill-k, 1)',
    'var(--gt-glare-k, 1)',
    'var(--gt-rim-k, 1)',
    'var(--gt-radius-k, 1)',
    'var(--gt-blur, 24px)',
    'var(--gt-sat, 175%)',
    'var(--gt-bg-light)',
    'var(--gt-bg-dark)',
  ]) {
    assert.ok(css.includes(token), `theme.css 缺少 ${token}`)
  }
})

test('背景预设结构完整', async () => {
  const mod = await import(pathToFileURL(join(repo, 'src/presets.js')).href)
  assert.deepEqual(mod.PRESETS.map((preset) => preset.id), ['aurora', 'neon', 'stainedglass'])
  for (const preset of mod.PRESETS) {
    assert.ok(preset.id && preset.zh && preset.en)
    assert.ok(preset.swatch.includes('gradient('), `${preset.id}.swatch 缺少渐变缩略图`)
    assert.equal(preset.light, undefined, '程序背景不再保留旧的 light 渐变')
    assert.equal(preset.dark, undefined, '程序背景不再保留旧的 dark 渐变')
  }
  assert.equal(mod.CUSTOM_PRESET.id, 'custom')
})

test('两套高光方案的样式与程序背景都已内联', () => {
  const css = read('src/theme.css')
  const client = read('lib/client.js')
  for (const token of [
    'data-gt-mode="a"',
    'data-gt-mode="c"',
    'data-gt-webgl="on"',
  ]) {
    assert.ok(css.includes(token), `theme.css 缺少 ${token}`)
  }
  for (const token of [
    'function paintAurora',
    'function paintNeon',
    'function paintStainedGlass',
    'function applyGLMode',
  ]) {
    assert.ok(client.includes(token), `client.js 缺少 ${token}`)
  }
  assert.ok(!css.includes('data-gt-mode="b"'), 'theme.css 不应再包含已移除的 02')
  assert.ok(!client.includes('applyEdgeMode'), 'client.js 不应再包含 02 滤镜')
})

test('声明文件齐全', () => {
  for (const file of ['README.md', 'README.zh-CN.md', 'CHANGELOG.md', 'LICENSE', 'icon.svg', 'lib/index.js', 'lib/client.js']) {
    assert.ok(existsSync(join(repo, file)), `缺少 ${file}`)
  }
})

test('每个高光方案的独立滑杆模型已经内联', () => {
  const client = read('lib/client.js')
  assert.ok(client.includes('MODE_SLIDERS'), 'client.js 缺少按方案切换的参数表')
  for (const label of [
    '背景模糊', '背景饱和度', '高光 / 高光边',
    '毛玻璃半径', '折射强度', '菲涅尔高光',
  ]) {
    assert.ok(client.includes(label), `client.js 缺少方案滑杆“${label}”`)
  }
  for (const key of ['aBlur', 'aSat', 'aHi', 'cBlur', 'cRefract', 'cHi']) {
    assert.ok(client.includes(key), `client.js 缺少分方案字段 ${key}`)
  }
})

test('schema 8 每方案外观默认与无缝背景已内联，背景不再叠白纱/暗角', () => {
  const client = read('lib/client.js')
  for (const token of [
    'const STATE_SCHEMA = 8',
    'aOpacity: 50', 'aRadius: 18', 'cOpacity: 50', 'cRadius: 18',
    'aInputOpacity: 50', 'aInputBlur: 18', 'cInputOpacity: 50', 'cInputBlur: 13',
    'const FILL_CURVE = 2.74', 'function fillKFor',
    "a: { opacity: 'aOpacity', radius: 'aRadius', inputOpacity: 'aInputOpacity', inputBlur: 'aInputBlur' }",
    "c: { opacity: 'cOpacity', radius: 'cRadius', inputOpacity: 'cInputOpacity', inputBlur: 'cInputBlur' }",
    'withLegacyAppearance',
  ]) assert.ok(client.includes(token), `client.js 缺少 ${token}`)
  assert.ok(!client.includes('rgba(247, 251, 255, 0.70)'), 'resolveBackground 不应再叠浅色提亮纱')
  assert.ok(!client.includes('u_light'), 'WebGL shader 不应再有浅色提亮系数 u_light')
  assert.ok(client.includes('return texture2D(u_bg, q).rgb'), 'bgAt 应原图直出')
})

test('两套高光方案与输入框独立参数继续保留，02 边缘折射已移除', () => {
  const client = read('lib/client.js')
  const css = read('src/theme.css')
  for (const token of [
    'u_inputBlur', 'u_inputFill',
    'aInputOpacity', 'cInputBlur',
    '--gt-input-fill-k', '--gt-input-blur', '--gt-input-white',
  ]) {
    assert.ok(client.includes(token), `client.js 缺少 ${token}`)
  }
  for (const token of ['--gt-input-fill-k', '--gt-input-blur', '--gt-input-white']) {
    assert.ok(css.includes(token), `theme.css 缺少 ${token}`)
  }
  assert.ok(client.includes('float whiteAmt = (kind < 0.5) ? clamp((useFill - 1.0) / 5.68, 0.0, 1.0) : 0.0;'), 'WebGL 输入框白色必须交给 DOM 层，不能在 canvas 内覆白')
  assert.ok(css.includes('background-color: rgba(255, 255, 255, var(--gt-input-white, 0)) !important'), '03 输入卡缺少位于滚动正文之上的 DOM 白底')
  assert.ok(client.includes("root.style.setProperty('--gt-msg-fill-k', String(inputFillK))"), '回复内容不透明度必须跟随当前方案的输入框 fillK')
  assert.ok(!client.includes('msgOpacity: 31'), '旧的独立回复内容不透明度默认值应已移除')
  assert.ok(!client.includes('value: state.msgOpacity'), '设置页回复内容的不透明度滑杆必须绑定输入框值')
  assert.ok(
    css.includes('--dsw-alias-bg-base: transparent !important;'),
    '右侧栏内层插件必须停止重复叠加 --dsw-alias-bg-base 大白底',
  )
  assert.ok(
    css.includes('max-width: 100% !important;') && css.includes('data-sidebar-right-panel'),
    '右侧栏插件面板必须跟随宿主列宽，不能溢出盖住聊天区',
  )
  for (const token of ['bRefract', 'bDisp', 'bBlur', 'bOpacity', 'bRadius', 'bInputOpacity', 'bInputBlur']) {
    assert.ok(!client.includes(token), `client.js 不应再包含 ${token}`)
  }
  for (const token of ['--gt-edge-filter', '--gt-disp', 'data-gt-mode="b"']) {
    assert.ok(!css.includes(token), `theme.css 不应再包含 ${token}`)
  }
})
