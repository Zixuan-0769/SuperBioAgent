import type { InputFor } from '../../../../shared/contracts/tasks'
import { SequenceInput } from '../../shared/ui/Fields'

export function ScoringFields({
  draft: r,
  set,
}: {
  draft: InputFor<'scoring'>
  set: (next: InputFor<'scoring'>) => void
}) {
  return (
    <>
      <SequenceInput
        short
        label="序列 A"
        limit={512}
        model={r.model}
        value={r.input}
        set={(input) => set({ ...r, input })}
      />
      <SequenceInput
        short
        label="序列 B"
        limit={512}
        model={r.model}
        value={r.comparison}
        set={(comparison) => set({ ...r, comparison })}
      />
    </>
  )
}
