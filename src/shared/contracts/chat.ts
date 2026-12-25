import { z } from 'zod'

const label = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[^\u0000-\u001f\u007f]+$/)
export function normalizeURL(value: string) {
  const url = new URL(value.trim())
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (
    (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    value.includes('?') ||
    value.includes('#')
  )
    throw new Error('请使用 HTTPS 或本机 HTTP 地址，不要包含密钥、参数或片段。')
  return url.origin + url.pathname.replace(/\/+$/, '').replace(/\/chat\/completions$/, '')
}
export function validURL(value: string) {
  try {
    normalizeURL(value)
    return true
  } catch {
    return false
  }
}
export const serviceConfig = z.object({
  name: label,
  model: label,
  baseURL: z.string().trim().min(1).max(1024).refine(validURL),
  temperature: z.number().min(0).max(2).nullable(),
  maxTokens: z.int().min(1).max(65536).nullable(),
})
export const profileDraft = serviceConfig
  .extend({
    id: z.uuid().optional(),
    apiKey: z
      .string()
      .trim()
      .min(1)
      .max(4096)
      .regex(/^[!-~]+$/)
      .nullable()
      .optional(),
  })
  .strict()
export const profileSchema = serviceConfig.extend({ id: z.uuid() })
export type ProfileDraft = z.infer<typeof profileDraft>
export type Profile = z.infer<typeof profileSchema>
export type PublicProfile = Profile & { keyState: 'session' | 'encrypted' | 'none' }
export const messageSchema = z.object({
  role: z.enum(['assistant', 'user']),
  content: z.string().max(128000),
  state: z.enum(['done', 'streaming', 'stopped', 'error']),
  note: z.string().max(300).optional(),
})
export const threadSchema = z.object({
  id: z.uuid(),
  profileId: z.uuid(),
  service: label,
  model: label,
  baseURL: z.string().max(1024).refine(validURL),
  updated: z.number(),
  messages: z.array(messageSchema).max(120),
})
export type Thread = z.infer<typeof threadSchema>
export type ChatMessage = z.infer<typeof messageSchema>
export type ChatState = {
  profiles: PublicProfile[]
  threads: Thread[]
  selected?: string
  active?: string
  persist: boolean
  warning: string
}
export const sendSchema = z
  .object({
    profileId: z.uuid(),
    threadId: z.uuid().optional(),
    text: z.string().trim().min(1).max(16000).optional(),
    regenerate: z.boolean().optional(),
  })
  .strict()
  .refine((v) => (v.regenerate ? !!v.threadId && !v.text : !!v.text))
export type SendRequest = z.infer<typeof sendSchema>
export type ChatReply = { ok: true; id?: string; message?: string } | { ok: false; message: string }
export type ChatProgress = { threadId: string; content: string }
export interface ChatAPI {
  onProgress(callback: (update: ChatProgress) => void): () => void
  read(): Promise<ChatState>
  subscribe(callback: (s: ChatState) => void): () => void
  save(config: ProfileDraft): Promise<ChatReply>
  test(config: ProfileDraft): Promise<ChatReply>
  remove(id: string): Promise<ChatReply>
  select(id: string): Promise<ChatReply>
  send(req: SendRequest): Promise<ChatReply>
  stop(id: string): Promise<void>
  clear(id?: string): Promise<ChatReply>
  remember(enable: boolean): Promise<ChatReply>
}
