import type { InputFor } from '../../../../shared/contracts/tasks'
import { Field, SequenceInput } from '../../shared/ui/Fields'
import { Segments } from '../../shared/ui/elements'
import { cleanInput } from '../../../../shared/contracts/tasks'
export function MaskFields({
  draft: r,
  set,
}: {
  draft: InputFor<'mask'>
  set: (next: InputFor<'mask'>) => void
}) {
  const input = cleanInput(r.input, r.model)
  return (
    <>
      <SequenceInput
        short
        label="输入序列"
        limit={128}
        model={r.model}
        value={r.input}
        set={(value) =>
          set({
            ...r,
            input: value,
            position: Math.max(1, Math.min(cleanInput(value, r.model).length, r.position)),
          })
        }
      />
      <Field name="选择掩码位置" extra={<span className="minor">位置 {r.position}</span>}>
        <div className="mask-strip">
          {Array.from(input.slice(0, 128), (c, i) => (
            <button
              type="button"
              key={i}
              title={'位置 ' + (i + 1)}
              aria-label={'位置 ' + (i + 1) + ' ' + c}
              aria-pressed={r.position === i + 1}
              onClick={() => set({ ...r, position: i + 1 })}
            >
              {r.position === i + 1 ? '?' : c}
            </button>
          ))}
        </div>
      </Field>
      <Field name="候选数量">
        <Segments
          label="候选数量"
          options={[3, 4] as const}
          value={r.top}
          onChange={(top) => set({ ...r, top })}
        />
      </Field>
    </>
  )
}
