import { createServer } from 'node:http'
export async function loopback(secret: string) {
  type Body = {
    model: string
    messages: Array<{ role: string; content: string }>
    stream: boolean
    temperature?: number
    max_tokens?: number
  }
  const calls: Array<{ url?: string; method?: string; authenticated: boolean; body: Body }> = []
  let mode: 'reply' | 'hold' | 'error' = 'reply'
  const send = (text: string) =>
    'data: ' + JSON.stringify({ choices: [{ delta: { content: text } }] }) + '\r\n\r\n'
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = []
    for await (const part of req) chunks.push(part)
    const body: Body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    calls.push({
      url: req.url,
      method: req.method,
      authenticated: req.headers.authorization === 'Bearer ' + secret,
      body,
    })
    if (mode === 'error') {
      res.writeHead(401)
      res.end('do-not-display')
      return
    }
    if (!body.stream) {
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ choices: [{ message: { content: 'OK' } }] }))
      return
    }
    res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8' })
    res.write(send('**接收成功**\n\n'))
    if (mode !== 'hold') {
      res.write(send('```js\nconst n = 2\n```\n\n'))
      res.write(
        send('![remote](https://example.invalid/image.png)\n\n<img src="https://example.invalid/never">'),
      )
      res.end('data: [DONE]\r\n\r\n')
    }
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('no loopback listener')
  return {
    calls,
    baseURL: 'http://127.0.0.1:' + address.port + '/v1',
    respond: (next: typeof mode | 'hold' | 'error') => {
      mode = next
    },
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve())
        server.closeAllConnections()
      }),
  }
}
