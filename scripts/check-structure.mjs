import { readFileSync, readdirSync } from 'node:fs'
import { posix } from 'node:path'
const spec = readFileSync('AGENTS.md', 'utf8').replaceAll('\r\n', '\n')
const block = spec.split('```directories\n')[1]?.split('\n```')[0]
if (!block) throw new Error('AGENTS.md 中缺少目录清单')
const allowed = new Set(block.split('\n'))
const ignored = new Set([
  '.git',
  '.vscode',
  '.idea',
  'node_modules',
  'release',
  'out',
  'dist',
  'coverage',
  'test-results',
  'playwright-report',
])
const actual = new Set()
function visit(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory() || (dir === '.' && ignored.has(e.name))) continue
    const item = posix.join(dir, e.name)
    if (!readdirSync(item).length && !allowed.has(item)) continue
    actual.add(item)
    if (allowed.has(item)) visit(item)
  }
}
visit('.')
const added = [...actual].filter((p) => !allowed.has(p))
const missing = [...allowed].filter((p) => !actual.has(p))
if (added.length || missing.length) {
  console.error('目录与 AGENTS.md 不一致。请核对人类批准的变更范围。', { added, missing })
  process.exitCode = 1
} else console.log('目录清单匹配，共 ' + allowed.size + ' 个目录')
