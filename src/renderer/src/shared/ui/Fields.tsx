import { useRef, useState, type ReactNode } from 'react'
import { FileUp, Shuffle, Info } from 'lucide-react'
import { domain, cleanInput } from '../../../../shared/contracts/tasks'
import { sample } from '../../../../shared/tasks/samples'
import { useApp } from '../../app/state'
export function Field({ name, extra, children }: { name: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <div className="field">
      <div className="field-name">
        <strong>{name}</strong>
        {extra}
      </div>
      {children}
    </div>
  )
}
export function SequenceInput({
  model,
  value,
  set,
  label,
  limit,
  short = false,
}: {
  model: string
  value: string
  set: (value: string) => void
  label: string
  limit: number
  short?: boolean
}) {
  const { notice } = useApp()
  const input = useRef<HTMLInputElement>(null)
  const [over, drag] = useState(false)
  const isText = domain(model) === '文本'
  const length = cleanInput(value, model).length
  const read = async (file?: File) => {
    if (!file) return
    if (file.size > 8192 || !/\.(fa|fna|faa|fasta|txt)$/i.test(file.name)) {
      notice('请选择 8 KB 以内的 FASTA 或 TXT 文件')
      return
    }
    try {
      const data = await file.text()
      if (data.includes('\0') || data.includes('�')) throw new Error()
      set(data.trim())
    } catch {
      notice('无法读取这个文件，请使用 UTF-8 纯文本。')
    }
  }
  return (
    <Field name={label} extra={!isText && <span className="minor">{domain(model)}</span>}>
      <div
        className={'sequence' + (over ? ' over' : '')}
        onDragOver={(e) => {
          e.preventDefault()
          if (!e.currentTarget.closest('fieldset:disabled')) drag(true)
        }}
        onDragLeave={() => drag(false)}
        onDrop={(e) => {
          e.preventDefault()
          drag(false)
          if (!e.currentTarget.closest('fieldset:disabled')) void read(e.dataTransfer.files[0])
        }}
      >
        <textarea
          aria-label={label}
          className={(short ? 'short ' : '') + (isText ? '' : 'mono')}
          wrap="soft"
          spellCheck={false}
          maxLength={8192}
          value={value}
          onChange={(e) => set(e.target.value)}
          placeholder={isText ? '输入普通文本' : '粘贴单条序列或拖入 FASTA 文件'}
        />
        <div className="input-tools">
          <input
            ref={input}
            hidden
            type="file"
            accept=".txt,.fa,.faa,.fasta,.fna"
            onChange={(e) => {
              void read(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <button type="button" onClick={() => input.current?.click()}>
            <FileUp size={14} />
            导入
          </button>
          <button type="button" onClick={() => set(sample(model, value === sample(model)))}>
            <Shuffle size={14} />
            换一条
          </button>
          <span className={length > limit ? 'error-text' : ''}>
            {length} / {limit}
          </span>
        </div>
      </div>
    </Field>
  )
}

export function Hint({ children }: { children: ReactNode }) {
  return (
    <div className="hint">
      <Info size={15} />
      <span>{children}</span>
    </div>
  )
}
