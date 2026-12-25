import { modelTitle } from '../../../../shared/models/manifest'
import { useState } from 'react'
import { ChevronRight, Clock3, Plus, Search, Trash2, X, RotateCcw } from 'lucide-react'
import { isActive, type Job } from '../../../../shared/contracts/tasks'
import { elapsed, info, labelFor, progress, statusText, when } from '../../app/library'
import { service, useApp, useClock } from '../../app/state'
import { Heading, IconButton, TaskIcon, Pill } from '../../shared/ui/elements'

export function JobRows({ jobs, full = false }: { jobs: Job[]; full?: boolean }) {
  const { selectJob, launch, confirm } = useApp()
  const now = useClock(
    jobs.some((j) => isActive(j.status)),
    400,
  )
  return (
    <div className="job-rows surface">
      {jobs.map((job) => {
        const active = isActive(job.status)
        const kind = job.request.kind
        return (
          <div key={job.id} className="job-row" data-job-id={job.id}>
            <button
              type="button"
              className="job-open"
              onClick={() => selectJob(job)}
              title={'查看任务 ' + job.id.slice(0, 8)}
            >
              <TaskIcon kind={kind} size={21} />
              <div>
                <strong>{info[kind].name}</strong>
                <small>{labelFor(job.request)}</small>
              </div>
              <div className="job-model">
                {modelTitle(job.request)}
                {full && <small>{job.id.slice(0, 8)}</small>}
              </div>
              <div className="job-time">
                {when(job.created)}
                {full && <small>{elapsed(job, now)}</small>}
              </div>
              <div>
                <Pill status={job.status} />
                {job.status === 'running' && <progress value={progress(job, now)} max={100} />}
              </div>
              <ChevronRight className="muted" size={15} />
            </button>
            {full && (
              <div className="row-tools">
                {active ? (
                  <IconButton label="取消任务" icon={X} onClick={() => service.cancel(job.id)} />
                ) : (
                  <>
                    <IconButton
                      label="重新运行"
                      size={16}
                      icon={RotateCcw}
                      onClick={() => launch(job.request)}
                    />
                    <IconButton
                      label="删除记录"
                      size={16}
                      icon={Trash2}
                      onClick={() =>
                        confirm(
                          '删除这条记录？',
                          '本机保存的这条任务记录将被移除。已导出的文件会保留。',
                          '删除',
                          () => void service.remove(job.id),
                        )
                      }
                    />
                  </>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
const filters = ['全部', '进行中', '已完成', '未完成', '已取消', '已中断'] as const
export function History() {
  const { jobs, go, settings, confirm } = useApp()
  const [query, set] = useState('')
  const [filter, choose] = useState<(typeof filters)[number]>('全部')
  const rows = jobs.filter((j) => {
    const group = isActive(j.status) ? '进行中' : statusText[j.status]
    const words = [
      info[j.request.kind].name,
      j.id,
      labelFor(j.request),
      statusText[j.status],
      j.request.model,
      modelTitle(j.request),
      j.request.file?.filename,
    ]
      .join(' ')
      .toLowerCase()
    return (group === filter || filter === '全部') && words.includes(query.toLowerCase().trim())
  })
  const finished = jobs.filter((j) => !isActive(j.status)).length
  return (
    <>
      <Heading
        title="任务记录"
        summary={
          settings.persist
            ? '本机保留最近 40 条记录，最多同时运行两个任务。'
            : '当前只保留本次会话的记录，退出后自动清除。'
        }
      >
        <button
          className="btn"
          disabled={!finished}
          onClick={() =>
            confirm(
              '清空已结束的记录？',
              '将移除 ' + finished + ' 条本地记录。运行中和排队中的任务会保留。',
              '清空记录',
              () => void service.clear(),
            )
          }
        >
          <Trash2 size={15} />
          清空记录
        </button>
      </Heading>
      <div className="filter-bar">
        <div className="filters">
          {filters.map((v) => (
            <button key={v} aria-pressed={v === filter} onClick={() => choose(v)}>
              {v}
            </button>
          ))}
        </div>
        <label className="search-box">
          <Search size={16} />
          <input
            placeholder="搜索任务名称、模型或编号"
            aria-label="搜索任务记录"
            value={query}
            onChange={(e) => set(e.target.value)}
          />
        </label>
      </div>
      {rows.length > 0 ? (
        <JobRows full jobs={rows} />
      ) : (
        <div className="surface empty">
          <Clock3 size={36} />
          <h2>{jobs.length ? '没有匹配的记录' : '还没有任务记录'}</h2>
          <p>
            {jobs.length
              ? '请调整筛选条件，或使用其他关键词。'
              : '从工作台发起分析，在这里查看进度与结果。'}
          </p>
          {jobs.length ? (
            <button
              className="btn"
              onClick={() => {
                set('')
                choose('全部')
              }}
            >
              重置筛选
            </button>
          ) : (
            <button className="btn primary" onClick={() => go({ page: 'home' })}>
              <Plus size={16} />
              新建任务
            </button>
          )}
        </div>
      )}
    </>
  )
}
