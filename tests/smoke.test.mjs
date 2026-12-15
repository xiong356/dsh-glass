// 冒烟测试：在 Node 里用最小 DOM 替身执行构建产物，确认 apply() 能跑通、
// 样式被注入、参数被写入、设置页被注册。不是浏览器测试，但能挡住绝大多数集成错误。
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import vm from 'node:vm'
import test from 'node:test'

const repo = join(dirname(fileURLToPath(import.meta.url)), '..')
const code = readFileSync(join(repo, 'lib/client.js'), 'utf8')

function makeEnv() {
  const styleNodes = []
  const rootProps = new Map()
  const rootAttrs = new Map()
  const bodyAttrs = new Map()
  const registered = []
  let loadOpts = null

  const makeEl = (tagName) => ({
    tagName,
    id: '',
    type: '',
    textContent: '',
    style: { cssText: '' },
    children: [],
    appendChild(child) {
      this.children.push(child)
      return child
    },
    remove() {},
    addEventListener() {},
    setAttribute(name, value) {
      this[name] = value
    },
  })

  const document = {
    documentElement: {
      style: {
        setProperty(name, value) {
          rootProps.set(name, value)
        },
        removeProperty(name) {
          rootProps.delete(name)
        },
      },
      setAttribute(name, value) {
        rootAttrs.set(name, value)
      },
      getAttribute(name) {
        return rootAttrs.has(name) ? rootAttrs.get(name) : null
      },
      removeAttribute(name) {
        rootAttrs.delete(name)
      },
      hasAttribute(name) {
        return rootAttrs.has(name)
      },
    },
    head: {
      appendChild(node) {
        styleNodes.push(node)
        return node
      },
    },
    body: {
      appendChild: (node) => node,
      setAttribute(name, value) {
        bodyAttrs.set(name, value)
      },
      getAttribute(name) {
        return bodyAttrs.has(name) ? bodyAttrs.get(name) : null
      },
      removeAttribute(name) {
        bodyAttrs.delete(name)
      },
    },
    getElementById() {
      return null
    },
    createElement(tagName) {
      return makeEl(tagName)
    },
    querySelector() {
      return null
    },
  }

  const storage = new Map()
  const window = {
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    __ModuleLoader__: {
      load(opts) {
        loadOpts = opts
      },
    },
  }

  const React = {
    createElement: (type, props, ...children) => ({ type, props: { ...(props || {}), children } }),
    useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
    useEffect: () => {},
    useRef: (value) => ({ current: value === undefined ? null : value }),
    Fragment: 'Fragment',
  }

  const context = {
    window,
    document,
    console,
    React,
    require(id) {
      if (id === 'react') return React
      throw new Error(`未 stub 的模块: ${id}`)
    },
    Promise,
    Math,
    JSON,
    String,
    Number,
    Boolean,
    Object,
    Array,
    Symbol,
    Error,
    Map,
    Set,
    Date,
    setTimeout,
    clearTimeout,
  }
  return { context, styleNodes, rootProps, rootAttrs, bodyAttrs, registered, getLoadOpts: () => loadOpts, storage }
}

function loadBundle(env) {
  vm.createContext(env.context)
  vm.runInContext(code, env.context, { filename: 'lib/client.js' })
  const opts = env.getLoadOpts()
  assert.ok(opts, '没有调用 window.__ModuleLoader__.load')
  assert.equal(opts.id, 'dsh-glass-theme')
  assert.equal(typeof opts.factory, 'function')
  const exports = opts.factory(env.context.require)
  return exports
}

test('客户端包注册到 ModuleLoader 并导出 apply', () => {
  const env = makeEnv()
  const exports = loadBundle(env)
  assert.equal(exports.name, 'dsh-glass-theme')
  assert.equal(typeof exports.apply, 'function')
})

