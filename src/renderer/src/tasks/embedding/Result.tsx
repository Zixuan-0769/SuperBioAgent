import { Metric, type Output } from '../../shared/charts/Metric'
import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from '../../shared/ui/elements'
import { Matrix } from '../../shared/charts/Heatmaps'
export function Embedding({ result: r }: { result: Output<'embedding'> }) {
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
      <p className="chart-note">每格对应一个特征维度，指向任意格子查看数值。</p>
    </>
  )
}
