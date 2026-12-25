import { describe, expect, it } from 'vitest'
import { cleanInput, modelOptions, requestSchema, tasks, type Job } from '../../src/shared/contracts/tasks'
import { preset } from '../../src/shared/tasks/samples'
import { simulate } from '../../src/main/providers/simulator'
import { serialize } from '../../src/main/services/export'
import catalog from '../../src/renderer/src/features/models/catalog.json'
import traces from '../../src/renderer/src/tasks/fold/structures.json'
import { structure } from '../../src/renderer/src/shared/charts/geometry'

describe('offline demo fixtures', () => {
  for (const kind of tasks)
    for (const model of modelOptions[kind]) {
      it(kind + ' · ' + model + ' is valid, deterministic, and labeled on export', () => {
        const request = requestSchema.parse(preset(kind, model))
        const result = simulate(request)
        expect(result.kind).toBe(kind)
        expect(simulate(JSON.parse(JSON.stringify(request)))).toEqual(result)
        const job: Job = {
          id: crypto.randomUUID(),
          created: 0,
          started: 0,
          ended: 3000,
          duration: 3000,
          status: 'done',
          request,
          fail: false,
        }
        const json = JSON.parse(serialize(job, result, 'json'))
        expect(json.simulated).toBe(true)
        expect(json.job.request).toEqual(request)
        expect(json.result).toEqual(result)
        const csv = serialize(job, result, 'csv')
        expect(csv.charCodeAt(0)).toBe(0xfeff)
        expect(
          csv
            .split('\r\n')
            .slice(1)
            .every((row) => row.startsWith('"offline-simulation"')),
        ).toBe(true)
        if (model !== 'ScientistTextEncoder')
          expect(catalog.models.some((m) => m.name === model)).toBe(true)
      })
    }
  it('allows exactly one FASTA record and preserves normal text', () => {
    expect(cleanInput('>sample\r\nacgu \nugca', 'RNA-FM')).toBe('ACGUUGCA')
    expect(cleanInput(' 中文 Text 123 ', 'ScientistTextEncoder')).toBe('中文 Text 123')
    expect(requestSchema.safeParse({ ...preset('embedding'), input: '>α\nACDE\n>β\nGGAA' }).success).toBe(
      false,
    )
    expect(requestSchema.safeParse({ ...preset('contact'), input: 'A'.repeat(97) }).success).toBe(false)
    expect(requestSchema.safeParse({ ...preset('mask'), input: 'ACDE', position: 5 }).success).toBe(false)
    expect(
      requestSchema.safeParse({ ...preset('scoring', 'GenomeOcean'), comparison: 'XPOW' }).success,
    ).toBe(false)
    expect(
      requestSchema.safeParse({ ...preset('embedding', 'ScientistTextEncoder'), pooling: 'token' }).success,
    ).toBe(false)
    expect(requestSchema.safeParse({ ...preset('dock'), count: 1e9 }).success).toBe(false)
  })
  it('generates finite and symmetric displays', () => {
    const r = simulate(preset('contact'))
    if (r.kind !== 'contact') throw new Error()
    expect(r.values.every((row, i) => row.every((v, j) => v >= 0 && v <= 1 && v === r.values[j][i]))).toBe(
      true,
    )
    const a = simulate({ kind: 'scoring', model: 'ProGen2', input: 'AAAA', comparison: 'AAAA' })
    if (a.kind !== 'scoring') throw new Error()
    expect(a.means[0]).toEqual(a.means[1])
    const b = simulate({ kind: 'embedding', model: 'NT v2', input: 'GATT\nACAT', pooling: 'token' })
    if (b.kind !== 'embedding') throw new Error()
    expect(b.vectors).toHaveLength(8)
    expect(b.vectors[0]).toHaveLength(64)
  })
  it('keeps the two evidence scopes separate', () => {
    expect(catalog.models).toHaveLength(68)
    expect(catalog.models.flatMap((r) => r.tasks)).toHaveLength(157)
    expect(catalog.audit).toHaveLength(19)
    const audited = catalog.audit.flatMap((r) => r.tasks)
    expect(audited).toHaveLength(74)
    expect(audited.filter((t) => t.status === 'accepted_declared_cases')).toHaveLength(56)
  })
  it('uses the actual trace and leaves breaks open', () => {
    expect(traces['1UBQ']).toHaveLength(76)
    expect(traces['1EMA']).toHaveLength(225)
    for (const id of ['1UBQ', '1EMA'] as const) {
      const s = structure(id, 'trace')
      expect(s.objects.filter((o) => o.type === 'link')).toHaveLength(id === '1UBQ' ? 75 : 223)
      const r = structure(id, 'ribbon')
      expect(r.points.every((p) => p.toArray().every(Number.isFinite))).toBe(true)
      expect(r.objects.length).toBeGreaterThan(100)
    }
  })
})
describe('concurrent call replay', () => {
  for (const scenario of ['order', 'cancel'] as const) {
    it('accounts once for every request in ' + scenario, () => {
      const request = requestSchema.parse({ kind: 'benchmark', model: '文本验证', scenario })
      const trace = simulate(request)
      if (trace.kind !== 'trace') throw new Error()
      const states = trace.items.map((row) => row.status)
      expect(new Set(trace.items.map((r) => r.id)).size).toBe(scenario === 'order' ? 6 : 7)
      expect(states.filter((s) => s === 'canceled').length).toBe(scenario === 'order' ? 0 : 3)
      expect(trace.receiptOrder).toEqual(scenario === 'order' ? [1, 2, 4, 3] : [1, 2, 3, 5, 4])
      expect(trace.items.every((r) => r.admit <= r.start && r.start <= r.end && r.end <= 100)).toBe(true)
    })
  }
})
