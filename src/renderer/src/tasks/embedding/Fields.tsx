import type { InputFor } from '../../../../shared/contracts/tasks'
import { Field, Hint, SequenceInput } from '../../shared/ui/Fields'
import { Segments } from '../../shared/ui/elements'
import { domain } from '../../../../shared/contracts/tasks'
export function EmbeddingFields({
  draft: r,
  set,
}: {
  draft: InputFor<'embedding'>
  set: (next: InputFor<'embedding'>) => void
}) {
  return (
    <>
      <SequenceInput
        label={domain(r.model) === '文本' ? '输入文本' : '输入序列'}
        limit={512}
        model={r.model}
        value={r.input}
        set={(input) => set({ ...r, input })}
      />
      {r.model === 'ScientistTextEncoder' ? (
        <Hint>文本将合并为一个 64 维向量。</Hint>
      ) : (
        <>
          <Field name="读取方式">
            <Segments
              label="读取方式"
              options={['mean', 'token'] as const}
              value={r.pooling}
              labels={{ mean: '整体向量', token: '逐位置向量' }}
              onChange={(pooling) => set({ ...r, pooling })}
            />
          </Field>
          <Hint>
            {r.pooling === 'mean'
              ? '整条序列显示为一组 64 维向量。'
              : '每个输入位置分别显示 64 个特征维度。'}
          </Hint>
        </>
      )}
    </>
  )
}
