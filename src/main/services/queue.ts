import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import {
  defaults,
  isActive,
  jobSchema,
  requestSchema,
  settingsSchema,
  type Job,
  type Workspace,
  type TaskProgress,
  type Result,
  type Settings,
} from '../../shared/contracts/tasks'
import { offlineProvider, type Provider } from '../providers/analysis'

const fileSchema = z.object({
  schema: z.literal(1),
  jobs: z.array(jobSchema).max(40),
  settings: settingsSchema,
})
export type SavedWorkspace = z.infer<typeof fileSchema>
export class Queue {
  private jobs: Job[] = []
  private settings: Settings = { ...defaults }
  private failNext = false
  private diskWarning = ''
  private controllers = new Map<string, AbortController>()
  private results = new Map<string, Result>()
  private closed = false

  constructor(
    private version: string,
    private notify: (state: Workspace) => void,
    private persist: (state: SavedWorkspace) => void,
    private provider: Provider = offlineProvider,
    private publishProgress?: (update: TaskProgress) => void,
  ) {}

  restore(saved: unknown) {
    if (saved === undefined) return
    const parsed = fileSchema.safeParse(saved)
    if (!parsed.success) {
      this.diskWarning = '无法读取上次的工作区，已使用默认设置。'
      return
    }
    this.settings = parsed.data.settings
    this.jobs = this.settings.persist ? parsed.data.jobs : []
    for (const job of this.jobs) {
      if (isActive(job.status)) {
        job.status = 'interrupted'
        job.ended = Date.now()
      }
    }
  }
  snapshot(): Workspace {
    return {
      jobs: this.jobs,
      settings: this.settings,
      failNext: this.failNext,
      diskWarning: this.diskWarning,
      version: this.version,
    }
  }
  private commit() {
    try {
      this.persist({ schema: 1, settings: this.settings, jobs: this.settings.persist ? this.jobs : [] })
      this.diskWarning = ''
    } catch {
      this.diskWarning = '本地存储不可写，更改可能在退出后丢失。'
    }
    if (!this.closed) this.notify(this.snapshot())
  }
  configure(patch: unknown) {
    this.settings = { ...this.settings, ...settingsSchema.partial().strict().parse(patch) }
    this.commit()
  }
  simulateFailure(value: unknown) {
    this.failNext = z.boolean().parse(value)
    this.commit()
  }
  submit(value: unknown) {
    const request = requestSchema.parse(value)
    if (this.closed || this.jobs.filter((j) => isActive(j.status)).length >= 12)
      throw new Error('任务队列已满，请稍后再试')
    const duration = { fast: 3000, normal: 7800, slow: 15500 }[this.settings.speed]
    const job: Job = {
      id: randomUUID(),
      request,
      created: Date.now(),
      started: null,
      ended: null,
      duration,
      status: 'pending',
      progress: 0,
      fail: this.failNext,
    }
    this.failNext = false
    this.jobs.unshift(job)
    if (this.jobs.length > 40) {
      const oldest = this.jobs.findLastIndex((j) => !isActive(j.status))
      this.results.delete(this.jobs[oldest].id)
      this.jobs.splice(oldest, 1)
    }
    this.pump()
    return job.id
  }
  private pump() {
    if (this.closed) return
    while (this.controllers.size < 2) {
      const job = this.jobs.findLast((j) => j.status === 'pending')
      if (!job) break
      job.status = 'running'
      job.started = Date.now()
      job.step = 0
      const controller = new AbortController()
      this.controllers.set(job.id, controller)
      void this.complete(job, controller)
    }
    this.commit()
  }
  private async complete(job: Job, controller: AbortController) {
    const { signal } = controller
    try {
      const result = await this.provider.execute(job.request, {
        signal,
        duration: job.duration,
        fail: job.fail,
        report: (step, progress) => {
          if (
            signal.aborted ||
            this.closed ||
            job.status !== 'running' ||
            progress === job.progress ||
            progress < 0 ||
            progress >= 100 ||
            !Number.isFinite(progress) ||
            !Number.isInteger(step) ||
            step < 0 ||
            step > 3
          )
            return
          const changed = job.step !== step
          job.progress = progress
          job.step = step
          if (changed || !this.publishProgress) this.commit()
          else this.publishProgress({ id: job.id, step, progress })
        },
      })
      if (signal.aborted || this.closed) return
      this.results.set(job.id, result)
      job.progress = 100
      job.step = 3
      job.status = 'done'
    } catch {
      if (signal.aborted || this.closed) return
      job.status = 'failed'
    }
    job.ended = Date.now()
    this.controllers.delete(job.id)
    this.pump()
  }
  find(id: string) {
    const job = this.jobs.find((j) => j.id === id)
    if (!job) throw new Error('任务不存在')
    return job
  }
  cancel(id: string) {
    const job = this.find(id)
    if (!isActive(job.status)) return
    this.controllers.get(id)?.abort()
    this.controllers.delete(id)
    job.status = 'canceled'
    job.ended = Date.now()
    this.pump()
  }
  remove(id: string) {
    if (isActive(this.find(id).status)) throw new Error('请先取消任务')
    this.jobs = this.jobs.filter((j) => j.id !== id)
    this.results.delete(id)
    this.commit()
  }
  clear() {
    this.jobs = this.jobs.filter((j) => isActive(j.status))
    this.results.clear()
    this.commit()
  }
  result(id: string) {
    const job = this.find(id)
    if (job.status !== 'done') throw new Error('任务尚未完成')
    // Version 1 stores deterministic offline requests only. A remote provider needs its own result storage.
    const result = this.results.get(id) ?? this.provider.restore?.(job.request)
    if (!result) throw new Error('任务数据不可用')
    this.results.set(id, result)
    return result
  }
  close() {
    this.closed = true
    for (const controller of this.controllers.values()) controller.abort()
    this.controllers.clear()
  }
}
