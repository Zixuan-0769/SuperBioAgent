import { Metric, type Output } from '../../shared/charts/Metric'
import type { Job } from '../../../../shared/contracts/tasks'
export function Generation({ result: r, job }: { result: Output<'generation'>; job: Job }) {
  return (
    <>
      <div className="metrics">
        <Metric name="前缀">起点 {job.request.kind === 'generation' && job.request.sample}</Metric>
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
      <p className="chart-note">灰色为起始符号，彩色为新增符号。</p>
    </>
  )
}
