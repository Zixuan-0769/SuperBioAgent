import { demoTrace } from '../../shared/tasks/trace'
import { symbolTape } from '../../shared/tasks/tape'
import { cleanInput, domain, type Request, type Result } from '../../shared/contracts/tasks'
import { datasets, prefixes } from '../../shared/tasks/samples'

// Deterministic chart fixtures. There is no ML inference or input-dependent biological prediction.
function randomFor(key: unknown) {
  let s = 2166136261
  for (const ch of JSON.stringify(key)) s = Math.imul(s ^ ch.charCodeAt(0), 16777619)
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}
const round = (v: number, digits = 3) => {
  const value = Number(v.toFixed(digits))
  return Object.is(value, -0) ? 0 : value
}
const series = <T>(n: number, fn: (i: number) => T) => Array.from({ length: n }, (_, i) => fn(i))

export function simulate(req: Request): Result {
  const kind = req.kind
  const rng = randomFor(req)
  switch (req.kind) {
    case 'embedding': {
      const data = cleanInput(req.input, req.model)
      const units = Array.from(data).length
      const columns = 64
      const noise = randomFor([req.model, data])
      const vectors = series(req.pooling === 'mean' ? 1 : units, () =>
        series(columns, () => round(noise() * 2 - 1)),
      )
      return { kind: 'embedding', vectors, units, columns }
    }
    case 'generation': {
      // A prerecorded, abstract token tape for demonstrating streaming. Not sequence synthesis.
      return { kind: 'generation', prefix: prefixes[req.sample], symbols: symbolTape(req) }
    }
    case 'scoring': {
      const curve = (s: string) => {
        const v = cleanInput(s, req.model)
        const rnd = randomFor([v, req.model])
        return series(v.length, (i) => round(-0.1 - 1.5 * rnd() - 0.45 * (1 + Math.sin(i * 0.32))))
      }
      const a = curve(req.input),
        b = curve(req.comparison)
      const average = (xs: number[]) => round(xs.reduce((p, v) => v + p, 0) / xs.length)
      return { kind: 'scoring', curves: [a, b], means: [average(a), average(b)] }
    }
    case 'mask': {
      const tokens = (
        domain(req.model) === 'RNA' ? 'ACGU' : domain(req.model) === 'DNA' ? 'ACGT' : 'ACDEFGHIKLMNPQRSTVWY'
      ).split('')
      const random = randomFor([req.model, cleanInput(req.input, req.model), req.position])
      const scores = tokens.map((symbol) => ({ symbol, value: Math.pow(0.1 + random(), 3) }))
      const sum = scores.reduce((s, d) => s + d.value, 0)
      const candidates = scores
        .sort((a, b) => b.value - a.value)
        .slice(0, req.top)
        .map(({ symbol, value }) => ({ symbol, value: round(value / sum, 5) }))
      return { kind: 'mask', position: req.position, candidates }
    }
    case 'contact': {
      const labels = cleanInput(req.input, req.model),
        n = labels.length
      const random = randomFor([req.model, labels])
      const spots = series(Math.max(3, Math.ceil(n / 5)), () => [
        Math.floor(random() * n),
        Math.floor(random() * n),
      ])
      const values = series(n, () => series(n, () => 0))
      for (let i = 0; i < n; i++) {
        for (let j = i; j < n; j++) {
          const distance = Math.min(
            ...spots.map(([x, y]) => Math.min(Math.hypot(x - i, y - j), Math.hypot(y - i, x - j))),
          )
          const base = Math.max(
            0.78 * Math.exp(-(j - i) * 0.5),
            0.87 * Math.exp((-distance * distance) / 5),
          )
          const v = i === j ? 1 : round(Math.min(1, base + random() * 0.21))
          values[i][j] = values[j][i] = v
        }
      }
      return { kind: 'contact', labels, values }
    }
    case 'fold':
      return {
        kind: 'fold',
        pdb: req.pdb,
        style: req.style,
        source: 'https://doi.org/10.2210/pdb' + req.pdb + '/pdb',
      }
    case 'cell': {
      const groups = req.dataset === 'paired' ? 2 : 4
      const centers = [
        [0.23, 0.58],
        [0.43, 0.27],
        [0.65, 0.68],
        [0.8, 0.31],
      ]
      const normal = () => rng() + rng() + rng() + rng() - 2
      const points = series<[number, number, number]>(req.size, (i) => {
        const g = i % groups
        let [x, y] = centers[g]
        if (req.dataset === 'paired') {
          x = 0.34 + g * 0.32
          y = 0.5
        }
        if (req.dataset === 'arc') {
          const t = 0.22 + (g + rng()) * 0.7
          x = 0.5 + Math.cos(t) * 0.36
          y = 0.25 + Math.sin(t) * 0.48
        }
        const a = normal() * 0.106,
          b = normal() * 0.13
        return [round(x + a), round(y + b + (g % 2 === 0 ? -0.49 : 0.35) * a), g]
      })
      return { kind: 'cell', dataset: datasets[req.dataset], groups, points }
    }
    case 'dock':
      return {
        kind: 'dock',
        scene: req.scene,
        poses: series(req.count, (i) => ({
          label: '姿态 ' + (i + 1),
          yaw: round(rng() * 5),
          tilt: round(rng() * 2 - 1),
        })),
      }
    case 'benchmark': {
      if ('scenario' in req) return demoTrace(req.scenario)
      const base = { 'ESM-2': 27, 'NT v2': 21, ProGen2: 13, scGPT: 17, ESMFold: 3.5 }[req.model]
      const rows = [1, 2, 4, 8, 16]
        .filter((b) => b <= req.batch)
        .map((batch) => {
          const latency = round((1000 / base) * (1 + (batch - 1) * 0.18) * (0.96 + rng() * 0.08), 1)
          return { batch, latency, rate: round((1000 * batch) / latency, 2) }
        })
      return { kind: 'benchmark', requests: req.requests, rows }
    }
    default:
      throw new Error('Unsupported simulation type: ' + kind)
  }
}
