import { z } from 'zod'

export const tasks = [
  'embedding',
  'generation',
  'scoring',
  'mask',
  'contact',
  'fold',
  'cell',
  'dock',
  'benchmark',
] as const
export type Task = (typeof tasks)[number]
export const encoders = [
  'ESM-2',
  'RNA-FM',
  'NT v2',
  'ProtT5 encoder',
  'Caduceus',
  'HyenaDNA',
  'ScientistTextEncoder',
] as const
export const generators = ['ProGen2', 'GenomeOcean', 'HyenaDNA'] as const
export const masks = ['ESM-2', 'RNA-FM', 'NT v2', 'Caduceus'] as const
export const contacts = ['ESM-2', 'RNA-FM'] as const
export const folders = ['ESMFold', 'AlphaFold2'] as const
export const cells = ['scGPT', 'Geneformer', 'UCE'] as const
export const dockers = ['DynamicBind', 'SurfDock'] as const
export const benchModels = ['ESM-2', 'ProGen2', 'NT v2', 'scGPT', 'ESMFold'] as const

export const modelOptions = {
  embedding: encoders,
  generation: generators,
  scoring: generators,
  mask: masks,
  contact: contacts,
  fold: folders,
  cell: cells,
  dock: dockers,
  benchmark: benchModels,
} as const
export type Model = (typeof modelOptions)[Task][number]
export function domain(model: string) {
  if (model === 'ScientistTextEncoder') return '文本'
  if (model === 'RNA-FM') return 'RNA'
  if (['GenomeOcean', 'NT v2', 'HyenaDNA', 'Caduceus'].includes(model)) return 'DNA'
  return '蛋白质'
}

export function cleanInput(input: string, model: string) {
  if (domain(model) === '文本') return input.trim()
  return input
    .trim()
    .replace(/^>[^\n]*\n?/, '')
    .replace(/\s/g, '')
    .toUpperCase()
}

function sequenceIssue(input: string, model: string, limit: number) {
  const value = cleanInput(input, model)
  if (!value) return '请输入内容，或载入内置示例'
  if (value.length > limit) return '当前演示最多接受 ' + limit + ' 个字符'
  if (domain(model) === '文本') return ''
  if (value.includes('>')) return '每次仅支持一条 FASTA 记录'
  if (value.length < 4) return '序列至少需要 4 个字符'
  switch (domain(model)) {
    case 'RNA':
      return /^[ACGUN]+$/.test(value) ? '' : 'RNA 序列仅允许 A、C、G、U 和 N'
    case 'DNA':
      return /^[ACGTN]+$/.test(value) ? '' : 'DNA 序列仅允许 A、C、G、T 和 N'
    default:
      return /^[ACDEFGHIKLMNPQRSTVWYX]+$/.test(value) ? '' : '请使用氨基酸单字母代码，未知位点可用 X'
  }
}
const sequence = z.string().max(8192, '输入太长，请缩短序列或标题')
const requestUnion = z.union([
  z.object({
    kind: z.literal('embedding'),
    model: z.enum(encoders),
    input: sequence,
    pooling: z.enum(['mean', 'token']),
  }),
  z.object({
    kind: z.literal('generation'),
    model: z.enum(generators),
    sample: z.enum(['A', 'B', 'C']),
    length: z.union([z.literal(12), z.literal(24), z.literal(48)]),
  }),
  z.object({
    kind: z.literal('scoring'),
    model: z.enum(generators),
    input: sequence,
    comparison: sequence,
  }),
  z.object({
    kind: z.literal('mask'),
    model: z.enum(masks),
    input: sequence,
    position: z.int().min(1, '请选择一个有效的位置'),
    top: z.union([z.literal(3), z.literal(4)]),
  }),
  z.object({ kind: z.literal('contact'), model: z.enum(contacts), input: sequence }),
  z.object({
    kind: z.literal('fold'),
    model: z.enum(folders),
    pdb: z.enum(['1UBQ', '1EMA']),
    style: z.enum(['ribbon', 'trace', 'spheres']),
  }),
  z.object({
    kind: z.literal('cell'),
    model: z.enum(cells),
    dataset: z.enum(['islands', 'arc', 'paired']),
    size: z.union([z.literal(240), z.literal(600), z.literal(1200)]),
  }),
  z.object({
    kind: z.literal('dock'),
    model: z.enum(dockers),
    scene: z.enum(['a', 'b']),
    count: z.union([z.literal(3), z.literal(5)]),
  }),
  z.object({
    kind: z.literal('benchmark'),
    model: z.literal('文本验证'),
    scenario: z.enum(['order', 'cancel']),
  }),
  z.object({
    kind: z.literal('benchmark'),
    model: z.enum(benchModels),
    batch: z.union([z.literal(2), z.literal(4), z.literal(8), z.literal(16)]),
    requests: z.union([z.literal(32), z.literal(64), z.literal(128)]),
  }),
])
export const modelRefSchema = z.object({
  key: z.string().min(1).max(120),
  name: z.string().min(1).max(100),
  version: z.string().min(1).max(40),
  filename: z.string().min(1).max(255),
})
export type ModelRef = z.infer<typeof modelRefSchema>
export const requestSchema = requestUnion
  .and(z.object({ file: modelRefSchema.optional() }))
  .superRefine((r, ctx) => {
    if ('input' in r) {
      const error = sequenceIssue(
        r.input,
        r.model,
        r.kind === 'contact' ? 96 : r.kind === 'mask' ? 128 : 512,
      )
      if (error) ctx.addIssue({ code: 'custom', message: error, path: ['input'] })
      if (r.kind === 'mask' && r.position > cleanInput(r.input, r.model).length)
        ctx.addIssue({ code: 'custom', message: '掩码位置超出序列长度', path: ['position'] })
      if (r.kind === 'scoring') {
        const problem = sequenceIssue(r.comparison, r.model, 512)
        if (problem) ctx.addIssue({ code: 'custom', message: '序列 B · ' + problem, path: ['comparison'] })
      }
      if (r.kind === 'embedding' && r.model === 'ScientistTextEncoder' && r.pooling !== 'mean')
        ctx.addIssue({ code: 'custom', message: '文本编码仅提供整段向量' })
    }
  })

