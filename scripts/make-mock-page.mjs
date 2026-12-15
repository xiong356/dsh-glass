// 生成一个"像宿主"的验证页：用宿主的真实类名 + 不透明底色，套上主题样式和语义锚点，
// 看主题到底能不能把不透明面板改成玻璃。只用于本地验证，不进包。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, '..')
const theme = readFileSync(join(repo, 'src/theme.css'), 'utf8')
const body = readFileSync(join(repo, 'src/client.body.js'), 'utf8')

// 从 client.body.js 里把 SEMANTIC_RULES 抽出来，保证验证的是同一份规则
const m = body.match(/const SEMANTIC_RULES = \[([\s\S]*?)\n\]/)
if (!m) throw new Error('SEMANTIC_RULES not found')
const rulesSrc = `const SEMANTIC_RULES = [${m[1]}\n]`

const hostCss = `
/* 模拟宿主：布局/会话/侧栏都有不透明底色，考察主题能否盖掉 */
html, body { margin: 0; height: 100%; }
body { background: #ffffff; color: #101828; font: 14px/1.6 "Segoe UI", "Microsoft YaHei", sans-serif; }
/* 宿主 React 的挂载点：默认不透明白底，主题必须让它透明，否则整页被盖住 */
#root { height: 100%; background: #ffffff; }
.mP3x-q_frame { display: flex; height: 100vh; background: var(--dsw-alias-bg-base, #ffffff); }
.mP3x-q_sidebarCol { width: 230px; background: var(--dsw-alias-bg-layer-2, #ffffff); padding: 12px; box-sizing: border-box; }
.mP3x-q_centerCol { flex: 1; background: var(--dsw-alias-bg-layer-1, #ffffff); display: flex; flex-direction: column; }
.mP3x-q_rightbarCol { width: 210px; background: var(--dsw-alias-bg-layer-3, #ffffff); padding: 12px; box-sizing: border-box; }
.an3WzG_root { flex: 1; display: flex; flex-direction: column; background: var(--dsw-alias-bg-base, #ffffff); min-height: 0; }
.an3WzG_scroller { flex: 1; overflow: auto; padding: 16px; }
.an3WzG_composerSeat { padding: 12px 16px 18px; }
[data-composer-card] { border-radius: 16px; padding: 12px 14px; background: var(--dsw-specific-input-major, #f4f5f7); }
.xMeOpW_root { display: flex; flex-direction: column; min-height: 0; flex: 1; }
.xMeOpW_body { padding: 8px 0; }
.card { margin: 8px 0; padding: 10px 12px; border-radius: 12px; background: #ffffff; border: 1px solid rgba(15,23,42,.08); }
.sidebar-item { padding: 8px 10px; border-radius: 10px; margin-bottom: 6px; background: #eef2f9; }
`

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>glass mock host</title>
<style>${hostCss}</style>
<style id="host-tokens">:root {
  --dsw-alias-bg-base: #ffffff;
  --dsw-alias-bg-layer-1: #ffffff;
  --dsw-alias-bg-layer-2: #ffffff;
  --dsw-alias-bg-layer-3: #ffffff;
  --dsw-specific-input-major: #f4f5f7;
  --dsw-alias-bg-mask-1: rgba(15,23,42,.4);
  --dsw-alias-label-primary: #101828;
  --dsw-alias-label-secondary: #475467;
}</style>
<style id="glass-theme">${theme}</style>
</head>
<body>
<div id="root">
<div class="mP3x-q_frame">
  <div class="mP3x-q_sidebarCol" data-slot="sidebar">
    <div class="sidebar-item">新建会话</div>
    <div class="sidebar-item">插件与技能</div>
    <div class="sidebar-item">外观设置</div>
  </div>
  <div class="mP3x-q_centerCol">
    <div class="an3WzG_root" data-slot="conversation">
      <div class="xMeOpW_root">
        <div class="xMeOpW_body" data-conversation-scroll>
          <div class="card">玻璃主题：背景应该透出来，卡片应该是半透明磨砂。</div>
          <div class="card">如果这行下面还是一块纯白，说明帧/列的不透明底色没被盖掉。</div>
          <div class="card">第三块卡片，用来观察面板层叠后的对比度。</div>
        </div>
      </div>
      <div class="an3WzG_composerSeat">
        <div data-slot="conversation.composer">
          <div data-composer-card>问点什么…（这里是输入框）</div>
        </div>
      </div>
    </div>
  </div>
  <div class="mP3x-q_rightbarCol" data-rightbar-col>
    <div class="card">会话信息</div>
  </div>
</div>
</div>
<script>
${rulesSrc}
window.__stamp = function stampSemantics() {
  for (const [selector, name, value] of SEMANTIC_RULES) {
    let nodes = []
    try { nodes = document.querySelectorAll(selector) } catch (e) { continue }
    for (const el of nodes) if (el.getAttribute(name) !== value) el.setAttribute(name, value)
  }
}
var root = document.documentElement
root.style.setProperty('--gt-fill-k', '1')
root.style.setProperty('--gt-blur', '24px')
root.style.setProperty('--gt-glare-k', '1')
root.style.setProperty('--gt-rim-k', '1')
root.style.setProperty('--gt-radius-k', '1')
root.style.setProperty('--gt-bg-light',
  'radial-gradient(78vw 62vw at 8% -12%, rgba(122, 162, 255, 0.95), transparent 64%),' +
  'radial-gradient(70vw 56vw at 92% 2%, rgba(255, 168, 196, 0.88), transparent 62%),' +
  'radial-gradient(64vw 58vw at 82% 98%, rgba(116, 226, 214, 0.86), transparent 64%),' +
  'radial-gradient(60vw 50vw at 0% 92%, rgba(178, 148, 255, 0.82), transparent 62%),' +
  'linear-gradient(180deg, #e5edfb 0%, #d8e2f6 48%, #dfe7f7 100%)')
root.setAttribute('data-dsh-glass', '')
window.__stamp()
</script>
</body>
</html>`

mkdirSync(join(repo, '.render'), { recursive: true })
const out = join(repo, '.render', 'mock-host.html')
writeFileSync(out, html, 'utf8')
console.log('written', out, 'bytes', Buffer.byteLength(html, 'utf8'))

// 对照组：同样的 DOM，但去掉主题样式与作用域属性——用来证明「不修 #root 就是一块白」
const control = html
  .replace(/<style id="glass-theme">[\s\S]*?<\/style>/, '')
  .replace("root.setAttribute('data-dsh-glass', '')", '')
const outControl = join(repo, '.render', 'mock-host-notheme.html')
writeFileSync(outControl, control, 'utf8')
console.log('written', outControl, 'bytes', Buffer.byteLength(control, 'utf8'))