test('apply 注入样式、写入参数变量并注册设置页', () => {
  const env = makeEnv()
  const exports = loadBundle(env)
  const registrations = []
  exports.apply({
    slots: {
      register(opts, component) {
        registrations.push({ opts, component })
      },
    },
  })

  assert.equal(env.styleNodes.length, 1, '应注入一个 <style>')
  const style = env.styleNodes[0]
  assert.equal(style.id, 'dsh-glass-theme-style')
  assert.ok(style.textContent.includes('backdrop-filter'), '样式内容应包含玻璃规则')
  assert.ok(style.textContent.length > 40000, '样式内容长度异常')

  assert.equal(env.rootAttrs.get('data-dsh-glass'), '')
  assert.equal(env.rootProps.get('--gt-fill-k'), '1', '默认不透明度 50% 应映射为 1')
  assert.equal(env.rootProps.get('--gt-blur'), '24px')
  // Node 替身没有 Canvas 2D；程序背景会退回纯渐变底，但仍必须写入且可读。
  assert.ok(env.rootProps.get('--gt-bg-light').includes('linear-gradient'))
  assert.ok(env.rootProps.get('--gt-bg-dark').includes('linear-gradient'))
  assert.equal(env.rootAttrs.get('data-gt-mode'), 'a', '默认应启用分层背滤')
  assert.equal(env.rootProps.get('--gt-input-fill-k'), '1', '默认输入框不透明度 50% 应映射为 1')
  assert.equal(env.rootProps.get('--gt-input-blur'), '18px', '默认输入框磨砂 18px')

  assert.equal(registrations.length, 1)
  assert.equal(registrations[0].opts.name, 'settings.section')
  assert.equal(registrations[0].opts.id, 'glass-theme')
  assert.equal(registrations[0].opts.label(), '玻璃主题')
  assert.equal(typeof registrations[0].component, 'function')
})

test('apply 在槽缺失时降级且不抛错', () => {
  const env = makeEnv()
  const exports = loadBundle(env)
  assert.doesNotThrow(() => exports.apply({}))
  assert.equal(env.styleNodes.length, 1, '降级时样式仍应注入')
})

test('dispose 移除样式与作用域属性', () => {
  const env = makeEnv()
  const exports = loadBundle(env)
  exports.apply({ slots: { register() {} } })
  assert.doesNotThrow(() => exports.dispose())
  assert.equal(env.rootAttrs.has('data-dsh-glass'), false)
})

test('已保存的设置在 apply 时被读回', () => {
  const env = makeEnv()
  env.storage.set(
    'dsh-glass-theme:v1',
    JSON.stringify({ enabled: true, preset: 'ocean', opacity: 80, blur: 32, glare: 100, rim: 40, radius: 26 }),
  )
  const exports = loadBundle(env)
  exports.apply({ slots: { register() {} } })
  // schema 5 起 --gt-fill-k = (opacity / 50) ^ 2.74：80 → 1.6^2.74 ≈ 3.625，两个方案都继承旧全局值。
  assert.equal(env.rootProps.get('--gt-fill-k'), String(Math.pow(80 / 50, 2.74)))
  // schema 4 起磨砂拆分为各方案自己的参数；旧 v1 的 blur/glare/rim 不再覆盖新默认值。
  assert.equal(env.rootProps.get('--gt-blur'), '24px')
  assert.equal(env.rootProps.get('--gt-sat'), '165%')
  assert.ok(env.rootProps.get('--gt-bg-light').includes('linear-gradient'))
  // v1 设置被迁移到 v2 key
  assert.ok(env.storage.has('dsh-glass-theme:v2'))
  const saved = JSON.parse(env.storage.get('dsh-glass-theme:v2'))
  assert.equal(saved.schemaVersion, 6)
  assert.equal(saved.aOpacity, 80)
  assert.equal(saved.cOpacity, 80)
  assert.equal(saved.aRadius, 26)
  assert.equal(saved.cRadius, 26)
  assert.equal(saved.aBlur, 24)
  assert.equal(saved.cRefract, 18)
  assert.equal(saved.bOpacity, 80, '旧全局 opacity 也应继承给恢复的 02')
  assert.equal(saved.bRadius, 26, '旧全局 radius 也应继承给恢复的 02')
  assert.equal(saved.bRefract, 30, '02 自己的默认折射参数应保留')
  assert.equal(saved.aInputOpacity, 50)
  assert.equal(saved.cInputBlur, 13)
  assert.equal(saved.blur, undefined, '旧全局 blur 不应残留在新状态里')
  assert.equal(saved.opacity, undefined, '旧全局 opacity 不应残留在新状态里')
})

