import { normalizeURL, type Profile, type ChatMessage } from '../../shared/contracts/chat'
import { z } from 'zod'
export class ChatError extends Error {}
const responseShape = z.object({
  choices: z.array(
    z.object({
      delta: z.object({ content: z.string().nullish() }).optional(),
      message: z.object({ content: z.string().nullish() }).optional(),
      finish_reason: z.string().nullish(),
    }),
  ),
})
const maxSize = 2 * 1024 * 1024
export type Prompt = Pick<ChatMessage, 'role' | 'content'>
export function contextOf(history: ChatMessage[]): Prompt[] {
  const entries: Prompt[] = []
  let length = 0
  // Keep only complete pairs and the current user message. Never copy other threads or workspace inputs.
  for (let i = history.length - 1; i >= 0; i--) {
    const row = history[i]
    if (row.role !== 'user') continue
    const reply = history[i + 1]
    if (reply && reply.state !== 'done') continue
    length += row.content.length + (reply?.content.length ?? 0)
    if (length > 64000 || entries.length >= 39) break
    if (reply) entries.unshift({ role: 'assistant', content: reply.content })
    entries.unshift({ role: 'user', content: row.content })
  }
  return entries
}
function statusMessage(s: number) {
  if (s === 401 || s === 403) return '身份验证失败，请检查 API Key 和访问权限。'
  if (s === 404) return '未找到接口或模型，请检查 Base URL 与模型名称。'
  if (s === 429) return '请求过于频繁或服务额度不足，请稍后再试。'
  if (s >= 500) return '模型服务暂时不可用，请稍后重试。'
  if (s >= 300 && s < 400) return '服务返回重定向，请直接填写最终接口地址。'
  return '服务拒绝了请求（HTTP ' + s + '），请核对模型与参数。'
}
export async function readCompletion(response: Response, onText: (s: string) => void) {
  if (!response.ok) {
    await response.body?.cancel().catch(() => {})
    throw new ChatError(statusMessage(response.status))
  }
  if (!response.body) throw new ChatError('服务没有返回内容。')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let bytes = 0,
    chars = 0,
    buffer = '',
    done = false,
    finished = false
  let sse = response.headers.get('content-type')?.includes('text/event-stream') ?? false
  function decode(payload: string) {
    if (!payload.trim()) return
    if (payload.trim() === '[DONE]') {
      done = true
      return
    }
    let result: unknown
    try {
      result = JSON.parse(payload)
    } catch {
      throw new ChatError('无法解析响应，请确认服务兼容 Chat Completions。')
    }
    const parsed = responseShape.safeParse(result)
    if (!parsed.success) {
      if (result && typeof result === 'object' && 'usage' in result && !('error' in result)) return
      throw new ChatError('服务返回异常，请核对模型和接口格式。')
    }
    const choice = parsed.data.choices[0]
    if (!choice) return
    if (choice.finish_reason) finished = true
    const text = choice.delta?.content ?? choice.message?.content
    if (text) {
      chars += text.length
      if (chars > 128000) throw new ChatError('回复超过长度上限，请缩短提问后重试。')
      onText(text)
    }
  }
  let data: string[] = []
  function line(row: string) {
    const l = row.replace(/\r$/, '')
    if (!l.trim()) {
      if (data.length) {
        decode(data.join('\n'))
        data = []
      }
    } else if (l.startsWith('data:')) data.push(l.slice(5).trimStart())
  }
  try {
    while (!done) {
      const part = await reader.read()
      if (part.done) break
      bytes += part.value.byteLength
      if (bytes > maxSize) throw new ChatError('服务响应过大，已停止接收。')
      buffer += decoder.decode(part.value, { stream: true })
      if (!sse && /^\s*(data:|:|event:)/.test(buffer)) sse = true
      if (sse) {
        let split
        while (!done && (split = buffer.indexOf('\n')) >= 0) {
          line(buffer.slice(0, split))
          buffer = buffer.slice(split + 1)
        }
      }
    }
    buffer += decoder.decode()
    if (!done) {
      if (sse) {
        line(buffer)
        line('')
      } else decode(buffer)
    }
    if (!chars) throw new ChatError('服务未返回文字，请检查模型类型或参数。')
    if (sse && !done && !finished) throw new ChatError('响应意外中断，可重新生成。')
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
export type ChatProvider = (
  profile: Profile,
  key: string,
  messages: Prompt[],
  signal: AbortSignal,
  onText: (text: string) => void,
  test?: boolean,
) => Promise<void>
export const completeChat: ChatProvider = async (profile, key, messages, signal, onText, test = false) => {
  const url = normalizeURL(profile.baseURL) + '/chat/completions'
  const controller = new AbortController()
  let timeout: ReturnType<typeof setTimeout>
  function reset() {
    clearTimeout(timeout)
    timeout = setTimeout(() => controller.abort(), test ? 20000 : 90000)
  }
  reset()
  try {
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'manual',
      credentials: 'omit',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream, application/json',
        ...(key ? { Authorization: 'Bearer ' + key } : {}),
      },
      body: JSON.stringify({
        model: profile.model,
        messages,
        stream: !test,
        ...(profile.temperature !== null ? { temperature: profile.temperature } : {}),
        ...(profile.maxTokens !== null ? { max_tokens: profile.maxTokens } : {}),
      }),
      signal: AbortSignal.any([signal, controller.signal]),
    })
    await readCompletion(response, (t) => {
      reset()
      onText(t)
    })
  } catch (e) {
    if (signal.aborted) throw new ChatError('已停止生成。')
    if (controller.signal.aborted) throw new ChatError('响应超时，请检查服务地址和网络连接。')
    if (e instanceof ChatError) throw e
    throw new ChatError('连接失败，请检查服务地址、网络或本地服务状态。')
  } finally {
    clearTimeout(timeout!)
  }
}
