import type { InputFor } from '../../../../shared/contracts/tasks'
import { Field, Hint } from '../../shared/ui/Fields'
import { Segments } from '../../shared/ui/elements'
import { structures } from '../../../../shared/tasks/samples'
export function FoldFields({
  draft: r,
  set,
}: {
  draft: InputFor<'fold'>
  set: (next: InputFor<'fold'>) => void
}) {
  return (
    <>
      <Field name="参考结构" extra={<span className="minor">RCSB PDB</span>}>
        <div className="radio-list">
          {(['1UBQ', '1EMA'] as const).map((pdb) => (
            <button key={pdb} type="button" aria-pressed={r.pdb === pdb} onClick={() => set({ ...r, pdb })}>
              <span className="radio" />
              <div>
                {structures[pdb]}
                <small>
                  {pdb} · {pdb === '1UBQ' ? 76 : 225} 个 Cα 坐标
                </small>
              </div>
            </button>
          ))}
        </div>
      </Field>
      <Field name="初始视图">
        <Segments
          label="初始视图"
          options={['ribbon', 'trace', 'spheres'] as const}
          value={r.style}
          onChange={(style) => set({ ...r, style })}
          labels={{ ribbon: '带状', trace: '骨架', spheres: '球体' }}
        />
      </Field>
      <Hint>结构来自 RCSB PDB。可在结果中切换显示方式和视角。</Hint>
    </>
  )
}
