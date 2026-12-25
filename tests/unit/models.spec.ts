import { beforeEach, describe, expect, it } from 'vitest'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { ModelStore } from '../../src/main/services/models'
import { tasks, requestSchema } from '../../src/shared/contracts/tasks'
import {
  descriptorSchema,
  profiles,
  selectedModel,
  withModel,
  tasksFor,
} from '../../src/shared/models/manifest'
import { flowFor, stepFor } from '../../src/shared/tasks/flows'
import example from '../fixtures/rna-lab.sba-model.json'
let dir: string
let store: ModelStore
const fresh = () => new ModelStore(resolve('resources/models'), join(dir, 'models.json'))
const add = (name: string, text: string) => {
  const path = join(dir, name)
  writeFileSync(path, text)
  return path
}
const descriptor = () => add('输入.sba-model.json', JSON.stringify(example))
beforeEach(() => {
  const parent = resolve('test-results/unit')
  mkdirSync(parent, { recursive: true })
  dir = mkdtempSync(join(parent, 'library-'))
  store = fresh()
})
describe('local model files', () => {
  it('opens every bundled file and validates all nine defaults and four-step flows', async () => {
    const library = await store.list()
    expect(profiles).toHaveLength(16)
    expect(library.items).toHaveLength(profiles.length)
    for (const m of library.items) {
      expect(m).toMatchObject({ status: 'ready', origin: 'bundled' })
      expect(m.bytes).toBeGreaterThan(0)
      expect(m.descriptor.tasks.sort()).toEqual(tasksFor(m.descriptor.profile).sort())
      for (const task of m.descriptor.tasks) {
        const request = withModel(task, m)
        expect(requestSchema.safeParse(request).success).toBe(true)
        expect(await store.prepare(request)).toEqual(request)
      }
    }
    expect(selectedModel(library, 'embedding')?.name).toBe('RNA-FM')
    for (const task of tasks) {
      const request = withModel(task, selectedModel(library, task)!)
      const flow = flowFor(request)
      expect(new Set(flow.labels).size).toBe(4)
      expect([0, ...flow.cuts].map((p) => stepFor(request, p))).toEqual([0, 1, 2, 3])
      expect(stepFor(request, 100)).toBe(3)
    }
  })
  it('keeps selections across restarts, validates identity and never exposes absolute paths', async () => {
    const path = descriptor()
    expect(await store.importFile(path, 'mask')).toMatchObject({ type: 'error' })
    const result = await store.importFile(path, 'embedding')
    if (result.type !== 'ready') throw new Error('import failed')
    const m = result.item
    expect(await store.importFile(path)).toEqual(result)
    await store.select('embedding', m.key)
    const lib = await fresh().list()
    expect(lib.items).toHaveLength(17)
    expect(JSON.stringify(lib)).not.toContain(dir.split('\\').at(-1))
    expect(selectedModel(lib, 'embedding')).toEqual(m)
    expect(selectedModel(lib, 'mask')?.name).toBe('ESM-2')
    const request = withModel('embedding', m)
    expect(request).toMatchObject({ pooling: 'token', model: 'RNA-FM', file: { name: example.name } })
    expect(await store.prepare({ ...request, file: { ...request.file, name: 'forged' } })).toEqual(request)
    await expect(store.select('mask', m.key)).rejects.toThrow()
    writeFileSync(path, JSON.stringify({ ...example, version: '1.3' }))
    expect((await store.list()).items[0].status).toBe('changed')
    await expect(store.prepare(request)).rejects.toThrow()
    const latest = await store.importFile(path)
    if (latest.type !== 'ready') throw new Error('reimport failed')
    expect(latest.item.key).not.toBe(m.key)
    await expect(store.prepare(request)).rejects.toThrow()
    await store.select('embedding', latest.item.key)
    renameSync(path, join(dir, 'moved.sba-model.json'))
    expect(selectedModel(await store.list(), 'embedding')?.status).toBe('missing')
    const reset = await store.forget(latest.item.key)
    expect(selectedModel(reset, 'embedding')?.name).toBe('RNA-FM')
    expect(readFileSync(join(dir, 'moved.sba-model.json'), 'utf8')).toContain(example.name)
  })
  it('rejects invalid, unsupported, oversized, ambiguous and nonlocal inputs', async () => {
    for (const patch of [
      { tasks: ['fold'] },
      { tasks: ['embedding', 'embedding'] },
      { modality: 'DNA' },
      { parameters: { batch: 2 } },
      { script: 'noop' },
      { name: '<html>' },
      { schema: 'sba-model/2' },
    ])
      expect(descriptorSchema.safeParse({ ...example, ...patch }).success).toBe(false)
    for (const file of [
      add('file.exe', 'x'),
      add('empty.bin', ''),
      add('invalid.sba-model.json', '?'),
      add('large.sba-model.json', ' '.repeat(65537)),
      '../relative.bin',
      '\\\\invalid\\file.pt',
    ]) {
      expect(await store.importFile(file)).toMatchObject({ type: 'error' })
    }
    expect((await store.list()).items).toHaveLength(16)
  })
  it('requires one-time confirmation of the weight type and checks file changes', async () => {
    const path = add('opaque.safetensors', 'opaque fixture')
    const ticket = async () => {
      const reply = await store.importFile(path, 'embedding')
      if (reply.type !== 'weight') throw new Error('expected user confirmation')
      return reply.ticket
    }
    const t = await ticket()
    expect((await store.register(t, 'ESMFold')).type).toBe('error')
    expect((await store.register(t, 'RNA-FM')).type).toBe('error')
    const expired = await ticket()
    writeFileSync(path, 'different length')
    expect((await store.register(expired, 'RNA-FM')).type).toBe('error')
    const valid = await ticket()
    expect(await store.register(valid, 'RNA-FM')).toMatchObject({
      type: 'ready',
      item: { name: 'opaque', origin: 'weight', status: 'ready' },
    })
    expect((await store.register(valid, 'RNA-FM')).type).toBe('error')
    expect(readFileSync(path, 'utf8')).toBe('different length')
  })
})
