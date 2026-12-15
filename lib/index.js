/**
 * @xiong356/dsh-glass-theme — 宿主侧入口。
 *
 * 这个插件没有后端逻辑：样式注入、设置页、背景图存储全部在客户端包（lib/client.js）里。
 * 宿主侧只做两件事：
 *   1. 满足 DSH bundle 的插件契约（apply 存在）；
 *   2. 写一个轻量加载标记，方便排查「插件到底有没有被宿主加载」——
 *      客户端插件没出现时，先看这个文件：有它 = 宿主入口正常，问题在 client bundle；
 *      没它 = profile 层的 patch/bundles 没生效。
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const name = 'glass-theme'

function resolveHome() {
  const fromEnv = process.env.DSH_HOME
  if (typeof fromEnv === 'string' && fromEnv.trim() !== '') return fromEnv.trim()
  return join(homedir(), '.dsh')
}

function readOwnVersion() {
  try {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
    return typeof pkg.version === 'string' ? pkg.version : 'unknown'
  } catch {
    return 'unknown'
  }
}

export function apply() {
  try {
    const dir = join(resolveHome(), 'glass-theme')
    mkdirSync(dir, { recursive: true })
    writeFileSync(
      join(dir, 'host-loaded.json'),
      `${JSON.stringify({ version: readOwnVersion(), at: new Date().toISOString() }, null, 2)}\n`,
      'utf8',
    )
  } catch {
    // 诊断标记失败不影响插件本体，也不要拖慢宿主启动。
  }
}