test('v1 里的退化组合（100/0/0/0/0）迁移时被重置为正常默认', () => {
  const env = makeEnv()
  env.storage.set(
    'dsh-glass-theme:v1',
    JSON.stringify({ enabled: true, preset: 'aurora', opacity: 100, blur: 0, glare: 0, rim: 0, radius: 0 }),
  )
  const exports = loadBundle(env)
  exports.apply({ slots: { register() {} } })
  assert.equal(env.rootProps.get('--gt-fill-k'), '1', '默认 50% 不透明度 → fill-k 1')
  assert.equal(env.rootProps.get('--gt-blur'), '24px')
  assert.equal(env.rootProps.get('--gt-glare-k'), '1')
  assert.equal(env.rootProps.get('--gt-rim-k'), '1')
  assert.equal(env.rootProps.get('--gt-radius-k'), '1')
})

test('不透明度 0% 完全透明、50% 为原观感、100% 让浅色面板撞到 1', () => {
  for (const [opacity, expected] of [
    [0, 0],
    [50, 1],
    [25, Math.pow(0.5, 2.74)],
    [100, Math.pow(2, 2.74)],
  ]) {
    const env = makeEnv()
    env.storage.set('dsh-glass-theme:v2', JSON.stringify({ enabled: true, preset: 'aurora', opacity, schemaVersion: 3 }))
    const exports = loadBundle(env)
    exports.apply({ slots: { register() {} } })
    assert.equal(env.rootProps.get('--gt-fill-k'), String(expected), `opacity=${opacity}`)
  }
  assert.ok(Math.pow(2, 2.74) * 0.15 > 1, '100% 时浅色面板底色 alpha 应到 1（不透明白）')
})

test('回复内容参数独立写入，不受面板参数影响', () => {
  const env = makeEnv()
  env.storage.set(
    'dsh-glass-theme:v2',
    JSON.stringify({ enabled: true, preset: 'aurora', opacity: 50, msgOpacity: 30, msgBlur: 4, schemaVersion: 3 }),
  )
  const exports = loadBundle(env)
  exports.apply({ slots: { register() {} } })
  assert.equal(env.rootProps.get('--gt-msg-fill-k'), '0.3')
  assert.equal(env.rootProps.get('--gt-msg-blur'), '4px')
  assert.equal(env.rootProps.get('--gt-fill-k'), '1', '面板 fill-k 仍是 50% 那档')
  assert.equal(env.rootProps.get('--gt-blur'), '24px', '面板磨砂仍是默认值')
})

test('输入框不透明度 / 磨砂度按方案独立写入，不串用面板变量', () => {
  const base = {
    enabled: true,
    preset: 'aurora',
    schemaVersion: 6,
    aOpacity: 28, aBlur: 0, aInputOpacity: 25, aInputBlur: 10,
    bOpacity: 77, bBlur: 5, bInputOpacity: 60, bInputBlur: 20,
    cOpacity: 33, cBlur: 9, cInputOpacity: 100, cInputBlur: 0,
  }
  for (const [mode, expected] of [
    ['a', { fill: String(Math.pow(25 / 50, 2.74)), blur: '10px', panelFill: String(Math.pow(28 / 50, 2.74)), panelBlur: '0px' }],
    ['b', { fill: String(Math.pow(60 / 50, 2.74)), blur: '20px', panelFill: String(Math.pow(77 / 50, 2.74)), panelBlur: '5px' }],
    ['c', { fill: String(Math.pow(100 / 50, 2.74)), blur: '0px', panelFill: String(Math.pow(33 / 50, 2.74)), panelBlur: '9px' }],
  ]) {
    const env = makeEnv()
    env.storage.set('dsh-glass-theme:v2', JSON.stringify({ ...base, mode }))
    const exports = loadBundle(env)
    exports.apply({ slots: { register() {} } })
    assert.equal(env.rootAttrs.get('data-gt-mode'), mode)
    assert.equal(env.rootProps.get('--gt-input-fill-k'), expected.fill, `${mode} input fill-k`)
    assert.equal(env.rootProps.get('--gt-input-blur'), expected.blur, `${mode} input blur`)
    assert.equal(env.rootProps.get('--gt-fill-k'), expected.panelFill, `${mode} panel fill-k 不被输入框影响`)
    assert.equal(env.rootProps.get('--gt-blur'), expected.panelBlur, `${mode} panel blur 不被输入框影响`)
  }
})

