import { memo, useMemo, type ReactNode } from 'react'
import { marked, type MarkedToken, type Token } from 'marked'
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import python from 'highlight.js/lib/languages/python'
import json from 'highlight.js/lib/languages/json'
import sql from 'highlight.js/lib/languages/sql'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import xml from 'highlight.js/lib/languages/xml'
import { Copy } from 'lucide-react'
import { IconButton } from '../../shared/ui/elements'
import { service, useApp } from '../../app/state'
for (const [name, definition] of Object.entries({
  javascript,
  typescript,
  python,
  json,
  sql,
  bash,
  css,
  xml,
}))
  hljs.registerLanguage(name, definition)

function Code({ text, lang }: { text: string; lang?: string }) {
  const { notice } = useApp()
  const language = lang?.split(/\s+/)[0].toLowerCase() ?? ''
  const code = useMemo(() => {
    if (!hljs.getLanguage(language) || text.length > 24000) return null
    try {
      return hljs.highlight(text, { language, ignoreIllegals: true }).value
    } catch {
      return null
    }
  }, [text, language])
  return (
    <div className="chat-code">
      <div>
        <span>{language || 'text'}</span>
        <IconButton
          label="复制代码"
          icon={Copy}
          size={14}
          onClick={() =>
            service.copyText(text).then(
              () => notice('已复制代码'),
              () => notice('无法写入剪贴板'),
            )
          }
        />
      </div>
      <pre>
        {code === null ? (
          <code>{text}</code>
        ) : (
          <code className="hljs" dangerouslySetInnerHTML={{ __html: code }} />
        )}
      </pre>
    </div>
  )
}
// Only the fixed highlight.js grammars produce HTML. Model markup, links and images stay inert.
function render(nodes: Token[], depth = 0): ReactNode {
  if (depth > 18) return nodes.map((t) => t.raw).join('')
  const children = (tokens: Token[]) => render(tokens, depth + 1)
  return nodes.map((token, i) => {
    const t = token as MarkedToken
    switch (t.type) {
      case 'space':
      case 'def':
        return null
      case 'text':
        return t.tokens ? <span key={i}>{children(t.tokens)}</span> : t.text
      case 'escape':
      case 'html':
        return t.text
      case 'br':
        return <br key={i} />
      case 'hr':
        return <hr key={i} />
      case 'checkbox':
        return t.checked ? '☑ ' : '☐ '
      case 'codespan':
        return <code key={i}>{t.text}</code>
      case 'code':
        return <Code key={i} lang={t.lang} text={t.text} />
      case 'strong':
        return <strong key={i}>{children(t.tokens)}</strong>
      case 'em':
        return <em key={i}>{children(t.tokens)}</em>
      case 'del':
        return <s key={i}>{children(t.tokens)}</s>
      case 'heading':
        return <h4 key={i}>{children(t.tokens)}</h4>
      case 'paragraph':
        return <p key={i}>{children(t.tokens)}</p>
      case 'image':
        return t.text
      case 'link':
        return (
          <span key={i} className="chat-reference" title={t.href}>
            {children(t.tokens)}
          </span>
        )
      case 'blockquote':
        return <blockquote key={i}>{children(t.tokens)}</blockquote>
      case 'list':
        return t.ordered ? (
          <ol key={i} start={t.start || 1}>
            {children(t.items)}
          </ol>
        ) : (
          <ul key={i}>{children(t.items)}</ul>
        )
      case 'list_item':
        return <li key={i}>{children(t.tokens)}</li>
      case 'table':
        return (
          <div className="chat-table" key={i}>
            <table>
              <thead>
                <tr>
                  {t.header.map((c, n) => (
                    <th key={n}>{children(c.tokens)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.rows.map((row, n) => (
                  <tr key={n}>
                    {row.map((c, k) => (
                      <td key={k}>{children(c.tokens)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      default:
        return token.raw
    }
  })
}
export default memo(function Markdown({ text }: { text: string }) {
  const nodes = useMemo(() => {
    if (text.length > 80000) return text
    try {
      return render(marked.lexer(text, { gfm: true, breaks: true }))
    } catch {
      return text
    }
  }, [text])
  return <div className="chat-md">{nodes}</div>
})
