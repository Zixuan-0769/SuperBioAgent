import { Metric, type Output } from '../../shared/charts/Metric'
import { useState } from 'react'
export function Scoring({ result: r }: { result: Output<'scoring'> }) {
  const [a, b] = r.curves
  const n = Math.max(a.length, b.length)
  const [active, set] = useState(0)
  const x = (i: number) => 40 + (i / (n - 1)) * 478
  const y = (v: number) => 20 - v * 68
  return (
    <>
      <div className="metrics">
        <Metric name="序列 A · 均值">{r.means[0].toFixed(3)}</Metric>
        <Metric name="序列 B · 均值">{r.means[1].toFixed(3)}</Metric>
        <Metric name="差值 A − B">{(r.means[0] - r.means[1]).toFixed(3)}</Metric>
      </div>
      <div className="chart-title">
        <strong>位置分数</strong>
        <span className="minor">逐位置</span>
      </div>
      <svg
        className="curves"
        viewBox="0 0 540 258"
        role="img"
        aria-label="两组分数曲线"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          set(
            Math.max(
              0,
              Math.min(
                n - 1,
                Math.round(((((e.clientX - box.left) / box.width) * 540 - 40) / 478) * (n - 1)),
              ),
            ),
          )
        }}
      >
        {[0, -1, -2, -3].map((v) => (
          <g key={v}>
            <path className="grid-line" d={'M38 ' + y(v) + 'h482'} />
            <text x={26} textAnchor="end" y={y(v) + 4}>
              {v}
            </text>
          </g>
        ))}
        {[0, Math.floor((n - 1) / 2), n - 1].map((i) => (
          <text key={i} x={x(i)} textAnchor="middle" y={249}>
            {i + 1}
          </text>
        ))}
        <path stroke="var(--muted)" strokeDasharray="3 4" d={'M' + x(active) + ' 18v207'} />
        {r.curves.map((line, k) => (
          <g key={k} stroke={k === 0 ? '#3586ff' : '#bb65e7'}>
            <polyline
              points={line.map((v, i) => x(i) + ',' + y(v)).join(' ')}
              fill="none"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {line[active] != null && (
              <circle cx={x(active)} cy={y(line[active])} r={4.8} strokeWidth={3} fill="var(--surface)" />
            )}
          </g>
        ))}
      </svg>
      <div className="readout">
        <span>位置 {active + 1}</span>
        <span>
          <i style={{ background: '#3586ff' }} />
          A　{a[active]?.toFixed(3) ?? '—'}
        </span>
        <span>
          <i style={{ background: '#bb65e7' }} />
          B　{b[active]?.toFixed(3) ?? '—'}
        </span>
      </div>
      <p className="chart-note">按输入位置分别绘制。两条序列的长度可以不同。</p>
    </>
  )
}
