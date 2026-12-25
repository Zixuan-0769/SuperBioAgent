import { lazy, Suspense } from 'react'
import { LoaderCircle } from 'lucide-react'
import type { Job, Result } from '../../../../shared/contracts/tasks'
import { structures } from '../../../../shared/tasks/samples'

import { Timeline } from '../../tasks/benchmark/Timeline'
import { Cells, Contact } from '../../shared/charts/Heatmaps'

const Scene = lazy(() => import('../../shared/charts/Scene'))

import { Embedding } from '../../tasks/embedding/Result'
import { Scoring } from '../../tasks/scoring/Result'
import { Benchmark } from '../../tasks/benchmark/Result'
import { Generation } from '../../tasks/generation/Result'
import { Mask } from '../../tasks/mask/Result'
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
      return <Mask result={r} />
    case 'generation':
      return <Generation result={r} job={job} />
  }
}
export function Display({ result, job }: { result: Result; job: Job }) {
  return (
    <div
      className={'chart-body ' + result.kind}
      aria-label={result.kind === 'fold' ? structures[result.pdb] : '分析结果图'}
    >
      <Chart result={result} job={job} />
    </div>
  )
}
