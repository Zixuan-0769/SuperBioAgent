import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { z } from 'zod'
import {
  normalizeURL,
  profileDraft,
  profileSchema,
  sendSchema,
  threadSchema,
  type Thread,
  type Profile,
  type ProfileDraft,
  type ChatState,
  type ChatReply,
  type ChatMessage,
  type ChatProgress,
} from '../../shared/contracts/chat'
import type { Keyring } from '../storage/secrets'
import { readJson, writeJson } from '../storage/json'
import { completeChat, contextOf, ChatError, type ChatProvider } from '../providers/chat'

const account = profileSchema.extend({ encrypted: z.string().max(32768).optional() })
const configs = z.object({
  schema: z.literal(1),
  profiles: z.array(account).max(20),
  selected: z.uuid().optional(),
})
const records = z.object({
  schema: z.literal(1),
  persist: z.boolean(),
  threads: z.array(threadSchema).max(30),
})
type Account = z.infer<typeof account>
const failure = (msg: string): ChatReply => ({ ok: false, message: msg })
const ok = (id?: string, message?: string): ChatReply => ({ ok: true, id, message })
const busyMessage = '请等待当前回复结束或先停止生成。'
function redacted(text: string, key: string, final: boolean) {
  if (!key || key.length < 4) return text
  // A provider must never be able to echo the configured key into chat history, even across chunks.
  const safe = text.replaceAll(key, '••••')
  if (!final)
    for (let n = Math.min(safe.length, key.length - 1); n >= 1; n--)
      if (safe.endsWith(key.slice(0, n))) return safe.slice(0, -n)
  return safe
}
export class ChatService {
  private profiles: Account[] = []
  private selected?: string
  private threads: Thread[] = []
  private persist = true
  private warning = ''
  private sessions = new Map<string, string>()
  private active?: { threadId: string; controller: AbortController }
  private tests = new Set<AbortController>()
  private locked = false
  private disposed = false
  private settingsPath: string
  private chatPath: string
  constructor(
    dir: string,
    private ring: Keyring,
    private notify: (s: ChatState) => void,
    private provider: ChatProvider = completeChat,
    private stream?: (update: ChatProgress) => void,
  ) {
    this.settingsPath = join(dir, 'ai-services-v1.json')
    this.chatPath = join(dir, 'conversations-v1.json')
    const conf = readJson(this.settingsPath)
    const parsed = configs.safeParse(conf)
    if (parsed.success) {
      this.profiles = parsed.data.profiles
      this.selected = this.profiles.find((p) => p.id === parsed.data.selected)?.id ?? this.profiles[0]?.id
    } else if (conf !== undefined) this.warning = '无法读取 AI 服务配置，请前往偏好设置检查。'
    const raw = readJson(this.chatPath)
    const h = records.safeParse(raw)
    if (h.success) {
      this.persist = h.data.persist
      this.threads = this.persist ? h.data.threads : []
      for (const t of this.threads)
        for (const m of t.messages) if (m.state === 'streaming') m.state = 'stopped'
    } else if (raw !== undefined) this.warning = '无法读取上次的对话记录。'
  }
  read(): ChatState {
    return {
      profiles: this.profiles.map((p) => ({
        ...profileSchema.parse(p),
        keyState: this.sessions.has(p.id) ? 'session' : p.encrypted ? 'encrypted' : 'none',
      })),
      selected: this.selected,
      threads: this.threads,
      active: this.active?.threadId,
      persist: this.persist,
      warning: this.warning,
    }
  }
  private emit() {
    if (!this.disposed) this.notify(this.read())
  }
  private store(accounts: Account[], selected?: string) {
    writeJson(this.settingsPath, { schema: 1, profiles: accounts, selected })
    this.profiles = accounts
    this.selected = selected
  }
  private record() {
    try {
      writeJson(this.chatPath, {
        schema: 1,
        persist: this.persist,
        threads: this.persist ? this.threads : [],
      })
      if (this.warning.startsWith('对话记录写入失败')) this.warning = ''
    } catch {
      this.warning = '对话记录写入失败，请检查本机存储权限。'
    }
    this.emit()
    return this.warning.startsWith('对话记录写入失败') ? failure(this.warning) : ok()
  }
  private async key(draft: ProfileDraft): Promise<string> {
    if (draft.apiKey !== undefined) return draft.apiKey ?? ''
    const account = this.profiles.find((p) => p.id === draft.id)
    if (!account) return ''
    const key = this.sessions.get(account.id)
    if (!key && !account.encrypted) return ''
    if (normalizeURL(draft.baseURL) !== account.baseURL)
      throw new ChatError('地址已改变，请重新输入密钥或选择不使用密钥。')
    if (key) return key
    try {
      const data = JSON.parse(await this.ring.open(account.encrypted!))
      if (data.id !== account.id || data.baseURL !== account.baseURL || typeof data.key !== 'string')
        throw new Error()
      return data.key
    } catch {
      throw new ChatError('无法解密保存的密钥，请在偏好设置中重新输入。')
    }
  }
  private config(input: unknown) {
    const parsed = profileDraft.safeParse(input)
    if (!parsed.success) throw new ChatError('请检查名称、模型、接口地址及参数。远程服务需要使用 HTTPS。')
    const draft = parsed.data
    if (draft.id && !this.profiles.some((p) => p.id === draft.id)) throw new ChatError('服务配置已被移除。')
    return { ...draft, baseURL: normalizeURL(draft.baseURL) }
  }
  async save(input: unknown): Promise<ChatReply> {
    if (this.locked || this.active) return failure(busyMessage)
    this.locked = true
    try {
      const draft = this.config(input)
      if (!draft.id && this.profiles.length >= 20) return failure('最多可保存 20 个服务配置。')
      const id = draft.id ?? randomUUID()
      const next: Account = profileSchema.parse({ ...draft, id })
      const key = await this.key(draft)
      let session = false
      if (key) {
        try {
          next.encrypted = await this.ring.seal(JSON.stringify({ id, baseURL: next.baseURL, key }))
        } catch {
          session = true
        }
      }
      this.store([next, ...this.profiles.filter((p) => p.id !== id)], id)
      if (session) this.sessions.set(id, key)
      else this.sessions.delete(id)
      this.warning = ''
      this.emit()
      return ok(id, session ? '系统加密暂不可用，密钥仅在本次会话中生效。' : '已保存 AI 服务')
    } catch (e) {
      return failure(e instanceof ChatError ? e.message : '配置保存失败，请检查存储权限。')
    } finally {
      this.locked = false
    }
  }
  async test(input: unknown): Promise<ChatReply> {
    if (this.tests.size) return failure('正在测试连接，请稍候。')
    const c = new AbortController()
    this.tests.add(c)
    try {
      const draft = this.config(input)
      const key = await this.key(draft)
      const profile = profileSchema.parse({ ...draft, id: draft.id ?? randomUUID() })
      await this.provider(
        profile,
        key,
        [{ role: 'user', content: 'Reply only with OK.' }],
        c.signal,
        () => {},
        true,
      )
      return ok(undefined, '连接成功，已收到模型回复。')
    } catch (e) {
      return failure(e instanceof ChatError ? e.message : '无法连接模型服务。')
    } finally {
      this.tests.delete(c)
    }
  }
  select(id: string): ChatReply {
    if (this.locked || this.active) return failure(busyMessage)
    if (!this.profiles.some((p) => p.id === id)) return failure('服务配置不存在。')
    this.store(this.profiles, id)
    this.emit()
    return ok(id)
  }
  remove(id: string): ChatReply {
    if (this.locked || this.active) return failure(busyMessage)
    const list = this.profiles.filter((p) => p.id !== id)
    this.store(list, this.selected === id ? list[0]?.id : this.selected)
    this.sessions.delete(id)
    this.emit()
    return ok()
  }
  clear(id?: string) {
    if (this.active && (!id || id === this.active.threadId)) return failure(busyMessage)
    this.threads = id ? this.threads.filter((t) => t.id !== id) : []
    return this.record()
  }
  remember(allowed: boolean) {
    this.persist = allowed
    return this.record()
  }
  async send(value: unknown): Promise<ChatReply> {
    if (this.locked || this.active) return failure(busyMessage)
    const parsed = sendSchema.safeParse(value)
    if (!parsed.success) return failure('消息应在 1 到 16,000 个字符之间。')
    const { threadId, profileId, text, regenerate } = parsed.data
    const account = this.profiles.find((p) => p.id === profileId)
    if (!account) return failure('请先在偏好设置中配置 AI 服务。')
    const profile: Profile = profileSchema.parse(account)
    const existing = this.threads.find((t) => t.id === threadId)
    if (
      threadId &&
      (!existing ||
        existing.profileId !== profile.id ||
        existing.model !== profile.model ||
        existing.baseURL !== profile.baseURL)
    )
      return failure('原服务或模型已改变。请新建对话，历史消息不会转发至其他服务。')
    if (regenerate && existing?.messages.at(-1)?.role !== 'assistant')
      return failure('没有可重新生成的回复。')
    if (!regenerate && existing && existing.messages.length >= 120)
      return failure('本次对话已达到 60 轮，请新建对话。')
    this.locked = true
    try {
      const key = await this.key(profile)
      const thread: Thread = existing ?? {
        id: randomUUID(),
        profileId,
        service: profile.name,
        model: profile.model,
        baseURL: profile.baseURL,
        updated: Date.now(),
        messages: [],
      }
      if (regenerate) thread.messages.pop()
      else thread.messages.push({ role: 'user', content: redacted(text!, key, true), state: 'done' })
      thread.updated = Date.now()
      const prompts = contextOf(thread.messages)
      const reply: ChatMessage = { role: 'assistant', content: '', state: 'streaming' }
      thread.messages.push(reply)
      this.threads = [thread, ...this.threads.filter((t) => t.id !== thread.id)].slice(0, 30)
      const controller = new AbortController()
      this.active = { threadId: thread.id, controller }
      this.record()
      void this.run(profile, key, prompts, controller, reply)
      return ok(thread.id)
    } catch (e) {
      return failure(e instanceof ChatError ? e.message : '无法发起对话，请检查配置。')
    } finally {
      this.locked = false
    }
  }
  private async run(
    profile: Profile,
    key: string,
    prompts: ReturnType<typeof contextOf>,
    controller: AbortController,
    reply: ChatMessage,
  ) {
    let buffer = ''
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      await this.provider(profile, key, prompts, controller.signal, (chunk) => {
        if (controller.signal.aborted) return
        buffer += chunk
        timer ??= setTimeout(() => {
          timer = undefined
          if (this.disposed || controller.signal.aborted || !this.active) return
          reply.content = redacted(buffer, key, false)
          if (this.stream) this.stream({ threadId: this.active.threadId, content: reply.content })
          else this.emit()
        }, 55)
      })
      reply.state = controller.signal.aborted ? 'stopped' : 'done'
    } catch (e) {
      reply.state = controller.signal.aborted ? 'stopped' : 'error'
      if (reply.state === 'error')
        reply.note = e instanceof ChatError ? e.message : '连接中断，请稍后再试。'
    } finally {
      clearTimeout(timer)
      reply.content = redacted(buffer, key, true)
      this.active = undefined
      if (!this.disposed) this.record()
    }
  }
  stop(id: string) {
    if (this.active?.threadId === id) this.active.controller.abort()
  }
  close() {
    this.disposed = true
    if (this.active) {
      this.active.controller.abort()
      const reply = this.threads.find((t) => t.id === this.active?.threadId)?.messages.at(-1)
      if (reply) reply.state = 'stopped'
      this.record()
    }
    for (const c of this.tests) c.abort()
    this.sessions.clear()
  }
}
