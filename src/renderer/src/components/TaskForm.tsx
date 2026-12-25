import { useRef, useState, type ReactNode } from 'react'
import { FileUp, Info, Layers, Play, RotateCcw, Shuffle, Square, TriangleAlert } from 'lucide-react'
import {
  cleanInput,
  domain,
  isActive,
  modelOptions,
  requestSchema,
  type Job,
  type Request,
} from '../../../shared/contracts'
import { traceLabels } from '../../../shared/trace'
import { datasets, prefixes, preset, sample, scenes, structures } from '../../../shared/samples'
import { service, useApp } from '../state'
import { Select, Segments } from './ui'

function Field({ name, extra, children }: { name: string; extra?: ReactNode; children: ReactNode }) {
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
function SequenceInput({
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
            换示例
          </button>
          <span className={length > limit ? 'error-text' : ''}>
            {length} / {limit}
          </span>
        </div>
      </div>
    </Field>
  )
}

function SpecificFields({ draft: r, set }: { draft: Request; set: (next: Request) => void }) {
  switch (r.kind) {
    case 'embedding':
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
            <Hint>对应上游普通文本验证场景。本机使用 64 维模拟向量，不发送网络请求。</Hint>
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
                  ? '整条序列显示为一组 64 维示例向量。'
                  : '每个输入位置分别显示 64 个示例维度。'}
              </Hint>
            </>
          )}
        </>
      )
    case 'generation':
      return (
        <>
          <Field name="演示前缀">
            <div className="tape-options">
              {(['A', 'B', 'C'] as const).map((sample) => (
                <button
                  type="button"
                  aria-pressed={r.sample === sample}
                  key={sample}
                  onClick={() => set({ ...r, sample })}
                >
                  {prefixes[sample]}
                  <small>样例 {sample}</small>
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
          <Hint>用预设的图形符号模拟逐步输出，演示流式交互。不会生成真实生物序列。</Hint>
        </>
      )
    case 'scoring':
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
    case 'mask': {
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
    case 'contact':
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
    case 'fold':
      return (
        <>
          <Field name="参考样例" extra={<span className="minor">RCSB PDB</span>}>
            <div className="radio-list">
              {(['1UBQ', '1EMA'] as const).map((pdb) => (
                <button
                  key={pdb}
                  type="button"
                  aria-pressed={r.pdb === pdb}
                  onClick={() => set({ ...r, pdb })}
                >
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
          <Hint>运行后显示所选的公开结构，切换模型只改变演示配置。</Hint>
        </>
      )
    case 'cell':
      return (
        <>
          <Field name="模拟数据集">
            <Select
              label="模拟数据集"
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
              合成表达样例
              <small>
                {r.size} 个细胞 · {r.dataset === 'paired' ? 2 : 4} 个分组
              </small>
            </div>
          </div>
          <Hint>二维投影只展示模拟分布。单击图例可单独隐藏或显示某个群体。</Hint>
        </>
      )
    case 'dock':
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
          <Hint>使用虚构几何体演示空间关系。姿态编号仅代表观察顺序，没有能量或亲和力含义。</Hint>
        </>
      )
    case 'benchmark':
      if ('scenario' in r)
        return (
          <>
            <Field name="回放场景">
              <Segments
                label="回放场景"
                value={r.scenario}
                options={['order', 'cancel'] as const}
                labels={traceLabels}
                onChange={(scenario) => set({ ...r, scenario })}
              />
            </Field>
            <div className="dataset-note">
              <Layers size={20} />
              <div>
                普通文本 · dev733
                <small>
                  {r.scenario === 'order' ? '6 个请求 · 4 次调用' : '7 个请求 · 5 次调用'} · 双并发
                </small>
              </div>
            </div>
            <Hint>参照上游 CPU 验证记录重画事件顺序。横轴为演示进度，不代表实际耗时。</Hint>
          </>
        )
      return (
        <>
          <Field name="最大批量">
            <Segments
              label="最大批量"
              value={r.batch}
              options={[2, 4, 8, 16] as const}
              onChange={(batch) => set({ ...r, batch })}
            />
          </Field>
          <Field name="请求数量">
            <Segments
              label="请求数量"
              value={r.requests}
              options={[32, 64, 128] as const}
              onChange={(requests) => set({ ...r, requests })}
            />
          </Field>
          <div className="dataset-note">
            <Layers size={20} />
            <div>
              {Math.log2(r.batch) + 1} 组批量
              <small>
                {[1, 2, 4, 8, 16]
                  .filter((b) => b <= r.batch)
                  .map((b) => 'B' + b)
                  .join(' · ')}
              </small>
            </div>
          </div>
          <Hint>模拟批量从 1 到 {r.batch} 的表现，不测量本机或服务端硬件性能。</Hint>
        </>
      )
  }
}
function Hint({ children }: { children: ReactNode }) {
  return (
    <div className="hint">
      <Info size={15} />
      <span>{children}</span>
    </div>
  )
}
export function TaskForm({
  job,
  draft,
  update,
  run,
}: {
  job?: Job
  draft: Request
  update: (next: Request) => void
  run: () => void
}) {
  const { go } = useApp()
  const parsed = requestSchema.safeParse(draft)
  const active = job && isActive(job.status)
  const changeModel = (model: string) => {
    const next = preset(draft.kind, model)
    if (domain(draft.model) === domain(model)) {
      update({ ...draft, model } as Request)
    } else if (draft.kind === 'embedding' && next.kind === 'embedding') {
      update({ ...next, pooling: model === 'ScientistTextEncoder' ? 'mean' : draft.pooling })
    } else update(next)
  }
  return (
    <form
      className="surface composer"
      onSubmit={(e) => {
        e.preventDefault()
        if (!active && parsed.success) run()
      }}
    >
      <header className="panel-head">
        <h3>{job ? '任务配置' : '参数设置'}</h3>
        {job ? (
          <button
            type="button"
            className="link"
            onClick={() => go({ page: 'task', kind: draft.kind, original: draft })}
          >
            编辑并新建
          </button>
        ) : (
          <button className="link quiet" type="button" onClick={() => update(preset(draft.kind))}>
            <RotateCcw size={13} />
            重置
          </button>
        )}
      </header>
      <fieldset disabled={!!job}>
        {draft.kind === 'benchmark' && (
          <Field name="演示内容">
            <Segments
              label="演示内容"
              options={['batch', 'trace'] as const}
              value={'scenario' in draft ? 'trace' : 'batch'}
              labels={{ batch: '批量对比', trace: '并发回放' }}
              onChange={(mode) => {
                if ((mode === 'trace') !== 'scenario' in draft)
                  update(
                    mode === 'batch'
                      ? preset('benchmark')
                      : { kind: 'benchmark', model: '文本验证', scenario: 'order' },
                  )
              }}
            />
          </Field>
        )}
        {!('scenario' in draft) && (
          <Field name="演示模型">
            <Select
              label="演示模型"
              options={modelOptions[draft.kind] as readonly string[]}
              value={draft.model}
              onChange={changeModel}
            />
          </Field>
        )}
        <SpecificFields draft={draft} set={update} />
      </fieldset>
      <div className="compose-actions">
        {!parsed.success && (
          <p role="alert" className="error-text">
            <TriangleAlert size={15} />
            {parsed.error.issues[0].message}
          </p>
        )}
        {active ? (
          <button className="btn stop" type="button" onClick={() => service.cancel(job.id)}>
            <Square size={13} fill="currentColor" />
            取消任务
          </button>
        ) : (
          <button type="submit" disabled={!parsed.success} className="btn primary">
            {job ? <RotateCcw size={16} /> : <Play size={14} fill="currentColor" />}
            {job ? (job.status === 'done' ? '重新运行' : '重试任务') : '运行任务'}
            <kbd>Ctrl ↵</kbd>
          </button>
        )}
      </div>
    </form>
  )
}