export type Request = z.infer<typeof requestSchema>
export type InputFor<T extends Task> = Extract<Request, { kind: T }>
export const themes = ['system', 'light', 'dark', 'mint', 'iris'] as const
export type Theme = (typeof themes)[number]
export const settingsSchema = z.object({
  theme: z.enum(themes),
  speed: z.enum(['fast', 'normal', 'slow']),
  persist: z.boolean(),
  reduceMotion: z.boolean(),
  layout: z.enum(['grid', 'list']),
  collapsed: z.boolean(),
})
export type Settings = z.infer<typeof settingsSchema>
export const defaults: Settings = {
  theme: 'light',
  speed: 'normal',
  persist: true,
  reduceMotion: false,
  layout: 'grid',
  collapsed: false,
}

export type TraceScenario = 'order' | 'cancel'
export type TraceRow = {
  id: string
  call: number
  admit: number
  start: number
  end: number
  status: 'delivered' | 'canceled'
}
export type Result =
  | { kind: 'embedding'; vectors: number[][]; units: number; columns: number }
  | { kind: 'generation'; prefix: string; symbols: string }
  | { kind: 'scoring'; curves: [number[], number[]]; means: [number, number] }
  | { kind: 'mask'; candidates: { symbol: string; value: number }[]; position: number }
  | { kind: 'contact'; values: number[][]; labels: string }
  | { kind: 'fold'; pdb: '1UBQ' | '1EMA'; source: string; style: InputFor<'fold'>['style'] }
  | { kind: 'cell'; points: [number, number, number][]; groups: number; dataset: string }
  | { kind: 'dock'; poses: { label: string; yaw: number; tilt: number }[]; scene: 'a' | 'b' }
  | { kind: 'trace'; scenario: TraceScenario; items: TraceRow[]; receiptOrder: number[] }
  | { kind: 'benchmark'; rows: { batch: number; rate: number; latency: number }[]; requests: number }

export const jobSchema = z.object({
  id: z.uuid(),
  request: requestSchema,
  created: z.number().finite(),
  started: z.number().nullable(),
  ended: z.number().nullable(),
  duration: z.int().positive().max(60000),
  status: z.enum(['pending', 'running', 'done', 'canceled', 'failed', 'interrupted']),
  fail: z.boolean(),
  progress: z.number().min(0).max(100).optional(),
  step: z.int().min(0).max(3).optional(),
})
export type Job = z.infer<typeof jobSchema>
export type Status = Job['status']
export const isActive = (s: Status) => s === 'pending' || s === 'running'
export interface Workspace {
  jobs: Job[]
  settings: Settings
  failNext: boolean
  diskWarning: string
  version: string
}
export type TaskProgress = { id: string; step: number; progress: number }
export interface TaskService {
  onProgress(callback: (update: TaskProgress) => void): () => void
  read(): Promise<Workspace>
  submit(request: Request): Promise<string>
  cancel(id: string): Promise<void>
  remove(id: string): Promise<void>
  clear(): Promise<void>
  result(id: string): Promise<Result>
  save(id: string, format: 'json' | 'csv'): Promise<boolean>
  configure(change: Partial<Settings>): Promise<void>
  simulateFailure(value: boolean): Promise<void>
  subscribe(callback: (state: Workspace) => void): () => void
}
