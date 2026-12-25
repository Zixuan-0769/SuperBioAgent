import { useState } from 'react'
import type { Output } from '../../shared/charts/Metric'
import { traceLabels } from '../../../../shared/tasks/trace'
import { Segments } from '../../shared/ui/elements'

export function Timeline({ trace, pct = 100 }: { trace: Output<'trace'>; pct?: number }) {
  const [sort, order] = useState<'id' | 'end'>('id')
  const rows = sort === 'end' ? [...trace.items].sort((a, b) => a.end - b.end) : trace.items
  const delivered = rows.filter((r) => r.end <= pct && r.status === 'delivered').length
  const canceled = rows.filter((r) => r.end <= pct && r.status === 'canceled').length
  return (
    <div className="trace-view">
      <div className="chart-title">
        <strong>{traceLabels[trace.scenario]}</strong>
        {pct === 100 ? (
          <Segments
            label="回放顺序"
            value={sort}
            options={['id', 'end'] as const}
            labels={{ id: '按请求', end: '按终态' }}
            onChange={order}
          />
        ) : (
          <span className="minor">并发回放 · {pct}%</span>
        )}
      </div>
      <div className="trace-rows">
        <div className="trace-row">
          <span>请求</span>
          <span>调用</span>
          <div className="trace-axis">
            <span>0</span>
            <span>50%</span>
            <span>100%</span>
          </div>
          <span>状态</span>
        </div>
        {rows.map((r) => {
          const state =
            pct >= r.end ? r.status : pct >= r.start ? 'active' : pct >= r.admit ? 'queued' : 'future'
          const label = {
            delivered: '已返回',
            canceled: '已取消',
            active: '处理中',
            queued: '排队中',
            future: '等待',
          }[state]
          return (
            <div className={'trace-row ' + state} key={r.id}>
              <b>{r.id}</b>
              <span>C{r.call}</span>
              <div className="trace-axis">
                <i
                  style={{
                    left: r.admit + '%',
                    width: Math.max(0, Math.min(r.start, pct) - r.admit) + '%',
                  }}
                />
                <b
                  style={{ left: r.start + '%', width: Math.max(0, Math.min(r.end, pct) - r.start) + '%' }}
                />
                {pct !== 100 && <em style={{ left: pct + '%' }} />}
              </div>
              <span>{label}</span>
            </div>
          )
        })}
      </div>
      <div className="trace-summary">
        已返回 {delivered}　已取消 {canceled}　待结束 {rows.length - delivered - canceled}
      </div>
      {pct === 100 && (
        <>
          <div className="receipt">
            <strong>调用回执顺序</strong>
            {trace.receiptOrder.map((n) => (
              <span key={n}>C{n}</span>
            ))}
          </div>
          <p>
            {trace.scenario === 'order'
              ? 'R05 与 R06 先于 R03 与 R04 返回。每个请求都按自己的 ID 取回结果。'
              : 'R03 取消后，R04 仍收到结果。C4 的两个请求都已取消，它的清理回执晚于 C5 到达。'}
          </p>
        </>
      )}
    </div>
  )
}
