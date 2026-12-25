import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type DragEvent,
} from 'react'
import {
  Box,
  Check,
  ChevronRight,
  FileBox,
  FolderOpen,
  LibraryBig,
  RefreshCw,
  Search,
  TriangleAlert,
  Upload,
} from 'lucide-react'
import {
  builtinKey,
  compatible,
  modelTitle,
  profiles,
  type LocalModel,
  type ModelAction,
  type ModelLibrary,
} from '../../../../shared/models/manifest'
import { modelOptions, type Model, type Request, type Task } from '../../../../shared/contracts/tasks'
import { info } from '../../app/library'
import { service, useApp } from '../../app/state'
import { Dialog, Select } from '../../shared/ui/elements'

type LibraryContext = {
  library: ModelLibrary
  refresh: () => Promise<void>
  select: (kind: Task, key: string) => Promise<void>
  forget: (key: string) => Promise<void>
}
const Library = createContext<LibraryContext | null>(null)
export const useModels = () => useContext(Library)!
export function ModelProvider({ children }: { children: ReactNode }) {
  const [library, update] = useState<ModelLibrary>()
  const order = useRef(0)
  const replace = async (promise: Promise<ModelLibrary>) => {
    const id = ++order.current
    const data = await promise
    if (order.current === id) update(data)
  }
  const refresh = () => replace(service.models.list())
  useEffect(() => {
    const reload = () => {
      void refresh().catch(() => {
        update((current) => ({
          items: current?.items ?? [],
          selected: current?.selected ?? {},
          warning: '读取模型库失败，请检查安装文件。',
        }))
      })
    }
    reload()
    window.addEventListener('focus', reload)
    return () => window.removeEventListener('focus', reload)
  }, [])
  if (!library) return <div className="loading">正在读取模型库…</div>
  return (
    <Library.Provider
      value={{
        library,
        refresh,
        select: (kind, key) => replace(service.models.select(kind, key)),
        forget: (key) => replace(service.models.forget(key)),
      }}
    >
      {children}
    </Library.Provider>
  )
}
export const originText = { bundled: '内置', imported: '已导入', weight: '权重登记' }
export const availability = { ready: '可用', missing: '文件缺失', changed: '已更改', invalid: '文件无效' }
export function sizeText(bytes: number) {
  if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(2) + ' GB'
  if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB'
  return bytes >= 1024 ? (bytes / 1024).toFixed(1) + ' KB' : bytes + ' B'
}

export function useImportModel(kind: Task | undefined, accept: (item: LocalModel) => Promise<void> | void) {
  const { refresh } = useModels()
  const [pending, stage] = useState<Extract<ModelAction, { type: 'weight' }>>()
  const [profile, choose] = useState<Model>(kind ? modelOptions[kind][0] : profiles[0])
  const [busy, lock] = useState(false)
  const [error, warn] = useState('')
  const [over, highlight] = useState(false)
  const options = kind ? modelOptions[kind] : profiles
  const handle = async (action: () => Promise<ModelAction>) => {
    if (busy) return
    lock(true)
    warn('')
    try {
      const result = await action()
      if (result.type === 'weight') {
        const found = options.find((p) => result.filename.toLowerCase().includes(p.toLowerCase()))
        choose(found ?? options[0])
        stage(result)
        return
      }
      stage(undefined)
      if (result.type === 'error') warn(result.message)
      if (result.type === 'ready') {
        await refresh()
        await accept(result.item)
      }
    } catch {
      warn('无法打开文件，请重新选择本地文件并检查访问权限。')
    } finally {
      lock(false)
    }
  }
  const drop = {
    onDragOver: (e: DragEvent) => {
      e.preventDefault()
      if (!busy) highlight(true)
    },
    onDragLeave: () => highlight(false),
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      highlight(false)
      if (e.dataTransfer.files.length !== 1) {
        warn('一次只能选择一个模型文件。')
        return
      }
      const file = e.dataTransfer.files[0]
      void handle(() => service.models.drop(file, kind))
    },
  }
  const dialog = pending && (
    <Dialog title="登记权重文件" onClose={() => stage(undefined)}>
      <p className="filename">
        {pending.filename} · {sizeText(pending.bytes)}
      </p>
      <p>选择匹配的配置。仅记录文件位置和基本信息，当前版本不会解析或执行权重。</p>
      <div className="register-options">
        <strong>兼容配置</strong>
        <Select label="兼容配置" options={options as readonly Model[]} value={profile} onChange={choose} />
      </div>
      <div className="actions">
        <button type="button" className="btn" onClick={() => stage(undefined)}>
          取消
        </button>
        <button
          type="button"
          className="btn primary"
          disabled={busy}
          onClick={() => void handle(() => service.models.register(pending.ticket, profile))}
        >
          登记文件
        </button>
      </div>
    </Dialog>
  )
  return {
    dialog,
    drop,
    busy,
    error,
    over,
    resetError: () => warn(''),
    open: () => handle(() => service.models.open(kind)),
  }
}
export function ModelSummary({ model: m }: { model: LocalModel }) {
  const d = m.descriptor
  return (
    <div className="model-summary">
      <dl>
        <dt>文件名称</dt>
        <dd>{m.filename}</dd>
        <dt>文件来源</dt>
        <dd>
          {originText[m.origin]} · {sizeText(m.bytes)} · {availability[m.status]}
        </dd>
        <dt>兼容配置</dt>
        <dd>
          {d.profile} · {d.modality}
        </dd>
        <dt>配置版本</dt>
        <dd>{m.version}</dd>
        {d.backendId && (
          <>
            <dt>服务标识</dt>
            <dd>{d.backendId}</dd>
          </>
        )}
        <dt>适用工具</dt>
        <dd>{d.tasks.map((k) => info[k].name).join('、')}</dd>
      </dl>
      {m.origin === 'weight' && <p>已登记权重文件。当前版本读取文件元数据，尚未加载权重。</p>}
      {m.status !== 'ready' && (
        <p className="error-text">
          {m.origin === 'bundled' ? '请修复安装后重试。' : '请检查源文件或重新导入。'}
        </p>
      )}
    </div>
  )
}

