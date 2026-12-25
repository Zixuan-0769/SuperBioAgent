import type { Request, Result } from '../../shared/contracts/tasks'
import { stepFor } from '../../shared/tasks/flows'
import { simulate } from './simulator'
export type Execution = {
  signal: AbortSignal
  duration: number
  fail: boolean
  report: (step: number, percent: number) => void
}
export type Provider = {
  execute(request: Request, context: Execution): Promise<Result>
  restore?: (request: Request) => Result
}
export const offlineProvider: Provider = {
  restore: simulate,
  async execute(request, { signal, duration, fail, report }) {
    await new Promise<void>((resolve, reject) => {
      if (signal.aborted) {
        reject(new Error('Canceled'))
        return
      }
      const start = Date.now()
      function tick() {
        const pct = Math.max(0, Math.min(99, Math.floor(((Date.now() - start) / duration) * 100)))
        report(stepFor(request, pct), pct)
      }
      function cleanup() {
        clearInterval(pulse)
        clearTimeout(timer)
        signal.removeEventListener('abort', abort)
      }
      function abort() {
        cleanup()
        reject(new Error('Canceled'))
      }
      const pulse = setInterval(tick, 150)
      const timer = setTimeout(
        () => {
          cleanup()
          if (fail) {
            report(stepFor(request, 70), 70)
            reject(new Error('Scheduled interruption'))
          } else resolve()
        },
        fail ? duration * 0.7 : duration,
      )
      signal.addEventListener('abort', abort, { once: true })
    })
    return simulate(request)
  },
}
