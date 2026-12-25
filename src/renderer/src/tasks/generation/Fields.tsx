import type { InputFor } from '../../../../shared/contracts/tasks'
import { Field, Hint } from '../../shared/ui/Fields'
import { Segments } from '../../shared/ui/elements'
import { prefixes } from '../../../../shared/tasks/samples'
export function GenerationFields({
  draft: r,
  set,
}: {
  draft: InputFor<'generation'>
  set: (next: InputFor<'generation'>) => void
}) {
  return (
    <>
      <Field name="起始前缀">
        <div className="tape-options">
          {(['A', 'B', 'C'] as const).map((sample) => (
            <button
              type="button"
              aria-pressed={r.sample === sample}
              key={sample}
              onClick={() => set({ ...r, sample })}
            >
              {prefixes[sample]}
              <small>前缀 {sample}</small>
            </button>
          ))}
        </div>
      </Field>
      <Field name="续写长度" extra={<span className="minor">符号数</span>}>
        <Segments
          label="续写长度"
          value={r.length}
          options={[12, 24, 48] as const}
          onChange={(length) => set({ ...r, length })}
        />
      </Field>
      <Hint>输出区逐步显示符号。起始前缀不计入续写长度。</Hint>
    </>
  )
}
