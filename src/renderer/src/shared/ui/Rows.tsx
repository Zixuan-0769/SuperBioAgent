import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
export function Row({
  icon: Icon,
  title,
  body,
  children,
}: {
  icon: LucideIcon
  title: string
  body: string
  children: ReactNode
}) {
  return (
    <div className="pref-row">
      <Icon size={20} />
      <div>
        <strong>{title}</strong>
        <p>{body}</p>
      </div>
      {children}
    </div>
  )
}
export function Toggle({ label, on, toggle }: { label: string; on: boolean; toggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={on}
      className="toggle"
      onClick={toggle}
    >
      <span />
    </button>
  )
}
