import type { InputFor } from '../../../../shared/contracts/tasks'
import { Field, Hint } from '../../shared/ui/Fields'
import { Segments } from '../../shared/ui/elements'
import { traceLabels } from '../../../../shared/tasks/trace'
import { Layers } from 'lucide-react'
export function BenchmarkFields({
  draft: r,
  set,
}: {
  draft: InputFor<'benchmark'>
  set: (next: InputFor<'benchmark'>) => void
}) {
  if ('scenario' in r)
    return (
      <>
        <Field name="回放场景">
          <Segments
            label="回放场景"
            value={r.scenario}
            options={['order', 'cancel'] as const}
            labels={traceLabels}
            onChange={(scenario) => set({ ...r, scenario })}
          />
        </Field>
        <div className="dataset-note">
          <Layers size={20} />
          <div>
            普通文本 · dev733
            <small>{r.scenario === 'order' ? '6 个请求 · 4 次调用' : '7 个请求 · 5 次调用'} · 双并发</small>
          </div>
        </div>
        <Hint>横轴表示相对进度。切换排序方式可比较请求和回执顺序。</Hint>
      </>
    )
  return (
    <>
      <Field name="最大批量">
        <Segments
          label="最大批量"
          value={r.batch}
          options={[2, 4, 8, 16] as const}
          onChange={(batch) => set({ ...r, batch })}
        />
      </Field>
      <Field name="请求数量">
        <Segments
          label="请求数量"
          value={r.requests}
          options={[32, 64, 128] as const}
          onChange={(requests) => set({ ...r, requests })}
        />
      </Field>
      <div className="dataset-note">
        <Layers size={20} />
        <div>
          {Math.log2(r.batch) + 1} 组批量
          <small>
            {[1, 2, 4, 8, 16]
              .filter((b) => b <= r.batch)
              .map((b) => 'B' + b)
              .join(' · ')}
          </small>
        </div>
      </div>
      <Hint>按批量从 1 到 {r.batch} 分组，比较吞吐量与延迟。</Hint>
    </>
  )
}
