import { protocol, session, app } from 'electron'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
export const devURL = !app.isPackaged && process.env.ELECTRON_RENDERER_URL
export const homeURL = 'sba://desktop/index.html'
const assets = resolve(__dirname, '../renderer')
const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
}
const policy =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
export function registerAssets() {
  const sess = session.defaultSession
  sess.setPermissionRequestHandler((_wc, _permission, cb) => cb(false))
  sess.setPermissionCheckHandler(() => false)
  if (!devURL)
    sess.webRequest.onBeforeRequest(
      { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*', 'file://*/*'] },
      (_d, cb) => cb({ cancel: true }),
    )

  protocol.handle('sba', async (request) => {
    try {
      const url = new URL(request.url)
      const file = resolve(assets, '.' + decodeURIComponent(url.pathname))
      const type = mime[extname(file)]
      if (request.method !== 'GET' || url.host !== 'desktop' || !file.startsWith(assets + sep) || !type)
        return new Response(null, { status: 403 })
      return new Response(new Uint8Array(await readFile(file)), {
        headers: {
          'Content-Type': type,
          'Content-Security-Policy': policy,
          'X-Content-Type-Options': 'nosniff',
        },
      })
    } catch {
      return new Response(null, { status: 404 })
    }
  })
}
