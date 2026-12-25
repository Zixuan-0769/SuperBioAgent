import { useEffect, useState } from 'react'
import {
  Check,
  ChevronLeft,
  Clock3,
  Download,
  FileJson2,
  FileSpreadsheet,
  Hourglass,
  Info,
  LoaderCircle,
  Maximize2,
  Minimize2,
  TimerOff,
  TriangleAlert,
} from 'lucide-react'
import {
  isActive,
  requestSchema,
  type Job,
  type Request,
  type Result,
  type Task,
} from '../../../shared/contracts'
import { Timeline } from '../charts/Timeline'
import { demoTrace } from '../../../shared/trace'
import { symbolTape } from '../../../shared/tape'
import { preset, prefixes, stages } from '../../../shared/samples'
import { info, elapsed, progress, statusText, type Route } from '../library'
import { service, useApp, useClock, useEscape } from '../state'
import { Art, IconButton, Pill } from '../components/ui'
import { TaskForm } from '../components/TaskForm'
import { Display } from '../charts/Display'

function Waiting({ kind, trace }: { kind: Task; trace: boolean }) {
  const meta = trace ? { output: '并发时间轴' } : info[kind]
  return (
    <div className="waiting">
      <div className="preview-art">
        <Art kind={kind} size={110} />
      </div>
      <h2>{meta.output}</h2>
      <p>运行任务后，在这里查看{meta.output}。</p>
      <div className="preview-steps">
        {(trace ? ['准备文本请求', '模拟并发派发', '按 ID 对应结果', '核对调用回执'] : stages[kind]).map(
          (step, i) => (
            <div key={step}>
              <span>{i + 1}</span>
              {step}
            </div>
          ),
        )}
      </div>
    </div>
  )
}
function Active({ job }: { job: Job }) {
  const { jobs, go } = useApp()
  const now = useClock(true, 80)
  const pct = progress(job, now)
  const steps = stages[job.request.kind]
  const step = Math.min(3, Math.floor(pct / 25))
  const waiting = job.status === 'pending'
  const position =
    jobs
      .filter((j) => j.status === 'pending')
      .reverse()
      .findIndex((j) => j.id === job.id) + 1
  const request = job.request
  const tape = request.kind === 'generation' ? symbolTape(request) : ''
  if (!waiting && 'scenario' in request)
    return (
      <div className="chart-body" role="status">
        <Timeline trace={demoTrace(request.scenario)} pct={pct} />
        <button className="link" onClick={() => go({ page: 'history' })}>
          查看任务记录
        </button>
      </div>
    )
  return (
    <div className="progress-box" role="status">
      <div className={'progress-dial' + (waiting ? ' waiting-dial' : '')}>
        <svg viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r="45" />
          <circle cx="50" cy="50" r="45" strokeDasharray={pct * 2.8274 + ' 283'} />
        </svg>
        {waiting ? (
          <Hourglass size={32} />
        ) : (
          <strong>
            {pct}
            <span>%</span>
          </strong>
        )}
      </div>
      <h2 aria-live="polite">{waiting ? '排队中 · 第 ' + position + ' 位' : steps[step] + '…'}</h2>
      <p>{waiting ? '有空闲位置时会自动运行。' : '已用时 ' + elapsed(job, now) + ' · 可切换到其他页面'}</p>
      {!waiting && request.kind === 'generation' && (
        <div className="live-tape">
          {prefixes[request.sample]}{' '}
          <b>
            {tape
              .slice(0, Math.max(0, Math.floor(((pct - 30) / 65) * tape.length)))
              .split('')
              .join(' ')}
          </b>
        </div>
      )}
      {!waiting && (
        <div className="run-steps">
          {steps.map((s, i) => (
            <div key={s} className={i === step ? 'current' : i < step ? 'past' : ''}>
              {i < step ? (
                <Check size={14} />
              ) : i === step ? (
                <LoaderCircle className="spin" size={14} />
              ) : (
                <span />
              )}
              {s}
            </div>
          ))}
        </div>
      )}
      <button className="link" onClick={() => go({ page: 'history' })}>
        查看任务记录
      </button>
    </div>
  )
}
function Done({ job }: { job: Job }) {
  const [result, setResult] = useState<Result>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let stale = false
    service
      .result(job.id)
      .then((value) => {
        if (!stale) setResult(value)
      })
      .catch(() => {
        if (!stale) setFailed(true)
      })
    return () => {
      stale = true
    }
  }, [job.id])
  if (failed) return <div className="empty">记录已不可用，请重新运行。</div>
  return result ? (
    <Display result={result} job={job} />
  ) : (
    <div className="empty">
      <LoaderCircle className="spin" />
    </div>
  )
}
function Stopped({ job }: { job: Job }) {
  const message =
    job.status === 'canceled'
      ? '这次任务已停止，原始配置仍在。'
      : job.status === 'interrupted'
        ? '应用上次退出时，此任务尚未完成。'
        : job.fail
          ? '本次演示按设置模拟了一次失败，重试可恢复正常。'
          : '未能准备显示数据，请重试。'
  const Icon = job.status === 'failed' ? TriangleAlert : TimerOff
  return (
    <div className="empty stopped">
      <Icon size={35} />
      <h2>{job.status === 'failed' ? '任务失败' : statusText[job.status]}</h2>
      <p>{message}</p>
      <p>点击「重试任务」使用相同的配置重新运行。</p>
    </div>
  )
}
function ExportMenu({ job }: { job: Job }) {
  const { notice } = useApp()
  const [open, set] = useState(false)
  useEscape(() => set(false))
  async function save(format: 'json' | 'csv') {
    set(false)
    try {
      if (await service.save(job.id, format)) notice('已导出 ' + format.toUpperCase() + ' 文件')
    } catch {
      notice('导出失败，请选择可写的位置。')
    }
  }
  return (
    <div className="export">
      <button className="link" onClick={() => set(!open)} aria-expanded={open}>
        <Download size={15} />
        导出
      </button>
      {open && (
        <>
          <div className="scrim" onClick={() => set(false)} />
          <div className="layer export-choices">
            <button onClick={() => save('json')}>
              <FileJson2 size={17} />
              完整记录 JSON
            </button>
            <button onClick={() => save('csv')}>
              <FileSpreadsheet size={17} />
              结果数据 CSV
            </button>
          </div>
        </>
      )}
    </div>
  )
}
export function TaskPage({ route }: { route: Extract<Route, { page: 'task' }> }) {
  const { jobs, go, drafts, saveDraft, launch } = useApp()
  const job = jobs.find((j) => j.id === route.id)
  const kind = route.kind
  const [draft, set] = useState<Request>(
    () =>
      job?.request ??
      route.original ??
      (route.model ? preset(kind, route.model) : (drafts[kind] ?? preset(kind))),
  )
  const [wide, expand] = useState(false)
  const update = (next: Request) => {
    set(next)
    saveDraft(next)
  }
  useEscape(() => expand(false))
  const active = job && isActive(job.status)
  useEffect(() => {
    const keyListener = (e: KeyboardEvent) => {
      if (
        (!route.id || job) &&
        !e.repeat &&
        !active &&
        e.key === 'Enter' &&
        e.ctrlKey &&
        !document.querySelector('dialog[open]') &&
        requestSchema.safeParse(draft).success
      ) {
        e.preventDefault()
        void launch(draft)
      }
    }
    window.addEventListener('keydown', keyListener)
    return () => window.removeEventListener('keydown', keyListener)
  }, [draft, active, launch, route.id, job])
  if (route.id && !job)
    return (
      <div className="empty">
        <Info size={28} />
        <h2>这条记录已移除</h2>
        <button className="btn" onClick={() => go({ page: 'history' })}>
          <ChevronLeft size={16} />
          返回任务记录
        </button>
      </div>
    )
  return (
    <div className={'task-page' + (wide ? ' expanded' : '')}>
      <div className="task-heading">
        <Art kind={kind} size={62} />
        <div>
          <h1>{info[kind].name}</h1>
          <p>{info[kind].intro}</p>
        </div>
        {job && <Pill status={job.status} />}
      </div>
      <div className="split-view">
        <TaskForm job={job} draft={draft} update={update} run={() => void launch(draft)} />
        <section className="surface output">
          <header className="panel-head">
            <h3>
              {!job ? '结果预览' : active ? '任务进度' : job.status === 'done' ? '模拟结果' : '任务状态'}
            </h3>
            {job?.status === 'done' ? (
              <div className="output-tools">
                <ExportMenu job={job} />
                <IconButton
                  label={wide ? '缩小结果' : '放大结果'}
                  onClick={() => expand(!wide)}
                  size={16}
                  icon={wide ? Minimize2 : Maximize2}
                />
              </div>
            ) : (
              <span className="minor">{draft.model}</span>
            )}
          </header>
          {!job ? (
            <Waiting kind={kind} trace={'scenario' in draft} />
          ) : active ? (
            <Active job={job} />
          ) : job.status === 'done' ? (
            <Done job={job} />
          ) : (
            <Stopped job={job} />
          )}
          {job && (
            <footer className="result-footer">
              <span>{job.request.model}</span>
              <span className="mono">#{job.id.slice(0, 8)}</span>
              {job.ended && (
                <span>
                  <Clock3 size={13} />
                  {elapsed(job, job.ended)}
                </span>
              )}
            </footer>
          )}
        </section>
      </div>
      <p className="task-footnote">
        <Info size={14} />
        离线模拟 · 仅供软件演示，不产生真实模型预测。
      </p>
    </div>
  )
}
