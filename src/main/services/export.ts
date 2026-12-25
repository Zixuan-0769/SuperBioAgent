import type { Job, Result } from '../../shared/contracts/tasks'

type Cell = number | string
function table(r: Result): Cell[][] {
  switch (r.kind) {
    case 'embedding':
      return [
        ['row', ...r.vectors[0].map((_, i) => 'd' + (i + 1))],
        ...r.vectors.map((v, i) => [i + 1, ...v]),
      ]
    case 'generation':
      return [['step', 'symbol'], ...Array.from(r.symbols, (s, i) => [i + 1, s])]
    case 'scoring':
      return [
        ['position', 'A', 'B'],
        ...Array.from({ length: Math.max(...r.curves.map((c) => c.length)) }, (_, i) => [
          i + 1,
          r.curves[0][i] ?? '',
          r.curves[1][i] ?? '',
        ]),
      ]
    case 'mask':
      return [
        ['position', 'token', 'simulated_probability'],
        ...r.candidates.map((c) => [r.position, c.symbol, c.value]),
      ]
    case 'contact':
      return [['position', ...r.values.map((_, i) => i + 1)], ...r.values.map((v, i) => [i + 1, ...v])]
    case 'cell':
      return [['x', 'y', 'group'], ...r.points.map(([x, y, g]) => [x, y, g + 1])]
    case 'fold':
      return [
        ['reference_only', 'source', 'view'],
        [r.pdb, r.source, r.style],
      ]
    case 'dock':
      return [['view', 'display_yaw', 'display_tilt'], ...r.poses.map((p) => [p.label, p.yaw, p.tilt])]
    case 'trace':
      return [
        ['request', 'call', 'status', 'admit_pct', 'start_pct', 'end_pct', 'call_receipt_index'],
        ...r.items.map((v) => [
          v.id,
          v.call,
          v.status,
          v.admit,
          v.start,
          v.end,
          r.receiptOrder.indexOf(v.call) + 1,
        ]),
      ]
    case 'benchmark':
      return [
        ['batch', 'requests_per_s', 'latency_ms', 'requests'],
        ...r.rows.map((row) => [row.batch, row.rate, row.latency, r.requests]),
      ]
  }
}
export function serialize(job: Job, result: Result, format: 'json' | 'csv') {
  if (format === 'json')
    return JSON.stringify(
      {
        schema: 'SuperBioAgent.demo/1',
        source: 'offline-simulation',
        simulated: true,
        warning: '仅供离线界面演示。无真实推理，结构视图引用公开 PDB，所有分数及性能数据均为模拟。',
        job,
        result,
      },
      null,
      2,
    )
  const quote = (value: Cell) =>
    typeof value === 'number'
      ? String(value)
      : '"' + value.replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""') + '"'
  return (
    '\ufeff' +
    table(result)
      .map((row, i) => [i === 0 ? 'data_source' : 'offline-simulation', ...row].map(quote).join(','))
      .join('\r\n')
  )
}
