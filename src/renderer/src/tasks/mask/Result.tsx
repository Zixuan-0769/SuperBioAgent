import { Metric, type Output } from '../../shared/charts/Metric'
export function Mask({ result: r }: { result: Output<'mask'> }) {
  return (
    <>
      <div className="metrics">
        <Metric name="所选位置">{r.position}</Metric>
        <Metric name="首位候选">{r.candidates[0].symbol}</Metric>
        <Metric name="候选数量">Top {r.candidates.length}</Metric>
      </div>
      <div className="chart-title">
        <strong>候选符号</strong>
        <span className="minor">分布占比</span>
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
}
