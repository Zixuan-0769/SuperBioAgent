import { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, protocol, screen, session } from 'electron'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'
import { z } from 'zod'
import { events } from '../shared/events'
import type { Theme } from '../shared/contracts'
import { Queue } from './queue'
import { serialize } from './export'

app.setName('SuperBioAgent')
app.setAppUserModelId('org.intellistream.superbioagent')
protocol.registerSchemesAsPrivileged([
  { scheme: 'sba', privileges: { standard: true, secure: true, supportFetchAPI: true } },
])
app.commandLine.appendSwitch('disable-background-networking')
const devURL = !app.isPackaged && process.env.ELECTRON_RENDERER_URL
const homeURL = 'sba://desktop/index.html'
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
function registerAssets() {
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

let win: BrowserWindow | null = null
let queue: Queue
function appearance(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && nativeTheme.shouldUseDarkColors)
  return { color: '#00000000', symbolColor: dark ? '#eef1f6' : '#282a31', height: 52 }
}
function start() {
  const filename = join(app.getPath('userData'), 'workspace-v1.json')
  let lastTheme: Theme | undefined
  queue = new Queue(
    app.getVersion(),
    (state) => {
      if (!win || win.isDestroyed()) return
      if (lastTheme !== state.settings.theme) {
        lastTheme = state.settings.theme
        win.setTitleBarOverlay(appearance(lastTheme))
      }
      win.webContents.send(events.changed, state)
    },
    (data) => {
      const tmp = filename + '.tmp'
      writeFileSync(tmp, JSON.stringify(data), { encoding: 'utf8', flush: true })
      renameSync(tmp, filename)
    },
  )
  if (existsSync(filename)) {
    try {
      queue.restore(JSON.parse(readFileSync(filename, 'utf8')))
    } catch {
      queue.restore({})
    }
  }
  registerAssets()
  const sess = session.defaultSession
  sess.setPermissionRequestHandler((_wc, _permission, cb) => cb(false))
  sess.setPermissionCheckHandler(() => false)
  if (!devURL)
    sess.webRequest.onBeforeRequest(
      { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*', 'file://*/*'] },
      (_d, cb) => cb({ cancel: true }),
    )
  Menu.setApplicationMenu(null)
  const background = app.commandLine.hasSwitch('sba-background-test')
  const area = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea
  const minWidth = Math.min(940, area.width)
  const minHeight = Math.min(640, area.height)
  const width = Math.min(1340, Math.max(minWidth, area.width - 36))
  const height = Math.min(886, Math.max(minHeight, area.height - 40))
  const window = new BrowserWindow({
    width,
    height,
    minWidth,
    minHeight,
    show: false,
    x: Math.round(area.x + (area.width - width) / 2),
    y: Math.round(area.y + (area.height - height) / 2),
    title: 'SuperBioAgent',
    backgroundColor: '#f6f7fa',
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: appearance(queue.snapshot().settings.theme),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      devTools: !app.isPackaged,
      webSecurity: true,
      backgroundThrottling: !background,
      spellcheck: false,
    },
  })
  win = window
  window.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11' && !input.isAutoRepeat) {
      event.preventDefault()
      window.setFullScreen(!window.isFullScreen())
    }
  })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  window.webContents.on('will-attach-webview', (event) => event.preventDefault())
  const handle = (channel: string, listener: (...args: unknown[]) => unknown) => {
    ipcMain.handle(channel, (event, ...args) => {
      const frame = event.senderFrame
      if (
        !frame ||
        event.sender !== window.webContents ||
        frame !== window.webContents.mainFrame ||
        (devURL ? new URL(frame.url).origin !== new URL(devURL).origin : frame.url !== homeURL)
      ) {
        throw new Error('无法识别请求来源')
      }
      return listener(...args)
    })
  }
  const id = z.uuid()
  handle(events.read, () => queue.snapshot())
  handle(events.submit, (request) => queue.submit(request))
  handle(events.cancel, (value) => queue.cancel(id.parse(value)))
  handle(events.remove, (value) => queue.remove(id.parse(value)))
  handle(events.clear, () => queue.clear())
  handle(events.result, (value) => queue.result(id.parse(value)))
  handle(events.configure, (patch) => queue.configure(patch))
  handle(events.simulateFailure, (v) => queue.simulateFailure(v))
  handle(events.save, async (value, f) => {
    const job = queue.find(id.parse(value))
    const format = z.enum(['json', 'csv']).parse(f)
    const result = queue.result(job.id)
    const filename = 'SuperBioAgent-demo-' + job.request.kind + '-' + job.id.slice(0, 8) + '.' + format
    const choice = await dialog.showSaveDialog(window, {
      title: '导出离线演示结果',
      defaultPath: filename,
      filters: [{ name: format.toUpperCase(), extensions: [format] }],
    })
    if (choice.canceled || !choice.filePath) return false
    await writeFile(choice.filePath, serialize(job, result, format), 'utf8')
    return true
  })
  nativeTheme.on('updated', () => {
    if (win && !win.isDestroyed()) win.setTitleBarOverlay(appearance(queue.snapshot().settings.theme))
  })
  window.once('ready-to-show', () => {
    if (!background) window.show()
  })
  window.on('closed', () => {
    win = null
    queue.close()
  })
  void window.loadURL(devURL || homeURL)
}
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore()
      win.show()
      win.focus()
    }
  })
  app.whenReady().then(start)
  app.on('window-all-closed', () => app.quit())
}
