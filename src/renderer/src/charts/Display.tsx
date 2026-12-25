import { lazy, Suspense, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react'
import type { Job, Result } from '../../../shared/contracts'
import { structures } from '../../../shared/samples'
import { IconButton, Segments } from '../components/ui'
import { Timeline } from './Timeline'
import { Cells, Contact, Matrix } from './Heatmaps'

const Scene = lazy(() => import('./Scene'))
export type Output<K extends Result['kind']> = Extract<Result, { kind: K }>
function Metric({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="metric">
      <small>{name}</small>
      <strong>{children}</strong>
    </div>
  )
}

function Embedding({ result: r }: { result: Output<'embedding'> }) {
  const [row, select] = useState(0)
  const many = r.vectors.length > 1
  const data = r.vectors[row]
  const next = (v: number) => select(Math.min(r.vectors.length - 1, Math.max(0, v)))
  return (
    <>
      <div className="metrics">
        <Metric name="输入字符">{r.units}</Metric>
        <Metric name="矩阵形状">
          {r.vectors.length} × {r.columns}
        </Metric>
        <Metric name="读取方式">{many ? '逐位置' : '整体'}</Metric>
      </div>
      <div className="chart-title">
        <strong>向量热图</strong>
        <span className="color-key">
          −1
          <i />
          +1
        </span>
      </div>
      <Matrix data={Array.from({ length: 8 }, (_, i) => data.slice(i * 8, i * 8 + 8))} signed />
      {many && (
        <div className="pager">
          <IconButton
            label="上一个位置"
            icon={ChevronLeft}
            disabled={row === 0}
            onClick={() => next(row - 1)}
          />
          <input
            type="range"
            min="1"
            max={r.vectors.length}
            value={row + 1}
            onChange={(e) => next(+e.target.value - 1)}
            aria-label="向量位置"
          />
          <IconButton
            label="下一个位置"
            icon={ChevronRight}
            disabled={row === r.vectors.length - 1}
            onClick={() => next(row + 1)}
          />
          <span>
            位置 {row + 1} / {r.vectors.length}
          </span>
        </div>
      )}
      <p className="chart-note">每格对应一个模拟维度，指向任意格子查看数值。</p>
    </>
  )
}
function Scoring({ result: r }: { result: Output<'scoring'> }) {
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
        <span className="minor">模拟值</span>
      </div>
      <svg
        className="curves"
        viewBox="0 0 540 258"
        role="img"
        aria-label="两组模拟分数曲线"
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
function Benchmark({ result: r }: { result: Output<'benchmark'> }) {
  const [type, choose] = useState<'rate' | 'latency'>('rate')
  const last = r.rows.at(-1)!
  const maximum = Math.max(...r.rows.map((row) => row[type]))
  return (
    <>
      <div className="metrics">
        <Metric name="批量组数">{r.rows.length}</Metric>
        <Metric name="模拟请求总数">{r.rows.length * r.requests}</Metric>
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
        {type === 'rate' ? '吞吐量单位为请求 / 秒。' : '延迟单位为毫秒 / 批。'}每组 {r.requests}{' '}
        次请求，均为模拟数据。
      </p>
    </>
  )
}
function Chart({ result: r, job }: { result: Result; job: Job }) {
  switch (r.kind) {
    case 'embedding':
      return <Embedding result={r} />
    case 'scoring':
      return <Scoring result={r} />
    case 'trace':
      return <Timeline trace={r} />
    case 'benchmark':
      return <Benchmark result={r} />
    case 'cell':
      return <Cells result={r} />
    case 'contact':
      return <Contact result={r} />
    case 'fold':
    case 'dock':
      return (
        <Suspense
          fallback={
            <div className="empty">
              <LoaderCircle className="spin" />
              正在加载三维视图
            </div>
          }
        >
          <Scene data={r} />
        </Suspense>
      )
    case 'mask':
      return (
        <>
          <div className="metrics">
            <Metric name="所选位置">{r.position}</Metric>
            <Metric name="首位候选">{r.candidates[0].symbol}</Metric>
            <Metric name="候选数量">Top {r.candidates.length}</Metric>
          </div>
          <div className="chart-title">
            <strong>候选符号</strong>
            <span className="minor">模拟概率</span>
          </div>
          <div className="bar-list">
            {r.candidates.map((c) => (
              <div className="bar-row" key={c.symbol}>
                <b>{c.symbol}</b>
                <span>
                  <i style={{ width: c.value * 100 + '%' }} />
                </span>
                <strong>{(c.value * 100).toFixed(2)}%</strong>
              </div>
            ))}
          </div>
          <p className="chart-note">只显示排名靠前的候选，概率之和可能小于 100%。</p>
        </>
      )
    case 'generation':
      return (
        <>
          <div className="metrics">
            <Metric name="前缀">样例 {job.request.kind === 'generation' && job.request.sample}</Metric>
            <Metric name="新增符号">{r.symbols.length}</Metric>
            <Metric name="输出模式">逐步回放</Metric>
          </div>
          <div className="chart-title">
            <strong>输出轨迹</strong>
            <span className="minor">前 3 个符号为前缀</span>
          </div>
          <div className="tape">
            {[...r.prefix.replaceAll(' ', ''), ...r.symbols].map((s, i) => (
              <span className={i < 3 ? 'fixed' : 'symbol-' + '◆◈▲●'.indexOf(s)} key={i}>
                {s}
              </span>
            ))}
          </div>
          <p className="chart-note">灰色为起始符号，彩色为新增符号。这是一段预录的符号流。</p>
        </>
      )
  }
}
export function Display({ result, job }: { result: Result; job: Job }) {
  return (
    <div
      className={'chart-body ' + result.kind}
      aria-label={result.kind === 'fold' ? structures[result.pdb] : '模拟结果图'}
    >
      <Chart result={result} job={job} />
    </div>
  )
}
