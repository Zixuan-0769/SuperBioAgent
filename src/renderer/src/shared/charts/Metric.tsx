import type { ReactNode } from 'react'
import type { Result } from '../../../../shared/contracts/tasks'
export type Output<K extends Result['kind']> = Extract<Result, { kind: K }>
export function Metric({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="metric">
      <small>{name}</small>
      <strong>{children}</strong>
    </div>
  )
}
