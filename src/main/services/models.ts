import { randomUUID, createHash } from 'node:crypto'
import { open, lstat } from 'node:fs/promises'
import { basename, join, extname, isAbsolute, normalize } from 'node:path'
import { z } from 'zod'
import { readJson, writeJson } from '../storage/json'
import {
  profiles,
  refOf,
  compatible,
  builtinKey,
  descriptorSchema,
  modality,
  tasksFor,
  type LocalModel,
  type ModelAction,
  type ModelLibrary,
  type Descriptor,
} from '../../shared/models/manifest'
import { requestSchema, tasks, type Model, type Task, type Request } from '../../shared/contracts/tasks'

const stored = z.object({
  key: z.uuid(),
  path: z.string().min(1).max(32767),
  descriptor: descriptorSchema,
  origin: z.enum(['imported', 'weight']),
  bytes: z.number().nonnegative(),
  fingerprint: z.string().min(1),
})
const config = z.object({
  schema: z.literal(1),
  entries: z.array(stored).max(100),
  selected: z.partialRecord(z.enum(tasks), z.string().max(120)),
})
type Entry = z.infer<typeof stored>
type Index = z.infer<typeof config>
const manifestSuffix = '.sba-model.json'
const weightFile = /\.(safetensors|onnx|pt|pth|bin)$/i
const error = (message: string): ModelAction => ({ type: 'error', message })
class InvalidFile extends Error {}
function localPath(path: string) {
  if (
    !isAbsolute(path) ||
    /^[\\/]{2}/.test(path) ||
    path.includes('\0') ||
    path.length > 32767 ||
    path.slice(2).includes(':')
  )
    throw new InvalidFile('请选择本机磁盘上的文件。')
  return normalize(path)
}
async function inspect(path: string) {
  const filename = basename(path)
  const weight = weightFile.test(filename)
  if (!weight && !filename.toLowerCase().endsWith(manifestSuffix))
    throw new InvalidFile('请选择 .sba-model.json 描述文件或受支持的权重文件。')
  const stats = await lstat(localPath(path))
  if (!stats.isFile() || stats.isSymbolicLink() || stats.size === 0)
    throw new InvalidFile('请选择非空的本地常规文件。')
  if (weight) return { bytes: stats.size, fingerprint: stats.size + '@' + stats.mtimeMs }
  if (stats.size > 65536) throw new InvalidFile('描述文件不能超过 64 KB。')
  const f = await open(path, 'r')
  try {
    const bytes = Buffer.alloc(65537)
    const { bytesRead } = await f.read(bytes, 0, bytes.length, 0)
    if (bytesRead !== stats.size) throw new InvalidFile('读取时文件发生了变化，请重试。')
    const data = bytes.subarray(0, bytesRead)
    let json: unknown
    try {
      json = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data))
    } catch {
      throw new InvalidFile('描述文件格式错误，请检查 UTF-8 编码与 JSON 语法。')
    }
    const checked = descriptorSchema.safeParse(json)
    if (!checked.success)
      throw new InvalidFile('无法识别模型描述。请检查版本、模型类型、参数及支持的任务。')
    return {
      descriptor: checked.data,
      bytes: bytesRead,
      fingerprint: createHash('sha256').update(data).digest('hex'),
    }
  } finally {
    await f.close()
  }
}
function toPublic(e: Entry, status: LocalModel['status'] = 'ready'): LocalModel {
  const { key, origin, descriptor, bytes } = e
  return {
    key,
    origin,
    descriptor,
    bytes,
    status,
    name: descriptor.name,
    version: descriptor.version,
    filename: basename(e.path),
  }
}
const samePath = (a: string, b: string) =>
  process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b
const supportError = () => error('这个文件与当前分析工具不兼容，原有的模型选择已保留。')

