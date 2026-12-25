import type { Result, TraceRow, TraceScenario } from '../contracts/tasks'

export const traceLabels = { order: '乱序返回', cancel: '共享调用取消' }
// Based on the two six/seven-request examples in parallel-dev733.md. Times are display
// percentages chosen for legibility. No recorded host latency or private IDs are embedded.
export function demoTrace(scenario: TraceScenario): Extract<Result, { kind: 'trace' }> {
  const first: TraceRow[] = [
    { id: 'R01', call: 1, admit: 1, start: 5, end: 30, status: 'delivered' },
    { id: 'R02', call: 2, admit: 3, start: 8, end: 36, status: 'delivered' },
  ]
  const items: TraceRow[] =
    scenario === 'order'
      ? [
          ...first,
          { id: 'R03', call: 3, admit: 14, start: 31, end: 90, status: 'delivered' },
          { id: 'R04', call: 3, admit: 17, start: 31, end: 90, status: 'delivered' },
          { id: 'R05', call: 4, admit: 20, start: 37, end: 64, status: 'delivered' },
          { id: 'R06', call: 4, admit: 23, start: 37, end: 64, status: 'delivered' },
        ]
      : [
          ...first,
          { id: 'R03', call: 3, admit: 14, start: 31, end: 43, status: 'canceled' },
          { id: 'R04', call: 3, admit: 17, start: 31, end: 62, status: 'delivered' },
          { id: 'R05', call: 4, admit: 20, start: 37, end: 48, status: 'canceled' },
          { id: 'R06', call: 4, admit: 23, start: 37, end: 56, status: 'canceled' },
          { id: 'R07', call: 5, admit: 46, start: 64, end: 88, status: 'delivered' },
        ]
  return {
    kind: 'trace',
    scenario,
    items,
    receiptOrder: scenario === 'order' ? [1, 2, 4, 3] : [1, 2, 3, 5, 4],
  }
}
