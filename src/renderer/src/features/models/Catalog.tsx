import { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  Boxes,
  ChevronRight,
  Search,
  X,
  RefreshCw,
  FolderOpen,
  FileBox,
  Trash2,
} from 'lucide-react'
import { modelOptions, tasks } from '../../../../shared/contracts/tasks'
import { useImportModel, useModels, availability, originText, ModelSummary } from './ModelFiles'
import { builtinKey, withModel, type LocalModel } from '../../../../shared/models/manifest'
import { useApp } from '../../app/state'
import { Dialog, Heading, IconButton, Select, TaskIcon, Segments } from '../../shared/ui/elements'
import { info } from '../../app/library'
import dataset from './catalog.json'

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
function supported(name: string) {
  return tasks.filter((k) => (modelOptions[k] as readonly string[]).includes(name))
}
function Details({ model, close }: { model: ModelRow; close: () => void }) {
  const { go, saveDraft, notice } = useApp()
  const { library, select, refresh } = useModels()
  const useBundled = async (kind: (typeof tasks)[number]) => {
    try {
      const item = library.items.find((m) => m.key === builtinKey(model.name))
      if (!item) throw new Error()
      await select(kind, item.key)
      const request = withModel(kind, item)
      saveDraft(request)
      go({ page: 'task', kind, original: request })
    } catch {
      await refresh()
      close()
      notice('模型不可用，请前往模型库检查文件。')
    }
  }
  const record = audit.find((a) => a.related.includes(model.id))
  const available = supported(model.name)
  return (
    <Dialog title={model.name} onClose={close} className="model-modal">
      <p>
        {model.group} · 历史登记 {model.tasks.length} 项
      </p>
      {available.length > 0 && (
        <>
          <h3>适用工具</h3>
          <div className="demo-links">
            {available.map((k) => (
              <button key={k} onClick={() => void useBundled(k)}>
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
      <div className="note">
        历史登记和审计的统计范围不同。验收仅指当时声明的用例，详情可在使用指南查看。
      </div>
    </Dialog>
  )
}
const modes = ['全部模型', '有本地配置', '代表审计'] as const
function Index({ initial = '' }: { initial?: string }) {
  const [query, set] = useState(initial)
  const [filter, choose] = useState<(typeof modes)[number]>('全部模型')
  const [group, setGroup] = useState(groups[0])
  const [selected, select] = useState<ModelRow | undefined>()
  const { go } = useApp()
  const results = models.filter((m) => {
    if (filter === '有本地配置' && !supported(m.name).length) return false
    if (filter === '代表审计' && !audit.some((a) => a.id === m.id)) return false
    if (group !== groups[0] && m.group !== group) return false
    const haystack = [m.name, m.id, m.group, ...m.tasks, ...m.tasks.map((t) => translations[t] ?? '')]
      .join(' ')
      .toLowerCase()
    return haystack.includes(query.trim().toLowerCase())
  })
  return (
    <>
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
          const kinds = supported(m.name)
          return (
            <button key={m.id} onClick={() => select(m)} aria-label={'查看 ' + m.name}>
              <strong>
                {kinds.length ? <TaskIcon kind={kinds[0]} /> : <Boxes size={17} />}
                {m.name}
              </strong>
              <span>{m.group}</span>
              <span>{m.tasks.length} 项</span>
              <span className={kinds.length ? 'positive' : 'muted'}>
                {kinds.length ? '有本地配置' : '仅目录'}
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

function LocalFiles({ initial }: { initial: string }) {
  const { library, refresh, select, forget } = useModels()
  const { notice, go, saveDraft, confirm } = useApp()
  const [q, search] = useState(initial)
  const [current, inspect] = useState<string>()
  const [filter, restrict] = useState<'all' | 'imported' | 'bundled'>('all')
  const { items } = library
  const selected = items.find((i) => i.key === current)
  const imported = items.filter((i) => i.origin !== 'bundled').length
  const list = items.filter(
    (m) =>
      (filter === 'all' || (filter === 'bundled') === (m.origin === 'bundled')) &&
      [
        m.name,
        m.filename,
        m.descriptor.modality,
        m.descriptor.profile,
        ...m.descriptor.tasks.map((t) => info[t].name),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  )
  const picker = useImportModel(undefined, (m) => {
    search('')
    restrict('all')
    inspect(m.key)
  })
  useEffect(() => {
    void refresh()
  }, [])
  const useFile = async (m: LocalModel, k: (typeof tasks)[number]) => {
    try {
      await select(k, m.key)
      const request = withModel(k, m)
      saveDraft(request)
      go({ page: 'task', kind: k, original: request })
    } catch {
      await refresh()
      inspect(undefined)
      notice('模型文件发生变化，请重新选择。')
    }
  }
  return (
    <>
      <div className={'library-drop surface' + (picker.over ? ' dragging' : '')} {...picker.drop}>
        <span className="file-glyph">
          <FileBox size={24} />
        </span>
        <div>
          <h3>{picker.over ? '松开以导入文件' : '添加模型文件'}</h3>
          <p>拖入 .sba-model.json 配置，或登记 ONNX、SafeTensors、PT、PTH、BIN 权重文件。</p>
        </div>
        <button className="btn primary" onClick={picker.open} disabled={picker.busy}>
          <FolderOpen size={16} />
          打开文件
        </button>
      </div>
      {(picker.error || library.warning) && (
        <p role="alert" className="error-text model-error">
          {picker.error || library.warning}
        </p>
      )}
      <div className="filter-bar">
        <div className="filters">
          {(['all', 'bundled', 'imported'] as const).map((k, i) => (
            <button key={k} onClick={() => restrict(k)} aria-pressed={filter === k}>
              {['全部 ' + items.length, '内置 ' + (items.length - imported), '已导入 ' + imported][i]}
            </button>
          ))}
        </div>
        <div className="catalog-filter">
          <label className="search-box">
            <Search size={16} />
            <input
              placeholder="搜索文件或工具"
              aria-label="搜索本地模型"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            {q && <IconButton icon={X} label="清空搜索" size={14} onClick={() => search('')} />}
          </label>
          <IconButton label="刷新模型库" icon={RefreshCw} size={16} onClick={() => void refresh()} />
        </div>
      </div>
      <div className="surface local-rows">
        <div>
          <span>模型文件</span>
          <span>输入类型</span>
          <span>适用工具</span>
          <span>来源</span>
          <span />
        </div>
        {list.map((m) => (
          <button key={m.key} onClick={() => inspect(m.key)} aria-label={'打开 ' + m.name + ' 详情'}>
            <span>
              <strong>{m.name}</strong>
              <small>{m.filename}</small>
            </span>
            <span>{m.descriptor.modality}</span>
            <span className="row-tools-list">
              {m.descriptor.tasks.map((k) => (
                <span key={k} aria-label={info[k].name} title={info[k].name}>
                  <TaskIcon kind={k} size={16} />
                </span>
              ))}
            </span>
            <span className={m.status !== 'ready' ? 'error-text' : ''}>
              {m.status === 'ready' ? originText[m.origin] : availability[m.status]}
            </span>
            <ChevronRight size={15} />
          </button>
        ))}
        {!list.length && (
          <section className="empty">
            <Boxes size={30} />
            <p>{q ? '没有找到匹配的文件。' : '还没有可显示的文件。'}</p>
            <button
              className="link"
              onClick={() => {
                search('')
                restrict('all')
              }}
            >
              查看全部
            </button>
          </section>
        )}
      </div>
      {picker.dialog}
      {selected && (
        <Dialog title={selected.name} className="model-modal" onClose={() => inspect(undefined)}>
          <ModelSummary model={selected} />
          <h3>使用此文件</h3>
          <div className="demo-links">
            {selected.descriptor.tasks.map((k) => (
              <button
                key={k}
                disabled={selected.status !== 'ready'}
                onClick={() => void useFile(selected, k)}
              >
                <TaskIcon kind={k} />
                {info[k].name}
                <ArrowUpRight size={15} />
              </button>
            ))}
          </div>
          {selected.origin !== 'bundled' && (
            <div className="actions">
              <button
                type="button"
                className="link remove-profile"
                onClick={() => {
                  inspect(undefined)
                  confirm(
                    '从模型库移除？',
                    '仅移除登记记录并恢复默认选择，源文件和历史任务会保留。',
                    '移除登记',
                    () => void forget(selected.key),
                  )
                }}
              >
                <Trash2 size={14} />
                移除登记
              </button>
            </div>
          )}
        </Dialog>
      )}
    </>
  )
}
export function Catalog({ initial = '' }: { initial?: string }) {
  const { library } = useModels()
  const [tab, choose] = useState<'local' | 'index'>(() =>
    initial && !library.items.some((m) => m.origin !== 'bundled' && m.name === initial) ? 'index' : 'local',
  )
  return (
    <div className="models-page">
      <Heading
        title="模型库"
        summary={
          tab === 'local'
            ? '管理内置配置与本地文件，选择模型开始分析。'
            : '浏览模型任务登记及独立验收范围。'
        }
      >
        <Segments
          label="模型库视图"
          value={tab}
          onChange={choose}
          options={['local', 'index'] as const}
          labels={{ local: '本地文件', index: '历史目录' }}
        />
      </Heading>
      {tab === 'local' ? <LocalFiles initial={initial} /> : <Index initial={initial} />}
    </div>
  )
}
