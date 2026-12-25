import type { InputFor } from '../../../../shared/contracts/tasks'
import { Field, Hint } from '../../shared/ui/Fields'
import { Select, Segments } from '../../shared/ui/elements'
import { datasets } from '../../../../shared/tasks/samples'
import { Layers } from 'lucide-react'
export function CellFields({
  draft: r,
  set,
}: {
  draft: InputFor<'cell'>
  set: (next: InputFor<'cell'>) => void
}) {
  return (
    <>
      <Field name="数据集">
        <Select
          label="数据集"
          options={['islands', 'arc', 'paired'] as const}
          value={r.dataset}
          labels={datasets}
          onChange={(dataset) => set({ ...r, dataset })}
        />
      </Field>
      <Field name="细胞数量">
        <Segments
          label="细胞数量"
          value={r.size}
          options={[240, 600, 1200] as const}
          onChange={(size) => set({ ...r, size })}
        />
      </Field>
      <div className="dataset-note">
        <Layers size={20} />
        <div>
          表达矩阵
          <small>
            {r.size} 个细胞 · {r.dataset === 'paired' ? 2 : 4} 个分组
          </small>
        </div>
      </div>
      <Hint>单击图例可单独隐藏或显示某个群体。</Hint>
    </>
  )
}
