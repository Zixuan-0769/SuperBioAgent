import type { InputFor } from '../../../../shared/contracts/tasks'
import { Field, Hint } from '../../shared/ui/Fields'
import { Segments } from '../../shared/ui/elements'
import { scenes } from '../../../../shared/tasks/samples'
export function DockFields({
  draft: r,
  set,
}: {
  draft: InputFor<'dock'>
  set: (next: InputFor<'dock'>) => void
}) {
  return (
    <>
      <Field name="几何场景">
        <Segments
          label="几何场景"
          options={['a', 'b'] as const}
          value={r.scene}
          labels={scenes}
          onChange={(scene) => set({ ...r, scene })}
        />
      </Field>
      <Field name="展示姿态数">
        <Segments
          label="展示姿态数"
          value={r.count}
          options={[3, 5] as const}
          onChange={(count) => set({ ...r, count })}
        />
      </Field>
      <Hint>姿态编号按观察顺序排列，可在结果中切换三维视角。</Hint>
    </>
  )
}