test('输入框 0% 全透、100% 实白，并保留独立滑杆', () => {
  for (const [inputOpacity, expected] of [[0, '0'], [50, '1'], [100, String(Math.pow(2, 2.74))]]) {
    const env = makeEnv()
    env.storage.set('dsh-glass-theme:v2', JSON.stringify({ enabled: true, preset: 'aurora', schemaVersion: 6, aInputOpacity: inputOpacity }))
    const exports = loadBundle(env)
    exports.apply({ slots: { register() {} } })
    assert.equal(env.rootProps.get('--gt-input-fill-k'), expected, `inputOpacity=${inputOpacity}`)
  }
  assert.ok(Math.pow(2, 2.74) * 0.22 > 1, '100% 时输入框浅色填充 alpha 撞到 1')
})

test('旧刻度的回复内容不透明度按 0.31 折算一次并回写 schemaVersion=6', () => {
  const env = makeEnv()
  env.storage.set('dsh-glass-theme:v2', JSON.stringify({ enabled: true, preset: 'aurora', msgOpacity: 100 }))
  const exports = loadBundle(env)
  exports.apply({ slots: { register() {} } })
  assert.equal(env.rootProps.get('--gt-msg-fill-k'), '0.31', '旧 100% 应折算成新 31%')
  const saved = JSON.parse(env.storage.get('dsh-glass-theme:v2'))
  assert.equal(saved.schemaVersion, 6)
  assert.equal(saved.msgOpacity, 31)

  // 已经是新刻度的配置不再二次折算
  const env2 = makeEnv()
  env2.storage.set('dsh-glass-theme:v2', JSON.stringify({ enabled: true, preset: 'aurora', msgOpacity: 100, schemaVersion: 3 }))
  const ex2 = loadBundle(env2)
  ex2.apply({ slots: { register() {} } })
  assert.equal(env2.rootProps.get('--gt-msg-fill-k'), '1')
})

test('dispose 会清掉回复内容参数变量', () => {
  const env = makeEnv()
  const exports = loadBundle(env)
  exports.apply({ slots: { register() {} } })
  exports.dispose()
  assert.equal(env.rootProps.has('--gt-msg-fill-k'), false)
  assert.equal(env.rootProps.has('--gt-msg-blur'), false)
  assert.equal(env.rootProps.has('--gt-input-fill-k'), false)
  assert.equal(env.rootProps.has('--gt-input-blur'), false)
})

test('三个高光方案各用各的默认参数', () => {
  for (const [mode, expected] of [
    ['a', { blur: '24px', sat: '165%', glare: '1', rim: '1', disp: '0.76', inputBlur: '18px' }],
    ['b', { blur: '8px', sat: '158%', glare: '1', rim: '1', disp: '0.76', inputBlur: '8px' }],
    ['c', { blur: '18px', sat: '165%', glare: '1', rim: '1', disp: '0.76', inputBlur: '13px' }],
  ]) {
    const env = makeEnv()
    env.storage.set('dsh-glass-theme:v2', JSON.stringify({ enabled: true, preset: 'aurora', mode, schemaVersion: 4 }))
    const exports = loadBundle(env)
    exports.apply({ slots: { register() {} } })
    assert.equal(env.rootAttrs.get('data-gt-mode'), mode)
    assert.equal(env.rootProps.get('--gt-blur'), expected.blur, `${mode} --gt-blur`)
    assert.equal(env.rootProps.get('--gt-sat'), expected.sat, `${mode} --gt-sat`)
    assert.equal(env.rootProps.get('--gt-glare-k'), expected.glare, `${mode} --gt-glare-k`)
    assert.equal(env.rootProps.get('--gt-rim-k'), expected.rim, `${mode} --gt-rim-k`)
    assert.equal(env.rootProps.get('--gt-disp'), expected.disp, `${mode} --gt-disp`)
    assert.equal(env.rootProps.get('--gt-input-blur'), expected.inputBlur, `${mode} --gt-input-blur`)
    assert.equal(env.rootProps.get('--gt-input-fill-k'), '1', `${mode} --gt-input-fill-k`)
  }
})

