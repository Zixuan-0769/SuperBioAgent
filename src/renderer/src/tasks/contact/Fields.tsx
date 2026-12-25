import type { InputFor } from '../../../../shared/contracts/tasks'
import { Hint, SequenceInput } from '../../shared/ui/Fields'

export function ContactFields({
  draft: r,
  set,
}: {
  draft: InputFor<'contact'>
  set: (next: InputFor<'contact'>) => void
}) {
  return (
    <>
      <SequenceInput
        label="输入序列"
        limit={96}
        model={r.model}
        value={r.input}
        set={(input) => set({ ...r, input })}
      />
      <Hint>每个位置对应矩阵的一行和一列。运行后可以调整显示阈值，检查任意一对位置。</Hint>
    </>
  )
}