export function findModel(library: ModelLibrary, draft: Request) {
  const key = draft.file?.key ?? builtinKey(draft.model)
  return library.items.find((m) => m.key === key && compatible(m, draft.kind))
}
export function validModel(library: ModelLibrary, draft: Request) {
  return 'scenario' in draft || findModel(library, draft)?.status === 'ready'
}
export function ModelFileField({
  draft,
  disabled,
  onChoose,
}: {
  draft: Request
  disabled: boolean
  onChoose: (m: LocalModel) => void
}) {
  const { library, select, refresh } = useModels()
  const { notice } = useApp()
  const [modal, show] = useState<'library' | 'info'>()
  const [search, query] = useState('')
  const kind = draft.kind
  const m = findModel(library, draft)
  const choose = async (item: LocalModel) => {
    try {
      await select(kind, item.key)
      onChoose(item)
      show(undefined)
      query('')
      importer.resetError()
    } catch {
      await refresh()
      notice('模型不可用，请重新打开文件。')
    }
  }
  const importer = useImportModel(kind, choose)
  const choices = library.items.filter(
    (v) =>
      compatible(v, kind) &&
      [v.name, v.descriptor.profile, v.filename]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  return (
    <div className="model-field">
      <div className="field-name">
        <strong>模型文件</strong>
        {!disabled && (
          <button
            type="button"
            className="link mini-btn"
            onClick={() => {
              void refresh()
              query('')
              show('library')
            }}
          >
            <LibraryBig size={13} />
            模型库
          </button>
        )}
      </div>
      <div
        className={
          'model-file' + (importer.over ? ' dragging' : '') + (!m || m.status !== 'ready' ? ' invalid' : '')
        }
        {...(!disabled ? importer.drop : {})}
      >
        <button
          className="file-data"
          type="button"
          disabled={disabled || !m}
          aria-label={'查看模型信息 ' + modelTitle(draft)}
          title={m?.filename}
          onClick={() => show('info')}
        >
          <span className="file-glyph">{importer.over ? <Upload size={20} /> : <FileBox size={21} />}</span>
          <span>
            <strong>{importer.over ? '松开以导入' : (m?.name ?? modelTitle(draft))}</strong>
            <small>{m?.filename ?? draft.file?.filename ?? '文件不可用'}</small>
          </span>
          {!disabled && <ChevronRight size={15} />}
        </button>
        {!disabled && (
          <button
            className="file-open"
            type="button"
            disabled={importer.busy}
            onClick={importer.open}
            aria-label="打开模型文件"
          >
            <FolderOpen size={14} />
            打开文件<span>或拖放到此处</span>
          </button>
        )}
      </div>
      {!disabled && (!m || m.status !== 'ready') && (
        <p role="alert" className="error-text">
          {m ? availability[m.status] : '找不到原模型'}，请从模型库重新选择。
        </p>
      )}
      {importer.error && (
        <p role="alert" className="error-text">
          <TriangleAlert size={14} />
          {importer.error}
        </p>
      )}
      {modal === 'info' && m && (
        <Dialog title={m.name} onClose={() => show(undefined)}>
          <ModelSummary model={m} />
        </Dialog>
      )}
      {modal === 'library' && (
        <Dialog title="从模型库选择" className="choose-model" onClose={() => show(undefined)}>
          <p>仅显示支持{info[kind].name}的本地文件。</p>
          <label className="search-box">
            <Search size={15} />
            <input
              aria-label="搜索兼容模型"
              value={search}
              onChange={(e) => query(e.target.value)}
              placeholder="输入文件或模型名称"
            />
          </label>
          <div className="choose-rows">
            {choices.map((v) => (
              <button
                type="button"
                key={v.key}
                disabled={v.status !== 'ready'}
                aria-pressed={m?.key === v.key}
                onClick={() => void choose(v)}
              >
                <Box size={19} />
                <span>
                  <strong>{v.name}</strong>
                  <small>{v.filename}</small>
                </span>
                <small>{v.status === 'ready' ? originText[v.origin] : availability[v.status]}</small>
                {m?.key === v.key && <Check size={16} />}
              </button>
            ))}
            {!choices.length && <p>没有匹配的文件。</p>}
          </div>
          <div className="actions">
            <button className="btn" type="button" onClick={() => void refresh()}>
              <RefreshCw size={15} />
              刷新
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                show(undefined)
                void importer.open()
              }}
            >
              <FolderOpen size={16} />
              打开文件
            </button>
          </div>
        </Dialog>
      )}
      {importer.dialog}
    </div>
  )
}
