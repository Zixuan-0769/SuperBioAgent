import { useEffect, useRef, useState } from 'react'
import type { Output } from './Display'

export function Matrix({
  data,
  labels,
  signed = false,
  cut = 0,
}: {
  data: number[][]
  labels?: string
  signed?: boolean
  cut?: number
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [position, point] = useState([0, 0])
  const n = data.length
  const [x, y] = position
  const value = data[y][x]
  const size = n * Math.ceil(900 / n)
  const unit = size / n
  const set = (i: number, j: number) =>
    point([Math.max(0, Math.min(n - 1, i)), Math.max(0, Math.min(n - 1, j))])
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const gap = Math.max(1, Math.round(unit * 0.045))
    data.forEach((row, i) =>
      row.forEach((v, j) => {
        const amount = signed ? Math.abs(v) : v < cut ? 0 : v
        const color = signed
          ? v < 0
            ? '225 116 63'
            : '38 111 239'
          : '' +
            Math.floor(122 - 73 * amount) +
            ' ' +
            Math.floor(188 - 125 * amount) +
            ' ' +
            Math.floor(245 - 44 * amount)
        ctx.fillStyle = 'rgb(' + color + ' / ' + (0.065 + amount * 0.935) + ')'
        ctx.clearRect(j * unit, i * unit, unit, unit)
        ctx.fillRect(j * unit + gap / 2, i * unit + gap / 2, unit - gap, unit - gap)
      }),
    )
  }, [data, cut, signed, unit])
  return (
    <>
      <div className={'matrix ' + (signed ? 'signed' : '')}>
        <canvas
          width={size}
          height={size}
          ref={canvas}
          tabIndex={0}
          role="img"
          aria-label={'交互热图，使用方向键移动。第 ' + (y + 1) + ' 行，第 ' + (x + 1) + ' 列'}
          onKeyDown={(event) => {
            if (!event.key.startsWith('Arrow')) return
            event.preventDefault()
            set(
              x + Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft'),
              y + Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp'),
            )
          }}
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect()
            set(
              Math.floor(((event.clientX - rect.left) / rect.width) * n),
              Math.floor(((event.clientY - rect.top) / rect.height) * n),
            )
          }}
        />
        <i
          style={{
            left: (x / n) * 100 + '%',
            top: (y / n) * 100 + '%',
            width: 100 / n + '%',
            height: 100 / n + '%',
          }}
        />
      </div>
      <div className="readout">
        {signed ? (
          <span>维度 {y * n + x + 1}</span>
        ) : (
          <span>
            位置 {labels?.[y]}
            {y + 1} × {labels?.[x]}
            {x + 1}
          </span>
        )}
        <strong>{value.toFixed(3)}</strong>
      </div>
    </>
  )
}
export function Contact({ result: r }: { result: Output<'contact'> }) {
  const [threshold, change] = useState(0.15)
  const count = r.values.reduce(
    (sum, row, i) => sum + row.filter((v, j) => i < j && v >= threshold).length,
    0,
  )
  return (
    <>
      <div className="chart-title">
        <strong>
          接触矩阵 · {r.labels.length} × {r.labels.length}
        </strong>
        <span className="color-key">
          0<i />1
        </span>
      </div>
      <Matrix data={r.values} labels={r.labels} cut={threshold} />
      <label className="range-field">
        <span>显示阈值</span>
        <input
          aria-label="显示阈值"
          type="range"
          min="0"
          max="1"
          step=".01"
          value={threshold}
          onChange={(e) => change(+e.target.value)}
        />
        <b>{threshold.toFixed(2)}</b>
      </label>
      <p className="chart-note">保留 {count} 对模拟位置，排除对角线和对称重复项。</p>
    </>
  )
}
const colors = ['#2686f9', '#ef9950', '#845ee6', '#00b091']
export function Cells({ result: r }: { result: Output<'cell'> }) {
  const [hidden, hide] = useState<number[]>([])
  const [point, mark] = useState(0)
  const toggle = (i: number) => {
    const next = hidden.includes(i) ? hidden.filter((g) => g !== i) : [...hidden, i]
    hide(next)
    if (next.includes(r.points[point][2]))
      mark(
        Math.max(
          0,
          r.points.findIndex((p) => !next.includes(p[2])),
        ),
      )
  }
  const [x, y, g] = r.points[point]
  const visible = r.points.filter((p) => !hidden.includes(p[2])).length
  return (
    <>
      <div className="chart-title">
        <strong>{r.dataset}</strong>
        <span className="minor">
          显示 {visible} / {r.points.length}
        </span>
      </div>
      <div className="scatter">
        <svg viewBox="-30 -25 600 350" aria-label="模拟细胞投影" role="img">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <path className="grid-line" d={'M0 ' + i * 60 + 'h540M' + i * 108 + ' 0v300'} />
            </g>
          ))}
          {r.points.map(
            ([a, b, c], i) =>
              !hidden.includes(c) && (
                <circle
                  key={i}
                  cx={a * 540}
                  cy={b * 300}
                  r={r.points.length > 600 ? 3.3 : 4.5}
                  fill={colors[c]}
                  opacity=".78"
                  onPointerEnter={() => mark(i)}
                />
              ),
          )}
          {visible > 0 && (
            <circle
              cx={x * 540}
              cy={y * 300}
              r={7}
              stroke="var(--text)"
              strokeWidth="1.6"
              fill={colors[g]}
              pointerEvents="none"
            />
          )}
        </svg>
        {!visible && <span>点击图例重新显示分组</span>}
      </div>
      <div className="legends">
        {colors.slice(0, r.groups).map((color, i) => (
          <button key={i} aria-pressed={!hidden.includes(i)} onClick={() => toggle(i)}>
            <i style={{ background: color }} />
            群体 {i + 1}
          </button>
        ))}
      </div>
      {visible > 0 && (
        <div className="readout">
          <span>细胞 #{point + 1}</span>
          <span>群体 {g + 1}</span>
          <span>X {x.toFixed(3)}</span>
          <span>Y {y.toFixed(3)}</span>
        </div>
      )}
      <p className="chart-note">指向散点查看读数，点击图例切换可见性。</p>
    </>
  )
}
