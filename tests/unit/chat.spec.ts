import { beforeEach, describe, expect, it, vi } from 'vitest'
import { randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import {
  normalizeURL,
  validURL,
  type ChatMessage,
  type ProfileDraft,
} from '../../src/shared/contracts/chat'
import { ChatError, contextOf, readCompletion, type ChatProvider } from '../../src/main/providers/chat'
import { ChatService } from '../../src/main/services/chat'
import type { Keyring } from '../../src/main/storage/secrets'

const config: ProfileDraft = {
  name: '本地服务',
  model: 'fixture',
  baseURL: 'http://127.0.0.1:8081/v1',
  temperature: 0.3,
  maxTokens: 1024,
}
describe('chat protocol', () => {
  it('normalizes full endpoints and rejects remote cleartext, URL credentials and parameters', () => {
    expect(normalizeURL(' https://example.org/api/v1/chat/completions/ ')).toBe(
      'https://example.org/api/v1',
    )
    expect(normalizeURL('http://[::1]:8000/')).toBe('http://[::1]:8000')
    expect(validURL('http://localhost:3000/v1')).toBe(true)
    for (const value of [
      'not a URL',
      'http://example.org',
      'http://localhost.example.org',
      'file:///x',
      'https://user:pass@example.org',
      'https://example.org/?token=1',
      'https://example.org/#fragment',
    ])
      expect(validURL(value)).toBe(false)
  })
  it('parses SSE across arbitrary multibyte UTF-8 and CRLF boundaries', async () => {
    const bytes = new TextEncoder().encode(
      ': keepalive\r\n\r\ndata: {"choices":[{"delta":{"content":"你好"}}]}\r\n\r\ndata: {"choices":[{"delta":{"content":" 🌱"}}]}\r\n\r\ndata: [DONE]\r\n\r\n',
    )
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        for (const n of bytes) c.enqueue(Uint8Array.of(n))
        c.close()
      },
    })
    const chunks: string[] = []
    await readCompletion(
      new Response(body, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } }),
      (t) => chunks.push(t),
    )
    expect(chunks).toEqual(['你好', ' 🌱'])
  })
  it('handles non-streaming JSON and finish_reason without [DONE]', async () => {
    const result: string[] = []
    for (const data of [
      '{"choices":[{"message":{"content":"plain"}}]}',
      'data: {"choices":[{"delta":{"content":"SSE"},"finish_reason":"stop"}]}\n\n',
    ])
      await readCompletion(new Response(data), (text) => result.push(text))
    expect(result).toEqual(['plain', 'SSE'])
  })
  it('rejects truncated data, excess output, malformed responses and redirects without echoing their bodies', async () => {
    for (const input of [
      'data: {"choices":[{"delta":{"content":"lost"}}]}\n\n',
      '{"choices":[]}',
      'bad',
      '{"error":{"message":"private"}}',
      JSON.stringify({ choices: [{ message: { content: 'A'.repeat(128001) } }] }),
    ])
      await expect(readCompletion(new Response(input), () => {})).rejects.toThrow(ChatError)
    for (const status of [302, 401, 404, 429, 500]) {
      await expect(readCompletion(new Response('private', { status }), () => {})).rejects.toThrow(
        /^((?!private).)+$/,
      )
    }
  })
  it('uses only completed turns in the current context and always retains the current prompt', () => {
    const user: ChatMessage = { role: 'user', content: 'question', state: 'done' }
    const assistant: ChatMessage = { role: 'assistant', content: 'answer', state: 'done' }
    const context = contextOf([
      user,
      { ...assistant, state: 'stopped' },
      user,
      { ...assistant, state: 'error' },
      user,
      assistant,
      { ...user, content: 'next' },
    ])
    expect(context.map((c) => c.content)).toEqual(['question', 'answer', 'next'])
    expect(contextOf([user, { ...assistant, content: 'X'.repeat(64000) }, user])).toEqual([
      { role: 'user', content: 'question' },
    ])
  })
})

