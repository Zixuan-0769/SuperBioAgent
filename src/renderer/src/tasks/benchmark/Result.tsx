import { Metric, type Output } from '../../shared/charts/Metric'
import { useState } from 'react'
import { Segments } from '../../shared/ui/elements'
export function Benchmark({ result: r }: { result: Output<'benchmark'> }) {
  const [type, choose] = useState<'rate' | 'latency'>('rate')
  const last = r.rows.at(-1)!
  const maximum = Math.max(...r.rows.map((row) => row[type]))
  return (
    <>
      <div className="metrics">
        <Metric name="批量组数">{r.rows.length}</Metric>
        <Metric name="请求总数">{r.rows.length * r.requests}</Metric>
        <Metric name="末组 / 首组吞吐">{(last.rate / r.rows[0].rate).toFixed(2)}×</Metric>
      </div>
      <div className="chart-title">
        <strong>批量对比</strong>
        <Segments
          label="性能指标"
          options={['rate', 'latency'] as const}
          value={type}
          onChange={choose}
          labels={{ rate: '吞吐量', latency: '延迟' }}
        />
      </div>
      <div className="bar-list benchmark">
        {r.rows.map((row) => (
          <div className="bar-row" key={row.batch}>
            <b>B{row.batch}</b>
            <span>
              <i style={{ width: (row[type] / maximum) * 100 + '%' }} />
            </span>
            <strong>{row[type].toFixed(type === 'rate' ? 2 : 1)}</strong>
          </div>
        ))}
      </div>
      <p className="chart-note">
        {type === 'rate' ? '吞吐量单位为请求 / 秒。' : '延迟单位为毫秒 / 批。'}每组 {r.requests} 次请求。
      </p>
    </>
  )
}