export class ModelStore {
  private state: Index = { schema: 1, entries: [], selected: {} }
  private warning = ''
  private pending?: { path: string; expires: number; ticket: string; kind?: Task; fingerprint: string }
  constructor(
    private dir: string,
    private file: string,
  ) {
    const raw = readJson(file)
    if (raw === undefined) return
    const parsed = config.safeParse(raw)
    if (parsed.success) this.state = parsed.data
    else this.warning = '本地模型索引无法读取，已保留随软件安装的模型。'
  }
  private commit(next: Index) {
    writeJson(this.file, next)
    this.state = next
    this.warning = ''
  }
  private bundledPath(profile: Model) {
    return join(this.dir, profile.replaceAll(' ', '-') + manifestSuffix)
  }
  private async bundled(profile: Model): Promise<LocalModel> {
    const path = this.bundledPath(profile)
    const base = {
      key: builtinKey(profile),
      name: profile,
      filename: basename(path),
      origin: 'bundled' as const,
    }
    try {
      const { descriptor, bytes } = await inspect(path)
      if (
        descriptor &&
        descriptor.profile === profile &&
        descriptor.name === profile &&
        tasksFor(profile).every((k) => descriptor.tasks.includes(k))
      )
        return { ...base, descriptor, version: descriptor.version, bytes, status: 'ready' }
    } catch {
      /* Preserve the row and display the recovery action even when a bundled file is missing. */
    }
    return {
      ...base,
      status: 'invalid',
      version: '—',
      bytes: 0,
      descriptor: {
        schema: 'sba-model/1',
        name: profile,
        profile,
        modality: modality(profile),
        tasks: tasksFor(profile),
        version: 'unknown',
      },
    }
  }
  private async check(e: Entry) {
    try {
      const data = await inspect(e.path)
      if (data.fingerprint !== e.fingerprint || (e.origin === 'weight') !== !data.descriptor)
        return toPublic(e, 'changed')
      return toPublic(data.descriptor ? { ...e, descriptor: data.descriptor } : e)
    } catch (e1) {
      return toPublic(e, e1 instanceof InvalidFile ? 'invalid' : 'missing')
    }
  }
  async list(): Promise<ModelLibrary> {
    const { entries, selected } = this.state
    const items = await Promise.all([
      ...entries.map((e) => this.check(e)),
      ...profiles.map((p) => this.bundled(p)),
    ])
    return { items, selected, warning: this.warning }
  }
  private async resolve(key: string) {
    const bundled = profiles.find((p) => builtinKey(p) === key)
    if (bundled) return this.bundled(bundled)
    const e = this.state.entries.find((e) => e.key === key)
    if (e) return this.check(e)
  }
  async select(kind: Task, key: string) {
    const m = await this.resolve(key)
    if (!m || m.status !== 'ready' || !compatible(m, kind)) throw new Error('请重新选择有效模型')
    if (this.state.selected[kind] !== key)
      this.commit({ ...this.state, selected: { ...this.state.selected, [kind]: key } })
    return this.list()
  }
  async prepare(input: unknown): Promise<Request> {
    const r = requestSchema.parse(input)
    if ('scenario' in r) return { kind: r.kind, model: r.model, scenario: r.scenario }
    const m = await this.resolve(r.file?.key ?? builtinKey(r.model))
    if (!m || m.status !== 'ready' || m.descriptor.profile !== r.model || !compatible(m, r.kind))
      throw new Error('模型文件不可用，请重新选择')
    return { ...r, file: refOf(m) }
  }
  forget(key: string) {
    const entries = this.state.entries.filter((e) => e.key !== key)
    if (entries.length !== this.state.entries.length) {
      const selected = Object.fromEntries(Object.entries(this.state.selected).filter(([, v]) => key !== v))
      this.commit({ schema: 1, entries, selected })
    }
    return this.list()
  }
  private add(
    path: string,
    info: { bytes: number; fingerprint: string },
    descriptor: Descriptor,
    origin: Entry['origin'],
  ): ModelAction {
    const prior = this.state.entries.find((e) => samePath(e.path, path))
    if (prior?.fingerprint === info.fingerprint && prior.descriptor.profile === descriptor.profile)
      return { type: 'ready', item: toPublic(prior) }
    if (!prior && this.state.entries.length >= 100)
      return error('最多可登记 100 个本地文件，请先从模型库移除不用的条目。')
    const entry: Entry = {
      path,
      bytes: info.bytes,
      fingerprint: info.fingerprint,
      descriptor,
      origin,
      key: randomUUID(),
    }
    // Renew identity on replacement. Historic jobs must not silently start using a different file.
    const selected = Object.fromEntries(
      Object.entries(this.state.selected).filter(([, v]) => v !== prior?.key),
    )
    this.commit({ schema: 1, entries: [entry, ...this.state.entries.filter((e) => e !== prior)], selected })
    return { type: 'ready', item: toPublic(entry) }
  }
  async importFile(input: string, kind?: Task): Promise<ModelAction> {
    try {
      const path = localPath(input)
      const data = await inspect(path)
      if (!data.descriptor) {
        const ticket = randomUUID()
        this.pending = {
          ticket,
          path,
          kind,
          expires: Date.now() + 5 * 60_000,
          fingerprint: data.fingerprint,
        }
        return { type: 'weight', ticket, filename: basename(path), bytes: data.bytes }
      }
      if (kind && !data.descriptor.tasks.includes(kind)) return supportError()
      const profile = data.descriptor.profile
      if (samePath(path, this.bundledPath(profile))) {
        const item = await this.bundled(profile)
        return item.status === 'ready' ? { type: 'ready', item } : error('内置文件已损坏，请修复安装。')
      }
      return this.add(path, data, data.descriptor, 'imported')
    } catch (e) {
      return error(e instanceof InvalidFile ? e.message : '无法读取或登记该文件，请检查权限。')
    }
  }
  async register(ticket: string, profile: Model): Promise<ModelAction> {
    const p = this.pending
    if (!p || p.ticket !== ticket || p.expires < Date.now())
      return error('本次选择已失效，请重新打开文件。')
    this.pending = undefined
    if (p.kind && !tasksFor(profile).includes(p.kind)) return supportError()
    try {
      const data = await inspect(p.path)
      if (p.fingerprint !== data.fingerprint || data.descriptor) return error('文件已更改，请重新打开。')
      const d = descriptorSchema.parse({
        schema: 'sba-model/1',
        profile,
        modality: modality(profile),
        name: basename(p.path, extname(p.path)).slice(0, 100),
        tasks: tasksFor(profile),
        version: 'local',
      })
      return this.add(p.path, data, d, 'weight')
    } catch {
      return error('权重文件登记失败，请检查名称或访问权限。')
    }
  }
}
