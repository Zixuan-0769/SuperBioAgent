import { Check, ChevronDown, LoaderCircle, X, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, type ReactNode, type CSSProperties, type ButtonHTMLAttributes } from 'react'
import { tasks, type Task, type Status } from '../../../../shared/contracts/tasks'
import { info, statusText } from '../../app/library'

export function Art({ kind, size = 58 }: { kind: Task; size?: number }) {
  const i = tasks.indexOf(kind)
  return (
    <span
      className="task-art"
      aria-hidden
      style={
        {
          '--art': size + 'px',
          backgroundPosition: (i % 3) * 50 + '% ' + Math.floor(i / 3) * 50 + '%',
        } as CSSProperties
      }
    />
  )
}
export function TaskIcon({ kind, size = 18 }: { kind: Task; size?: number }) {
  const { icon: Icon, color } = info[kind]
  return (
    <span className="task-icon" style={{ '--task': color } as CSSProperties}>
      <Icon size={size} />
    </span>
  )
}
export function IconButton({
  icon: Icon,
  label,
  size = 18,
  ...props
}: { icon: LucideIcon; label: string; size?: number } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      type="button"
      aria-label={label}
      title={label}
      className={'icon-button ' + (props.className ?? '')}
    >
      <Icon size={size} />
    </button>
  )
}
export function Pill({ status }: { status: Status }) {
  return (
    <span className={'status ' + status}>
      {status === 'running' ? (
        <LoaderCircle className="spin" size={13} />
      ) : status === 'done' ? (
        <Check size={14} />
      ) : (
        <i />
      )}
      {statusText[status]}
    </span>
  )
}
export function Select<T extends string | number>({
  label,
  value,
  options,
  onChange,
  labels = {},
  disabled = false,
}: {
  label: string
  value: T
  options: readonly T[]
  onChange: (v: T) => void
  labels?: Partial<Record<T, string>>
  disabled?: boolean
}) {
  return (
    <span className="select">
      <select
        aria-label={label}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(options[e.currentTarget.selectedIndex])}
      >
        {options.map((v) => (
          <option key={v} value={v}>
            {labels[v] ?? String(v)}
          </option>
        ))}
      </select>
      <ChevronDown size={15} />
    </span>
  )
}
export function Segments<T extends string | number>({
  label,
  options,
  value,
  onChange,
  labels = {},
  disabled = false,
}: {
  label: string
  options: readonly T[]
  value: T
  onChange: (v: T) => void
  labels?: Partial<Record<T, string>>
  disabled?: boolean
}) {
  return (
    <div role="group" aria-label={label} className="segments">
      {options.map((v) => (
        <button
          type="button"
          disabled={disabled}
          key={v}
          aria-pressed={v === value}
          onClick={() => onChange(v)}
        >
          {labels[v] ?? String(v)}
        </button>
      ))}
    </div>
  )
}
export function Dialog({
  title,
  children,
  onClose,
  className = '',
}: {
  title: string
  children: ReactNode
  onClose: () => void
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className={className}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="dialog-body">
        <div className="dialog-title">
          <h2>{title}</h2>
          <IconButton icon={X} label="关闭" onClick={onClose} />
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Heading({
  title,
  summary,
  children,
}: {
  title: string
  summary?: string
  children?: ReactNode
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {summary && <p>{summary}</p>}
      </div>
      {children}
    </div>
  )
}