let dir: string
let vault: Keyring
let secret: string
const disk = (name: string) => readFileSync(join(dir, name + '-v1.json'), 'utf8')
const provider: ChatProvider = async (_p, _k, _m, _s, emit) => {
  emit('hello')
}
const create = (run = provider, ring = vault) => new ChatService(dir, ring, () => {}, run)
const save = async (s: ChatService) => {
  const saved = await s.save({ ...config, apiKey: secret })
  if (!saved.ok || !saved.id) throw new Error('missing service')
  return saved.id
}
beforeEach(() => {
  const parent = resolve('test-results/unit')
  mkdirSync(parent, { recursive: true })
  dir = mkdtempSync(join(parent, 'chat-'))
  secret = randomUUID()
  const memory = new Map<string, string>()
  vault = {
    async seal(value) {
      const id = randomUUID()
      memory.set(id, value)
      return id
    },
    async open(id) {
      if (!memory.has(id)) throw new Error()
      return memory.get(id)!
    },
  }
})
describe('chat service', () => {
  it('keeps keys out of snapshots and logs even if a service echoes a key in pieces', async () => {
    const received: string[] = []
    const service = create(async (_p, k, _m, _a, emit) => {
      received.push(k)
      emit('echo ' + k.slice(0, 5))
      emit(k.slice(5))
    })
    const profileId = await save(service)
    expect(disk('ai-services')).not.toContain(secret)
    expect(JSON.stringify(service.read())).not.toContain('encrypted":')
    const res = await service.send({ profileId, text: 'question ' + secret })
    expect(res.ok).toBe(true)
    await vi.waitFor(() => expect(service.read().active).toBeUndefined())
    expect(received).toEqual([secret])
    expect(JSON.stringify(service.read())).not.toContain(secret)
    expect(disk('conversations')).not.toContain(secret)
    expect(create().read().threads[0].messages.at(-1)?.content).toBe('echo ••••')
    expect(create().read().profiles[0].keyState).toBe('encrypted')
  })
  it('never forwards a saved key or conversation after an endpoint switch', async () => {
    const calls = vi.fn(provider)
    const s = create(calls)
    const profileId = await save(s)
    await s.send({ profileId, text: 'one' })
    await vi.waitFor(() => expect(s.read().active).toBeUndefined())
    const threadId = s.read().threads[0].id
    const other = { ...config, id: profileId, baseURL: 'https://example.org/v1' }
    expect((await s.test(other)).ok).toBe(false)
    expect((await s.save(other)).ok).toBe(false)
    expect((await s.save({ ...other, apiKey: null })).ok).toBe(true)
    expect((await s.send({ profileId, threadId, text: 'two' })).ok).toBe(false)
    expect(calls).toHaveBeenCalledTimes(1)
    expect((await s.test({ ...other })).ok).toBe(true)
    expect(calls.mock.calls[1][1]).toBe('')
    expect(calls.mock.calls[1][2]).toEqual([{ role: 'user', content: 'Reply only with OK.' }])
    expect(calls.mock.calls[1][5]).toBe(true)
  })
  it('uses session-only storage when the keyring fails and supports history opt-out', async () => {
    const s = create(provider, {
      ...vault,
      async seal() {
        throw new Error()
      },
    })
    const profileId = await save(s)
    expect(s.read().profiles[0].keyState).toBe('session')
    expect(disk('ai-services')).not.toContain(secret)
    expect(create().read().profiles[0].keyState).toBe('none')
    await s.send({ profileId, text: 'one' })
    await vi.waitFor(() => expect(s.read().active).toBeUndefined())
    expect(create().read().threads).toHaveLength(1)
    s.remember(false)
    expect(s.read().threads).toHaveLength(1)
    expect(create().read().threads).toHaveLength(0)
    expect(disk('conversations')).not.toContain('hello')
    expect(s.clear().ok).toBe(true)
    expect(s.remove(profileId).ok).toBe(true)
    expect(create().read().profiles).toHaveLength(0)
  })
  it('cancels a live request, supports regeneration, then recovers partial replies as stopped', async () => {
    let n = 0
    const s = create(async (_p, _k, _m, signal, emit) => {
      emit('start')
      if (++n !== 2)
        await new Promise<void>((resolve) =>
          signal.addEventListener('abort', () => resolve(), { once: true }),
        )
    })
    const profileId = await save(s)
    await s.send({ profileId, text: 'hello' })
    const threadId = s.read().active!
    expect(create().read().threads[0].messages.at(-1)?.state).toBe('stopped')
    expect((await s.send({ profileId, text: 'busy' })).ok).toBe(false)
    expect(s.clear().ok).toBe(false)
    s.stop(threadId)
    await vi.waitFor(() => expect(s.read().active).toBeUndefined())
    expect(s.read().threads[0].messages.at(-1)?.state).toBe('stopped')
    await s.send({ profileId, threadId, regenerate: true })
    await vi.waitFor(() => expect(s.read().active).toBeUndefined())
    expect(s.read().threads[0].messages).toHaveLength(2)
    expect(s.read().threads[0].messages.at(-1)?.state).toBe('done')
    await s.send({ profileId, threadId, text: 'again' })
    s.close()
    expect(create().read().threads[0].messages.at(-1)?.state).toBe('stopped')
  })
})