test('schema 4 分别读回每个方案自己的三项参数', () => {
  const base = { enabled: true, preset: 'aurora', schemaVersion: 4 }
  const cases = [
    ['a', { aBlur: 30, aSat: 180, aHi: 39 }, { blur: '30px', sat: '180%', glare: '0.5', rim: '0.5' }],
    ['c', { cBlur: 20, cRefract: 30, cHi: 39 }, { blur: '20px', sat: '165%', glare: '0.5', rim: '0.5' }],
  ]
  for (const [mode, extra, expected] of cases) {
    const env = makeEnv()
    env.storage.set('dsh-glass-theme:v2', JSON.stringify({ ...base, mode, ...extra }))
    const exports = loadBundle(env)
    exports.apply({ slots: { register() {} } })
    assert.equal(env.rootAttrs.get('data-gt-mode'), mode)
    assert.equal(env.rootProps.get('--gt-blur'), expected.blur, `${mode} --gt-blur`)
    assert.equal(env.rootProps.get('--gt-sat'), expected.sat, `${mode} --gt-sat`)
    assert.equal(env.rootProps.get('--gt-glare-k'), expected.glare, `${mode} --gt-glare-k`)
    assert.equal(env.rootProps.get('--gt-rim-k'), expected.rim, `${mode} --gt-rim-k`)
  }
})

test('schema 3→6 时旧全局参数不覆盖新的分方案参数，但透明度/圆角被继承', () => {
  const env = makeEnv()
  env.storage.set(
    'dsh-glass-theme:v2',
    JSON.stringify({ enabled: true, preset: 'aurora', mode: 'c', opacity: 50, blur: 32, glare: 100, rim: 40, radius: 18, schemaVersion: 3 }),
  )
  const exports = loadBundle(env)
  exports.apply({ slots: { register() {} } })
  assert.equal(env.rootProps.get('--gt-blur'), '18px', 'c 用 cBlur=18，而非旧 blur=32')
  assert.equal(env.rootProps.get('--gt-sat'), '165%')
  assert.equal(env.rootProps.get('--gt-glare-k'), '1')
  assert.equal(env.rootProps.get('--gt-rim-k'), '1')
  const saved = JSON.parse(env.storage.get('dsh-glass-theme:v2'))
  assert.equal(saved.schemaVersion, 6)
  assert.equal(saved.blur, undefined)
  assert.equal(saved.cOpacity, 50)
  assert.equal(saved.cRadius, 18)
  assert.equal(saved.aOpacity, 50)
  assert.equal(env.rootProps.get('--gt-disp'), '0.76')
})

test('schema 5→6 三个方案的不透明度、圆角与专属参数互不覆盖', () => {
  const base = {
    enabled: true,
    preset: 'aurora',
    schemaVersion: 5,
    aBlur: 20, aSat: 120, aHi: 30,
    cBlur: 9, cRefract: 31, cHi: 60,
    aOpacity: 20, aRadius: 6,
    cOpacity: 88, cRadius: 24,
  }
  for (const [mode, expected] of [
    ['a', { fill: Math.pow(20 / 50, 2.74), radius: 6 / 18, blur: '20px', sat: '120%' }],
    ['c', { fill: Math.pow(88 / 50, 2.74), radius: 24 / 18, blur: '9px', sat: '165%' }],
  ]) {
    const env = makeEnv()
    env.storage.set('dsh-glass-theme:v2', JSON.stringify({ ...base, mode }))
    const exports = loadBundle(env)
    exports.apply({ slots: { register() {} } })
    assert.equal(env.rootAttrs.get('data-gt-mode'), mode)
    assert.equal(env.rootProps.get('--gt-fill-k'), String(expected.fill), `${mode} fill-k`)
    assert.equal(env.rootProps.get('--gt-radius-k'), String(expected.radius), `${mode} radius-k`)
    assert.equal(env.rootProps.get('--gt-blur'), expected.blur, `${mode} blur`)
    assert.equal(env.rootProps.get('--gt-sat'), expected.sat, `${mode} sat`)
    const saved = JSON.parse(env.storage.get('dsh-glass-theme:v2'))
    assert.equal(saved.schemaVersion, 6)
    assert.equal(saved.aOpacity, 20)
    assert.equal(saved.cOpacity, 88)
    assert.equal(saved.bOpacity, 50, 'schema 5 里没有 bOpacity 时恢复为默认 50')
    assert.equal(saved.aInputOpacity, 50)
    assert.equal(saved.bInputBlur, 8)
    assert.equal(saved.cInputBlur, 13)
  }
})

