import legacy from '../fixtures/workspace-v1.json'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Queue, type SavedWorkspace } from '../../src/main/services/queue'
import { preset } from '../../src/shared/tasks/samples'
import { defaults } from '../../src/shared/contracts/tasks'

function create() {
  let saved: SavedWorkspace | undefined
  const queue = new Queue(
    'test',
    () => {},
    (s) => {
      saved = structuredClone(s)
    },
  )
  return { q: queue, get: () => saved! }
}
describe('desktop queue', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())
  it('takes time to finish, enforces two slots, and drains in FIFO order', async () => {
    const { q } = create()
    const [a, b, c, d] = ['1', '2', '3', '4'].map(() => q.submit(preset('fold')))
    expect(q.find(a).status).toBe('running')
    expect(q.find(b).status).toBe('running')
    expect(q.find(c).status).toBe('pending')
    expect(() => q.result(a)).toThrow()
    await vi.advanceTimersByTimeAsync(2500)
    expect(q.find(a).status).toBe('running')
    q.cancel(b)
    expect(q.find(b).status).toBe('canceled')
    expect(q.find(c).status).toBe('running')
    expect(q.find(d).status).toBe('pending')
    await vi.advanceTimersByTimeAsync(5300)
    expect(q.find(a).status).toBe('done')
    expect(q.find(d).status).toBe('running')
    await vi.runAllTimersAsync()
    expect(q.find(b).status).toBe('canceled')
    expect(q.find(d).status).toBe('done')
  })
  it('uses a one-shot simulated failure and allows retry', async () => {
    const { q } = create()
    q.configure({ speed: 'fast' })
    q.simulateFailure(true)
    const id = q.submit(preset('contact'))
    expect(q.snapshot().failNext).toBe(false)
    await vi.runAllTimersAsync()
    expect(q.find(id).status).toBe('failed')
    const retry = q.submit(q.find(id).request)
    await vi.advanceTimersByTimeAsync(2999)
    expect(q.find(retry).status).toBe('running')
    await vi.advanceTimersByTimeAsync(1)
    expect(q.result(retry).kind).toBe('contact')
  })
  it('recovers completed results and never silently replays interrupted work', async () => {
    const { q, get } = create()
    const a = q.submit(preset('embedding'))
    await vi.runAllTimersAsync()
    const b = q.submit(preset('cell'))
    const saved = get()
    q.close()
    const next = create().q
    next.restore(saved)
    expect(next.find(b).status).toBe('interrupted')
    expect(next.result(a)).toEqual(q.result(a))
    expect(vi.getTimerCount()).toBe(0)
  })
  it('preserves active jobs on clear and honors local opt-out', async () => {
    const { q, get } = create()
    const id = q.submit(preset('scoring'))
    expect(() => q.remove(id)).toThrow()
    q.clear()
    expect(q.snapshot().jobs.length).toBe(1)
    q.configure({ persist: false })
    expect(get().jobs.length).toBe(0)
    await vi.runAllTimersAsync()
    expect(q.find(id).status).toBe('done')
    expect(get().jobs.length).toBe(0)
    q.clear()
    expect(q.snapshot().jobs.length).toBe(0)
  })
  it('limits concurrent submissions and evicts the oldest terminal jobs', async () => {
    const { q } = create()
    const a = q.submit(preset('generation'))
    for (let i = 0; i < 11; i++) q.submit(preset('generation'))
    expect(() => q.submit(preset('generation'))).toThrow()
    await vi.runAllTimersAsync()
    for (let i = 0; i < 36; i++) {
      const id = q.submit(preset('generation'))
      q.cancel(id)
    }
    expect(q.snapshot().jobs.length).toBe(40)
    expect(() => q.find(a)).toThrow()
  })
  it('survives malformed local data and disk errors', () => {
    const q = new Queue(
      'test',
      () => {},
      () => {
        throw new Error('disk')
      },
    )
    q.restore({ schema: 99 })
    expect(q.snapshot().settings).toEqual(defaults)
    expect(q.snapshot().diskWarning).toBeTruthy()
    q.configure({ theme: 'dark' })
    expect(q.snapshot().diskWarning).toContain('不可写')
    expect(() => q.submit({ kind: 'unexpected' })).toThrow()
    expect(() => q.configure({ bad: true })).toThrow()
  })
})

it('restores a v0.1.0 workspace without a file reference or progress fields', () => {
  const { q } = create()
  q.restore(legacy)
  const snap = q.snapshot()
  expect(snap.diskWarning).toBe('')
  expect(snap.settings).toEqual(legacy.settings)
  expect(snap.jobs).toEqual(legacy.jobs)
  expect(q.result(legacy.jobs[0].id).kind).toBe('embedding')
})
it('emits monotonically increasing progress with all four steps', async () => {
  vi.useFakeTimers()
  const updates: { id: string; step: number; progress: number }[] = []
  const q = new Queue(
    'test',
    () => {},
    () => {},
    undefined,
    (value) => updates.push(value),
  )
  try {
    const id = q.submit(preset('embedding'))
    await vi.runAllTimersAsync()
    expect(updates.every((u, i) => u.id === id && (!i || updates[i - 1].progress <= u.progress))).toBe(true)
    expect([...new Set(updates.map((u) => u.step))]).toEqual([0, 1, 2, 3])
    expect(q.find(id)).toMatchObject({ progress: 100, step: 3, status: 'done' })
  } finally {
    q.close()
    vi.useRealTimers()
  }
})
