import { z } from 'zod'
import {
  tasks,
  modelOptions,
  domain,
  type Task,
  type Model,
  type ModelRef,
  type Request,
} from '../contracts/tasks'
import { preset } from '../tasks/samples'

export const profiles = [...new Set<Model>(Object.values(modelOptions).flat())]
export function tasksFor(profile: Model) {
  return tasks.filter((kind) => (modelOptions[kind] as readonly string[]).includes(profile))
}
export function modality(profile: Model) {
  if (tasksFor(profile).includes('cell')) return '单细胞'
  if (tasksFor(profile).includes('dock')) return '分子'
  if (tasksFor(profile).includes('fold')) return '结构'
  return domain(profile)
}
const label = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[^\u0000-\u001F\u007F<>\\/]+$/u)
export const descriptorSchema = z
  .object({
    schema: z.literal('sba-model/1'),
    name: label,
    version: z.string().regex(/^[\w.-]{1,40}$/),
    profile: z.enum(profiles),
    modality: z.enum(['RNA', 'DNA', '蛋白质', '文本', '单细胞', '结构', '分子']),
    tasks: z.array(z.enum(tasks)).min(1).max(tasks.length),
    backendId: z
      .string()
      .regex(/^[\w./-]{1,128}$/)
      .optional(),
    parameters: z
      .object({
        pooling: z.enum(['mean', 'token']).optional(),
        top: z.union([z.literal(3), z.literal(4)]).optional(),
        style: z.enum(['ribbon', 'trace', 'spheres']).optional(),
        batch: z.union([z.literal(2), z.literal(4), z.literal(8), z.literal(16)]).optional(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .superRefine((d, c) => {
    const supported = tasksFor(d.profile)
    if (
      new Set(d.tasks).size !== d.tasks.length ||
      !d.tasks.every((t) => supported.includes(t)) ||
      modality(d.profile) !== d.modality
    )
      c.addIssue({ code: 'custom', message: '模型类型与支持的任务不匹配' })
    const p = d.parameters
    if (!p) return
    if (
      (p.pooling &&
        (!d.tasks.includes('embedding') ||
          (d.profile === 'ScientistTextEncoder' && p.pooling !== 'mean'))) ||
      (p.top && !d.tasks.includes('mask')) ||
      (p.style && !d.tasks.includes('fold')) ||
      (p.batch && !d.tasks.includes('benchmark'))
    )
      c.addIssue({ code: 'custom', message: '默认参数与模型能力不相符' })
  })
export type Descriptor = z.infer<typeof descriptorSchema>
export type LocalModel = ModelRef & {
  descriptor: Descriptor
  origin: 'bundled' | 'imported' | 'weight'
  bytes: number
  status: 'ready' | 'missing' | 'changed' | 'invalid'
}
export type ModelLibrary = { items: LocalModel[]; selected: Partial<Record<Task, string>>; warning: string }
export const builtinKey = (profile: string) => 'builtin:' + profile
export const modelTitle = (r: Request) => r.file?.name ?? r.model
export function refOf({ key, name, filename, version }: ModelRef): ModelRef {
  return { key, name, filename, version }
}
export function compatible(m: LocalModel, kind: Task) {
  return m.descriptor.tasks.includes(kind)
}
export function selectedModel(library: ModelLibrary, kind: Task) {
  const key = library.selected[kind] ?? builtinKey(preset(kind).model)
  return library.items.find((m) => m.key === key && compatible(m, kind))
}
export function withModel(kind: Task, m: LocalModel, previous?: Request): Request {
  if (!compatible(m, kind)) throw new Error('不支持此分析')
  const profile = m.descriptor.profile
  const base = preset(kind, profile)
  if (
    !('scenario' in base) &&
    previous &&
    previous.kind === base.kind &&
    !('scenario' in previous) &&
    domain(profile) === domain(previous.model)
  ) {
    Object.assign(base, previous, { model: profile })
  }
  const p = m.descriptor.parameters
  if (base.kind === 'embedding')
    base.pooling = profile === 'ScientistTextEncoder' ? 'mean' : (p?.pooling ?? base.pooling)
  if (base.kind === 'mask' && p?.top) base.top = p.top
  if (base.kind === 'fold' && p?.style) base.style = p.style
  if (base.kind === 'benchmark' && 'batch' in base && p?.batch) base.batch = p.batch
  return { ...base, file: refOf(m) }
}
export type ModelAction =
  | { type: 'cancel' }
  | { type: 'error'; message: string }
  | { type: 'ready'; item: LocalModel }
  | { type: 'weight'; ticket: string; filename: string; bytes: number }
export interface ModelAPI {
  list(): Promise<ModelLibrary>
  open(kind?: Task): Promise<ModelAction>
  drop(file: File, kind?: Task): Promise<ModelAction>
  register(ticket: string, profile: Model): Promise<ModelAction>
  select(kind: Task, key: string): Promise<ModelLibrary>
  forget(key: string): Promise<ModelLibrary>
}
