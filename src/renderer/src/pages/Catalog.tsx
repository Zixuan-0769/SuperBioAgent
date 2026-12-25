import { useState } from 'react'
import { ArrowUpRight, Boxes, ChevronRight, Search, X } from 'lucide-react'
import { modelOptions, tasks } from '../../../shared/contracts'
import { useApp } from '../state'
import { Dialog, Heading, IconButton, Select, TaskIcon } from '../components/ui'
import { info } from '../library'
import dataset from '../data/catalog.json'

const { models, audit } = dataset
const groups = ['全部分类', ...new Set(models.map((m) => m.group))]
const states: Record<string, string> = {
  accepted_declared_cases: '声明用例已验收',
  observed_within_workflow: '流程内观测',
  not_benchmarked_in_audited_scope: '范围内未测',
  native_contract_requires_audit: '语义待核',
  not_applicable_selected_publication: '该发布物不适用',
}
const translations: Record<string, string> = {
  embedding: '序列表征',
  score: '评分',
  generate: '生成',
  mlm: '掩码预测',
  variants: '变异评分',
  fold: '折叠',
  predict: '预测',
  sample: '采样',
  contact: '接触图',
  design: '设计',
  forward: '前向',
  denoise: '去噪',
  official_sampling: '官方采样',
  screen: '筛选',
  dock: '对接',
  attention: '注意力',
  translate: '翻译',
  segment: '分割',
  affinity: '亲和力',
  rank: '排序',
  secondary_structure: '二级结构',
  gene_embedding: '基因表征',
  cell_embedding: '细胞表征',
}
type ModelRow = (typeof models)[number]
function demos(name: string) {
  return tasks.filter((k) => (modelOptions[k] as readonly string[]).includes(name))
}
function Details({ model, close }: { model: ModelRow; close: () => void }) {
  const { go } = useApp()
  const record = audit.find((a) => a.related.includes(model.id))
  const available = demos(model.name)
  return (
    <Dialog title={model.name} onClose={close} className="model-modal">
      <p>
        {model.group} · 历史登记 {model.tasks.length} 项
      </p>
      {available.length > 0 && (
        <>
          <h3>可在本机演示</h3>
          <div className="demo-links">
            {available.map((k) => (
              <button key={k} onClick={() => go({ page: 'task', kind: k, model: model.name })}>
                <TaskIcon kind={k} />
                {info[k].name}
                <ArrowUpRight size={15} />
              </button>
            ))}
          </div>
        </>
      )}
      <h3>历史目录</h3>
      {model.tasks.length ? (
        <div className="chips">
          {model.tasks.map((task) => (
            <span key={task} title={task}>
              {translations[task] ?? task}
            </span>
          ))}
        </div>
      ) : (
        <p>只登记了模型线索，未列出任务。</p>
      )}
      <h3>代表模型审计{record ? ' · ' + record.name : ''}</h3>
      {record ? (
        <div className="audit-rows">
          {record.tasks.map((task) => (
            <div key={task.id}>
              <code>{task.id}</code>
              <span className={task.status === 'accepted_declared_cases' ? 'positive' : 'muted'}>
                {states[task.status] ?? task.status}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p>未纳入这次 19 个代表模型的独立审计。</p>
      )}
      <div className="note">历史登记和审计的统计范围不同。验收仅指当时声明的用例，当前应用不加载模型。</div>
    </Dialog>
  )
}
const modes = ['全部模型', '可演示', '代表审计'] as const
export function Catalog({ initial = '' }: { initial?: string }) {
  const [query, set] = useState(initial)
  const [filter, choose] = useState<(typeof modes)[number]>('全部模型')
  const [group, setGroup] = useState(groups[0])
  const [selected, select] = useState<ModelRow | undefined>()
  const { go } = useApp()
  const results = models.filter((m) => {
    if (filter === '可演示' && !demos(m.name).length) return false
    if (filter === '代表审计' && !audit.some((a) => a.id === m.id)) return false
    if (group !== groups[0] && m.group !== group) return false
    const haystack = [m.name, m.id, m.group, ...m.tasks, ...m.tasks.map((t) => translations[t] ?? '')]
      .join(' ')
      .toLowerCase()
    return haystack.includes(query.trim().toLowerCase())
  })
  return (
    <>
      <Heading
        title="模型图鉴"
        summary="浏览历史目录与代表模型的审计记录。可演示的条目使用本地模拟数据。"
      />
      <div className="catalog-summary surface">
        {[
          ['历史模型', models.length],
          ['登记任务', models.flatMap((m) => m.tasks).length],
          ['代表模型', audit.length],
          ['审计条目', audit.flatMap((a) => a.tasks).length],
        ].map(([label, n]) => (
          <div key={label}>
            <strong>{n}</strong>
            <span>{label}</span>
          </div>
        ))}
        <button className="link" onClick={() => go({ page: 'guide' })}>
          了解口径
          <ChevronRight size={14} />
        </button>
      </div>
      <div className="filter-bar">
        <div className="filters">
          {modes.map((mode) => (
            <button key={mode} aria-pressed={mode === filter} onClick={() => choose(mode)}>
              {mode}
            </button>
          ))}
        </div>
        <div className="catalog-filter">
          <Select options={groups} label="模型分类" value={group} onChange={setGroup} />
          <label className="search-box">
            <Search size={16} />
            <input
              placeholder="筛选模型或任务"
              aria-label="筛选模型或任务"
              value={query}
              onChange={(e) => set(e.target.value)}
            />
            {query && <IconButton icon={X} label="清空搜索" onClick={() => set('')} size={15} />}
          </label>
        </div>
      </div>
      <div className="catalog-rows surface">
        <div className="catalog-header">
          <span>模型名称 · {results.length}</span>
          <span>分类</span>
          <span>任务</span>
          <span>本机状态</span>
          <span />
        </div>
        {results.map((m) => {
          const kinds = demos(m.name)
          return (
            <button key={m.id} onClick={() => select(m)} aria-label={'查看 ' + m.name}>
              <strong>
                {kinds.length ? <TaskIcon kind={kinds[0]} /> : <Boxes size={17} />}
                {m.name}
              </strong>
              <span>{m.group}</span>
              <span>{m.tasks.length} 项</span>
              <span className={kinds.length ? 'positive' : 'muted'}>
                {kinds.length ? '可演示' : '仅目录'}
              </span>
              <ChevronRight size={15} />
            </button>
          )
        })}
        {!results.length && (
          <div className="empty">
            <p>没有匹配的模型。</p>
            <button
              className="btn"
              onClick={() => {
                set('')
                choose('全部模型')
                setGroup(groups[0])
              }}
            >
              重置筛选
            </button>
          </div>
        )}
      </div>
      {selected && <Details model={selected} close={() => select(undefined)} />}
    </>
  )
}