test('schema 4 升级到 6 时把旧全局 opacity/radius 复制到三个方案，并保留 02 自己的参数', () => {
  const env = makeEnv()
  env.storage.set(
    'dsh-glass-theme:v2',
    JSON.stringify({ enabled: true, preset: 'aurora', mode: 'b', opacity: 0, radius: 7, bRefract: 30, schemaVersion: 4 }),
  )
  const exports = loadBundle(env)
  exports.apply({ slots: { register() {} } })
  assert.equal(env.rootAttrs.get('data-gt-mode'), 'b', '恢复后的 02 应直接生效')
  assert.equal(env.rootProps.get('--gt-fill-k'), '0', '旧 opacity=0 应被三个方案继承')
  assert.equal(env.rootProps.get('--gt-radius-k'), String(7 / 18))
  assert.equal(env.rootProps.get('--gt-blur'), '8px')
  const saved = JSON.parse(env.storage.get('dsh-glass-theme:v2'))
  assert.equal(saved.schemaVersion, 6)
  assert.equal(saved.aOpacity, 0)
  assert.equal(saved.cOpacity, 0)
  assert.equal(saved.aRadius, 7)
  assert.equal(saved.cRadius, 7)
  assert.equal(saved.bOpacity, 0)
  assert.equal(saved.bRadius, 7)
  assert.equal(saved.bRefract, 30)
})

test('旧 02（mode=b）的三组参数原样保留，不再回退到分层背滤', () => {
  const env = makeEnv()
  env.storage.set(
    'dsh-glass-theme:v2',
    JSON.stringify({
      enabled: true, preset: 'aurora', mode: 'b', schemaVersion: 5,
      aBlur: 30, aSat: 140, aHi: 50, aOpacity: 22, aRadius: 9,
      bRefract: 41, bDisp: 12, bBlur: 5, bOpacity: 7, bRadius: 31,
      cBlur: 7, cRefract: 10, cHi: 40, cOpacity: 66, cRadius: 20,
    }),
  )
  const exports = loadBundle(env)
  exports.apply({ slots: { register() {} } })
  assert.equal(env.rootAttrs.get('data-gt-mode'), 'b')
  assert.equal(env.rootProps.get('--gt-blur'), '5px')
  assert.equal(env.rootProps.get('--gt-sat'), '158%')
  assert.equal(env.rootProps.get('--gt-fill-k'), String(Math.pow(7 / 50, 2.74)))
  assert.equal(env.rootProps.get('--gt-radius-k'), String(31 / 18))
  assert.equal(env.rootProps.get('--gt-disp'), '0.12')
  const saved = JSON.parse(env.storage.get('dsh-glass-theme:v2'))
  assert.equal(saved.schemaVersion, 6)
  assert.equal(saved.mode, 'b')
  assert.equal(saved.bRefract, 41)
  assert.equal(saved.bDisp, 12)
  assert.equal(saved.bBlur, 5)
  assert.equal(saved.bOpacity, 7)
  assert.equal(saved.bRadius, 31)
  assert.equal(saved.aBlur, 30)
  assert.equal(saved.cBlur, 7)
  assert.equal(saved.cOpacity, 66)
})
