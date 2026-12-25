// This developer-only script reads a separate local checkout. It never imports or executes upstream code.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const dir = process.argv[2]
if (!dir) throw new Error('Provide the directory containing model_tasks.json and model_task_coverage.json')
const read = (name) => JSON.parse(readFileSync(join(dir, name), 'utf8'))
const catalog = read('model_tasks.json')
const coverage = read('model_task_coverage.json')
const buckets = [
  '序列编码',
  '生成与评分',
  '序列转换',
  '单细胞',
  '多路输入',
  '长序列',
  '结构条件',
  '几何生成',
  '分子对接',
  '结构预测',
  '登记线索',
]
const groups = [...new Set(catalog.models.map((r) => r.group))]
assert.equal(groups.length, buckets.length)
const models = catalog.models.map(({ name, id, group, tasks }) => ({
  id,
  name,
  group: buckets[groups.indexOf(group)],
  tasks: tasks.map((t) => t.operation),
}))
const audit = coverage.audited_models.map(({ id, name, catalog_model_ids, tasks }) => ({
  id,
  name,
  related: catalog_model_ids,
  tasks: tasks.map(({ id, status }) => ({ id, status })),
}))
assert.equal(models.length, 68)
assert.equal(models.flatMap((m) => m.tasks).length, 157)
assert.equal(audit.length, 19)
assert.equal(audit.flatMap((m) => m.tasks).length, 74)
assert.equal(audit.flatMap((m) => m.tasks).filter((t) => t.status === 'accepted_declared_cases').length, 56)
writeFileSync(
  'src/renderer/src/features/models/catalog.json',
  JSON.stringify({ models, audit }, null, 2) + '\n',
)
