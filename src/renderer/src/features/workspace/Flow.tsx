import {
  Check,
  ChevronRight,
  CircleStop,
  Clock3,
  FileCheck2,
  Layers3,
  Network,
  ChartNoAxesCombined,
  LoaderCircle,
  TriangleAlert,
} from 'lucide-react'
import { flowFor, stepFor } from '../../../../shared/tasks/flows'
import type { Job, Request } from '../../../../shared/contracts/tasks'
import { isActive } from '../../../../shared/contracts/tasks'
import { statusText } from '../../app/library'

const icons = [FileCheck2, Network, Layers3, ChartNoAxesCombined]
export function Flow({ input, job }: { input: Request; job?: Job }) {
  const flow = flowFor(input)
  const pct = job?.progress ?? 0
  const current = job?.step ?? stepFor(input, pct)
  const stopped = job && !isActive(job.status) && job.status !== 'done'
  const finished = job?.status === 'done'
  return (
    <div className={'flow-map' + (finished ? ' compact' : '')} aria-label="执行流程图" role="group">
      {flow.labels.map((title, i) => {
        const past = finished || (job?.started != null && current > i)
        const here = job && current === i && !past
        const running = here && job.status === 'running'
        const failed = here && job.status === 'failed'
        const state = past
          ? 'complete'
          : running
            ? 'running'
            : failed
              ? 'failed'
              : here && stopped
                ? 'stopped'
                : here
                  ? 'queued'
                  : 'future'
        const Icon = past
          ? Check
          : failed
            ? TriangleAlert
            : running
              ? LoaderCircle
              : here && stopped
                ? CircleStop
                : here
                  ? Clock3
                  : icons[i]
        const begin = flow.cuts[i - 1] ?? 0
        const width = past
          ? '100%'
          : running
            ? Math.max(2, Math.min(100, (100 * (pct - begin)) / ((flow.cuts[i] ?? 100) - begin))) + '%'
            : '0%'
        const status = past ? '已完成' : here ? statusText[job.status] : '待处理'
        return (
          <div
            key={title}
            className={'flow-stage ' + state}
            aria-current={here ? 'step' : undefined}
            aria-label={title + ' · ' + status}
          >
            {i < 3 && (
              <span className="flow-edge" aria-hidden>
                <i style={{ width }} />
                <ChevronRight size={12} />
              </span>
            )}
            <span className="flow-node">
              <Icon className={running ? 'spin' : ''} size={finished ? 12 : 19} />
            </span>
            <strong>{title}</strong>
            {!finished && job && <small>{status}</small>}
          </div>
        )
      })}
    </div>
  )
}
