import {
  createContext,
  lazy,
  Suspense,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  ArrowUp,
  ArrowDown,
  Check,
  ChevronDown,
  Copy,
  History,
  LoaderCircle,
  MessageSquare,
  MessageSquarePlus,
  PanelRightClose,
  RefreshCcw,
  Settings2,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react'
import type { ChatState, ChatReply } from '../../../../shared/contracts/chat'
import { service, useApp } from '../../app/state'
import { when } from '../../app/library'
import { IconButton } from '../../shared/ui/elements'

const Markdown = lazy(() => import('./Markdown'))
const initial: ChatState = { profiles: [], threads: [], persist: true, warning: '' }
const State = createContext<ChatState>(initial)
export const useAssistant = () => useContext(State)
export function AssistantProvider({ children }: { children: ReactNode }) {
  const [data, update] = useState(initial)
  useEffect(() => {
    let stale = false
    const stop = service.chat.subscribe((next) => {
      stale = true
      update(next)
    })
    const stopProgress = service.chat.onProgress(({ threadId, content }) => {
      update((prev) => {
        if (prev.active !== threadId) return prev
        const threads = prev.threads.map((t) => {
          const last = t.messages.at(-1)
          if (t.id !== threadId || last?.role !== 'assistant' || last.state !== 'streaming') return t
          return { ...t, messages: [...t.messages.slice(0, -1), { ...last, content }] }
        })
        return { ...prev, threads }
      })
    })
    service.chat
      .read()
      .then((next) => {
        if (!stale) update(next)
      })
      .catch(() => {
        if (!stale) update({ ...initial, warning: '无法读取 AI 配置。' })
      })
    return () => {
      stale = true
      stopProgress()
      stop()
    }
  }, [])
  return <State.Provider value={data}>{children}</State.Provider>
}
const widthKey = 'assistant:width'
const clamp = (n: number, max = 520) => Math.max(316, Math.min(n, max))
export function Assistant() {
  const { chatOpen, toggleChat, go, confirm, notice } = useApp()
  const chat = useAssistant()
  const [id, open] = useState<string>()
  const [mode, setMode] = useState<'history' | 'models'>()
  const [draft, write] = useState('')
  const [busy, lock] = useState(false)
  const [width, setWidth] = useState(() => clamp(Number(localStorage.getItem(widthKey)) || 352))
  const [space, setSpace] = useState(0)
  const [copied, setCopied] = useState(-1)
  const [bottom, follow] = useState(true)
  const panel = useRef<HTMLElement>(null)
  const text = useRef<HTMLTextAreaElement>(null)
  const stream = useRef<HTMLDivElement>(null)
  const scroll = useRef(true)
  const resize = useRef<{ x: number; w: number } | undefined>(undefined)
  const selected = chat.profiles.find((p) => p.id === chat.selected)
  const thread = chat.threads.find((t) => t.id === id)
  const changed =
    thread &&
    (thread.profileId !== selected?.id ||
      thread.model !== selected.model ||
      thread.baseURL !== selected.baseURL)
  const blocked = !!chat.active || busy
  const isActive = chat.active && chat.active === thread?.id
  const drawer = space < 1060
  const maximum = drawer ? 520 : Math.max(316, Math.min(520, space - 730))
  const shown = clamp(width, maximum)
  const profileTag = selected ? selected.name + ' · ' + selected.model : '选择模型'
  const configure = () => {
    setMode(undefined)
    toggleChat(false)
    go({ page: 'settings', section: 'ai' })
  }
  function anchor() {
    if (stream.current) stream.current.scrollTop = stream.current.scrollHeight
    scroll.current = true
    follow(true)
  }
  function newThread() {
    follow(true)
    open(undefined)
    write('')
    setMode(undefined)
    setCopied(-1)
    scroll.current = true
    requestAnimationFrame(() => text.current?.focus())
  }
  async function reply(action: Promise<ChatReply>) {
    try {
      const r = await action
      if (!r.ok) notice(r.message)
      return r
    } catch {
      notice('无法完成操作，请稍后重试。')
    }
  }
  async function selectProfile(value: string) {
    setMode(undefined)
    if (value !== selected?.id) {
      const result = await reply(service.chat.select(value))
      if (result?.ok) newThread()
    }
  }
  async function send(regenerate = false) {
    if (!selected || blocked || changed || (!draft.trim() && !regenerate)) return
    lock(true)
    setCopied(-1)
    scroll.current = true
    const result = await reply(
      service.chat.send({
        profileId: selected.id,
        threadId: thread?.id,
        ...(regenerate ? { regenerate: true } : { text: draft }),
      }),
    )
    lock(false)
    if (result?.ok) {
      open(result.id)
      if (!regenerate) write('')
      setMode(undefined)
      requestAnimationFrame(anchor)
    }
  }
  useLayoutEffect(() => {
    const area = panel.current?.parentElement
    if (!area) return
    const observer = new ResizeObserver(() => setSpace(area.clientWidth))
    setSpace(area.clientWidth)
    observer.observe(area)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    localStorage.setItem(widthKey, String(width))
  }, [width])
  useEffect(() => {
    if (chatOpen) {
      if (!chat.active) requestAnimationFrame(() => text.current?.focus())
      scroll.current = true
    } else setMode(undefined)
  }, [chatOpen])
  useEffect(() => {
    if (!chatOpen) return
    const close = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return
      if (mode) setMode(undefined)
      else if (drawer || panel.current?.contains(document.activeElement)) toggleChat(false)
    }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [chatOpen, mode, drawer, toggleChat])
  useLayoutEffect(() => {
    if (!chatOpen || !stream.current || mode) return
    if (scroll.current) stream.current.scrollTop = stream.current.scrollHeight
  }, [thread, chatOpen, mode, shown])
  // Lazy Markdown, newly loaded fonts and panel resizing can change the height after the message arrived.
  useLayoutEffect(() => {
    const box = stream.current
    if (!chatOpen || mode || !box || !thread) return
    const observer = new ResizeObserver(() => {
      if (scroll.current && box.isConnected) box.scrollTop = box.scrollHeight
    })
    observer.observe(box)
    for (const child of box.children) observer.observe(child)
    return () => observer.disconnect()
  }, [chatOpen, mode, thread?.id, thread?.messages.length])
  useLayoutEffect(() => {
    if (text.current) {
      text.current.style.height = 'auto'
      text.current.style.height = Math.min(132, Math.max(52, text.current.scrollHeight)) + 'px'
    }
  }, [draft, shown, chatOpen, mode])
  const copy = async (index: number, body: string) => {
    try {
      await service.copyText(body)
      setCopied(index)
      setTimeout(() => setCopied(-1), 1600)
    } catch {
      notice('无法写入剪贴板。')
    }
  }
  return (
    <>
      {chatOpen && drawer && (
        <button
          type="button"
          className="chat-scrim"
          aria-label="关闭对话侧栏"
          onClick={() => toggleChat(false)}
        />
      )}
      <aside
        ref={panel}
        hidden={!chatOpen}
        aria-label="AI 对话"
        className={'assistant' + (drawer ? ' drawer' : '')}
        style={{ width: shown }}
      >
        <div
          className="resize-bar"
          role="separator"
          aria-label="调整对话宽度"
          aria-valuemin={316}
          aria-valuemax={maximum}
          aria-valuenow={shown}
          aria-orientation="vertical"
          tabIndex={0}
          onDoubleClick={() => setWidth(352)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault()
              setWidth(clamp(shown + (e.key === 'ArrowLeft' ? 16 : -16), maximum))
            }
          }}
          onPointerDown={(e) => {
            resize.current = { x: e.clientX, w: shown }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (resize.current) setWidth(clamp(resize.current.w + resize.current.x - e.clientX, maximum))
          }}
          onLostPointerCapture={() => {
            resize.current = undefined
          }}
        />
        <header className="assistant-head">
          <Sparkles size={17} />
          <h2>AI 助手</h2>
          <IconButton
            label="新建对话"
            icon={MessageSquarePlus}
            onClick={newThread}
            disabled={!!chat.active}
          />
          <IconButton
            label={mode === 'history' ? '返回当前对话' : '历史会话'}
            icon={mode === 'history' ? X : History}
            onClick={() => setMode(mode === 'history' ? undefined : 'history')}
          />
          <IconButton label="收起 AI 助手" icon={PanelRightClose} onClick={() => toggleChat(false)} />
        </header>
        {mode === 'history' ? (
          <div className="conversation-list">
            <div>
              <strong>历史会话</strong>
              <button
                type="button"
                className="link"
                disabled={blocked || !chat.threads.length}
                onClick={() =>
                  confirm(
                    '清除所有对话？',
                    '所有已保存的对话内容都将从本机移除。',
                    '清除对话',
                    () =>
                      void reply(service.chat.clear()).then((r) => {
                        if (r?.ok) newThread()
                      }),
                  )
                }
              >
                全部清除
              </button>
            </div>
            {!chat.threads.length && <p>还没有对话记录。</p>}
            {chat.threads.map((t) => (
              <div key={t.id} className={id === t.id ? 'current' : ''}>
                <button
                  className="thread-open"
                  disabled={!!chat.active && t.id !== chat.active}
                  onClick={async () => {
                    if (
                      !chat.active &&
                      selected?.id !== t.profileId &&
                      chat.profiles.some((v) => v.id === t.profileId)
                    )
                      await reply(service.chat.select(t.profileId))
                    open(t.id)
                    follow(true)
                    setMode(undefined)
                    write('')
                    scroll.current = true
                  }}
                >
                  <MessageSquare size={16} />
                  <span>
                    <strong>{t.messages[0]?.content}</strong>
                    <small>
                      {t.model} · {when(t.updated)}
                    </small>
                  </span>
                </button>
                <IconButton
                  label="删除会话"
                  disabled={chat.active === t.id}
                  size={15}
                  icon={Trash2}
                  onClick={() =>
                    confirm(
                      '删除此会话？',
                      '删除后将无法恢复。',
                      '删除会话',
                      () =>
                        void reply(service.chat.clear(t.id)).then((r) => {
                          if (r?.ok && t.id === id) newThread()
                        }),
                    )
                  }
                />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="chat-select">
              <button
                className="profile-trigger"
                aria-label="选择对话模型"
                aria-expanded={mode === 'models'}
                disabled={blocked}
                onClick={() => (selected ? setMode(mode === 'models' ? undefined : 'models') : configure())}
                title={profileTag}
              >
                <span>{profileTag}</span>
                <ChevronDown size={14} />
              </button>
              <IconButton label="AI 服务设置" icon={Settings2} size={16} onClick={configure} />
              {mode === 'models' && (
                <>
                  <div className="scrim" onClick={() => setMode(undefined)} />
                  <div className="layer chat-models">
                    {chat.profiles.map((p) => (
                      <button
                        key={p.id}
                        aria-pressed={selected?.id === p.id}
                        onClick={() => void selectProfile(p.id)}
                      >
                        <span>
                          {p.name} · {p.model}
                        </span>
                        {selected?.id === p.id && <Check size={14} />}
                      </button>
                    ))}
                    <button onClick={configure}>
                      <Settings2 size={14} />
                      管理服务
                    </button>
                  </div>
                </>
              )}
            </div>
            {chat.warning && <p className="chat-alert">{chat.warning}</p>}
            <div
              className="messages"
              ref={stream}
              onScroll={(e) => {
                const box = e.currentTarget
                scroll.current = box.scrollHeight - box.scrollTop - box.clientHeight < 48
                follow(scroll.current)
              }}
            >
              {!thread ? (
                <div className="chat-empty">
                  <div className="assistant-mark">
                    <Sparkles size={32} />
                  </div>
                  <h3>{selected ? '有什么可以帮你？' : '连接你的大模型'}</h3>
                  <p>
                    {selected
                      ? '和 ' + selected.model + ' 开始新对话。'
                      : '填写服务地址、密钥和模型名称，开始对话。支持本机服务。'}
                  </p>
                  {selected ? (
                    <div className="prompt-chips">
                      {['解释向量与矩阵的区别', '帮我整理一份分析报告大纲', '如何理解吞吐量与延迟？'].map(
                        (q) => (
                          <button
                            key={q}
                            onClick={() => {
                              write(q)
                              text.current?.focus()
                            }}
                          >
                            {q}
                          </button>
                        ),
                      )}
                    </div>
                  ) : (
                    <button className="btn primary" onClick={configure}>
                      <Settings2 size={16} />
                      配置 AI 服务
                    </button>
                  )}
                </div>
              ) : (
                thread.messages.map((m, i) => (
                  <article key={i} className={'message ' + m.role} data-state={m.state}>
                    {m.role === 'assistant' && (
                      <div className="message-label">
                        <Sparkles size={14} />
                        {thread.model}
                      </div>
                    )}
                    {m.role === 'user' ? (
                      <div className="user-text">{m.content}</div>
                    ) : m.content ? (
                      <Suspense fallback={<p>{m.content}</p>}>
                        <Markdown text={m.content} />
                      </Suspense>
                    ) : null}
                    {m.state === 'streaming' && (
                      <div className="receiving">
                        <LoaderCircle size={13} className="spin" />
                        {m.content ? '正在生成' : '正在等待回复'}
                      </div>
                    )}
                    {m.state === 'error' && (
                      <p className="chat-alert" role="alert">
                        {m.note}
                      </p>
                    )}
                    {m.state === 'stopped' && <small>已停止生成</small>}
                    {m.state !== 'streaming' && (
                      <div className="message-tools">
                        {m.content && (
                          <IconButton
                            label="复制消息"
                            icon={copied === i ? Check : Copy}
                            size={14}
                            onClick={() => void copy(i, m.content)}
                          />
                        )}
                        {m.role === 'assistant' && i === thread.messages.length - 1 && !changed && (
                          <IconButton
                            label="重新生成"
                            icon={RefreshCcw}
                            size={14}
                            disabled={blocked}
                            onClick={() => void send(true)}
                          />
                        )}
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>
            {!bottom && thread && (
              <button className="scroll-end btn" onClick={anchor}>
                <ArrowDown size={14} />
                回到底部
              </button>
            )}
            {changed ? (
              <div className="chat-readonly">
                <p>原服务已变更，历史消息仅供查看。</p>
                <button className="link" onClick={newThread}>
                  新建对话
                </button>
              </div>
            ) : (
              <div className="compose-chat">
                <textarea
                  ref={text}
                  aria-label="输入消息"
                  maxLength={16000}
                  disabled={!selected}
                  placeholder={selected ? '输入消息，Shift + Enter 换行' : '配置服务后即可发送消息'}
                  value={draft}
                  onChange={(e) => write(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === 'Enter' &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing &&
                      e.keyCode !== 229
                    ) {
                      e.preventDefault()
                      e.stopPropagation()
                      if (!e.repeat) void send()
                    }
                  }}
                />
                <div>
                  <small>{draft.length > 15000 ? draft.length + ' / 16000' : '仅发送当前对话内容'}</small>
                  {isActive ? (
                    <button
                      className="send stop"
                      aria-label="停止生成"
                      onClick={() => void service.chat.stop(thread!.id)}
                    >
                      <Square size={13} fill="currentColor" />
                    </button>
                  ) : (
                    <button
                      className="send"
                      aria-label="发送消息"
                      disabled={blocked || !draft.trim() || !selected}
                      onClick={() => void send()}
                    >
                      <ArrowUp size={18} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </aside>
    </>
  )
}
