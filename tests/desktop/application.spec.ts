import { test, expect, _electron as electron, type ElectronApplication, type Page } from '@playwright/test'
import { readFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const pages = [
  '序列表征',
  '序列生成',
  '序列评分',
  '掩码预测',
  '接触图预测',
  '蛋白质折叠',
  '单细胞表征',
  '分子对接',
  '性能对比',
]
let app: ElectronApplication
let page: Page
let profile: string
let errors: string[]
let requests: string[]
async function start() {
  const exe = process.env.SBA_TEST_EXE
  const args = [
    '--user-data-dir=' + profile,
    '--sba-background-test',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    '--force-device-scale-factor=1',
    ...(exe ? [] : [resolve('.')]),
  ]
  await mkdir(profile, { recursive: true })
  app = await electron.launch({ args, executablePath: exe || undefined, timeout: 28000 })
  page = await app.firstWindow()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  page.on('request', (r) => {
    if (/^(http|ws|file)/i.test(r.url())) requests.push(r.url())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.context().setOffline(true)
  await expect(page.locator('.home')).toBeVisible()
  expect(await page.evaluate(() => window.location.protocol)).toBe('sba:')
  expect(await page.evaluate(() => typeof (window as unknown as { require?: unknown }).require)).toBe(
    'undefined',
  )
  expect(await app.evaluate(({ app }) => app.getPath('userData'))).toBe(profile)
}
test.beforeEach(async ({}, testInfo) => {
  profile = testInfo.outputPath('profile')
  errors = []
  requests = []
  await start()
})
test.afterEach(async () => {
  await app?.close()
  expect(errors).toEqual([])
  expect(requests).toEqual([])
})
const btn = (name: string) => page.getByRole('button', { name, exact: true })
const nav = (name: string) => page.locator('.sidebar').getByRole('button', { name, exact: true }).click()
const quick = async () => {
  await nav('偏好设置')
  await btn('约 3 秒').click()
  await expect(btn('约 3 秒')).toHaveAttribute('aria-pressed', 'true')
}
const submit = async () => {
  await page.getByRole('button', { name: /运行任务/ }).click()
  await expect(page.locator('.task-heading .status')).toHaveText(/运行中|排队中/)
}
const done = async () => {
  await expect(page.locator('.task-heading .status')).toHaveText('已完成')
  await expect(page.locator('.chart-body')).toBeVisible()
}
test('all nine task outputs and both playback modes render without network', async () => {
  await quick()
  for (const name of pages) {
    await nav(name)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
    await submit()
    if (name === '序列生成') await expect(page.locator('.live-tape b')).not.toBeEmpty()
    await done()
    if (name === '蛋白质折叠') {
      const scene = page.locator('.scene canvas')
      await expect(scene).toBeVisible()
      const pixels = async () => scene.evaluate((c) => (c as HTMLCanvasElement).toDataURL().length)
      const before = await pixels()
      await scene.press('ArrowRight')
      expect(await pixels()).not.toBe(before)
      await btn('放大结果').click()
      await expect(page.locator('.composer')).toBeHidden()
      await btn('缩小结果').click()
    }
    if (name === '单细胞表征') {
      await btn('群体 2').click()
      await expect(page.locator('.chart-body')).toContainText('450 / 600')
    }
    if (name === '接触图预测') {
      await page.locator('.matrix canvas').press('ArrowDown')
      await expect(page.locator('.readout')).toContainText('D2')
    }
    if (name === '分子对接') {
      await btn('姿态 2').click()
      await expect(btn('姿态 2')).toHaveAttribute('aria-pressed', 'true')
    }
  }
  for (const scenario of ['乱序返回', '共享调用取消']) {
    await nav('性能对比')
    await btn('并发回放').click()
    await btn(scenario).click()
    await submit()
    await expect(page.locator('.trace-view')).toBeVisible()
    await done()
    await expect(page.locator('.trace-summary')).toContainText(
      scenario === '乱序返回' ? '已返回 6' : '已取消 3',
    )
    await btn('按终态').click()
    await expect(page.locator('.receipt')).toBeVisible()
  }
  await nav('任务记录')
  await expect(page.locator('.job-row')).toHaveCount(11)
})
test('file import, bad input, keyboard submit, real JSON and CSV writes', async ({}, testInfo) => {
  await quick()
  await nav('序列表征')
  await page.getByLabel('输入序列', { exact: true }).fill('1234')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button', { name: /运行任务/ })).toBeDisabled()
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'demo.fasta', mimeType: 'text/plain', buffer: Buffer.from('>demo\nACDEFG') })
  await expect(page.locator('textarea')).toHaveValue('>demo\nACDEFG')
  await btn('逐位置向量').click()
  await page.keyboard.press('Control+Enter')
  await done()
  await expect(page.locator('.metrics')).toContainText('6 × 64')
  for (const format of ['json', 'csv']) {
    const path = testInfo.outputPath('demo.' + format)
    // Stub only the native picker. The app's IPC handler and disk write run normally.
    await app.evaluate(({ dialog }, path) => {
      Object.defineProperty(dialog, 'showSaveDialog', {
        configurable: true,
        value: async () => ({ canceled: false, filePath: path }),
      })
    }, path)
    await btn('导出').click()
    await btn(format === 'json' ? '完整记录 JSON' : '结果数据 CSV').click()
    await expect.poll(() => existsSync(path)).toBe(true)
    const data = await readFile(path, 'utf8')
    if (format === 'json') {
      expect(JSON.parse(data).simulated).toBe(true)
      expect(JSON.parse(data).result.vectors).toHaveLength(6)
    } else {
      expect(data).toContain('offline-simulation')
      expect(data.split('\n')).toHaveLength(7)
    }
  }
})
test('background work, cancel, fail once, retry, and clear only ended jobs', async () => {
  await nav('偏好设置')
  await btn('约 16 秒').click()
  // Submit together so a slow display cannot consume the simulated time budget between clicks.
  await page.evaluate(() =>
    Promise.all(
      ['1UBQ', '1EMA', '1UBQ'].map((pdb) =>
        window.superBio.submit({
          kind: 'fold',
          model: 'ESMFold',
          pdb: pdb as '1UBQ' | '1EMA',
          style: 'ribbon',
        }),
      ),
    ),
  )
  await nav('任务记录')
  await expect(page.locator('.status.running')).toHaveCount(2)
  await expect(page.locator('.status.pending')).toHaveCount(1)
  const ids = await page
    .locator('.job-row')
    .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-job-id')!))
  const cancel = async (id: string) => {
    const row = page.locator('[data-job-id="' + id + '"]')
    await row.getByRole('button', { name: '取消任务' }).click()
    await expect(row.locator('.status.canceled')).toBeVisible()
  }
  await cancel(ids[2])
  await expect(page.locator('.status.canceled')).toHaveCount(1)
  await expect(page.locator('.status.running')).toHaveCount(2)
  await btn('清空记录').click()
  await page.getByRole('dialog').getByRole('button', { name: '清空记录', exact: true }).click()
  await expect(page.locator('.job-row')).toHaveCount(2)
  await cancel(ids[0])
  await cancel(ids[1])
  await quick()
  await page.getByRole('switch', { name: '模拟一次失败' }).click()
  await nav('序列表征')
  await submit()
  await expect(page.getByText('任务失败', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /重试任务/ }).click()
  await done()
})
test('search, all themes, collapsed navigation, model catalog and small screens', async () => {
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(940, 640))
  for (const [name, theme] of Object.entries({ 深空: 'dark', 薄荷: 'mint', 鸢尾: 'iris', 晴空: 'light' })) {
    await btn('切换主题').click()
    await btn(name).click()
    await expect(page.locator('.app')).toHaveAttribute('data-theme', theme)
  }
  for (const title of pages) {
    await nav(title)
    const ok = await page.locator('main').evaluate((m) => {
      const button = m.querySelector('.compose-actions button')!.getBoundingClientRect()
      return button.bottom <= innerHeight && button.top > 0 && m.scrollWidth <= m.clientWidth + 1
    })
    expect(ok, title).toBe(true)
  }
  await btn('收起侧边栏').click()
  await expect(btn('展开侧边栏')).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByRole('dialog').getByRole('textbox').fill('RNA-FM')
  await page.keyboard.press('Enter')
  await btn('查看 RNA-FM').click()
  await expect(page.getByRole('dialog')).toContainText('声明用例已验收')
  await page.getByRole('dialog').getByRole('button', { name: '序列表征' }).click()
  await expect(page.getByLabel('演示模型')).toHaveValue('RNA-FM')
  await nav('演示指南')
  await btn('打开文本示例').click()
  await expect(page.getByLabel('演示模型')).toHaveValue('ScientistTextEncoder')
})
test('interrupted task and settings survive restart, opt-out purges local history', async () => {
  await quick()
  await nav('工作台')
  await btn('下一个示例').click()
  await btn('运行示例').click()
  await done()
  await nav('单细胞表征')
  await submit()
  await app.close()
  await start()
  await nav('任务记录')
  await expect(page.locator('.status.interrupted')).toHaveCount(1)
  await expect(page.locator('.status.done')).toHaveCount(1)
  await page.locator('.job-open').last().click()
  await done()
  await nav('偏好设置')
  await expect(btn('约 3 秒')).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('switch', { name: '本地历史记录' }).click()
  await btn('关闭并清除').click()
  await expect(page.getByRole('switch', { name: '本地历史记录' })).toHaveAttribute('aria-checked', 'false')
  await app.close()
  await start()
  await nav('任务记录')
  await expect(page.locator('.job-row')).toHaveCount(0)
})

test('presentation key, immediate cancel and data-independent retry', async () => {
  // Use native events because CDP keyboard input skips Electron's before-input-event.
  const pressF11 = () =>
    app.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows()[0]
      win.setSkipTaskbar(true)
      win.setOpacity(0)
      win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'F11' })
      win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'F11' })
    })
  await pressF11()
  await expect
    .poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen()))
    .toBe(true)
  await pressF11()
  await expect
    .poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen()))
    .toBe(false)
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].hide())
  await btn('运行示例').click()
  await expect(page.locator('.progress-box')).toBeVisible()
  await btn('取消任务').click()
  await expect(page.locator('.status.canceled')).toBeVisible()
  await expect.poll(() => page.evaluate(async () => (await window.superBio.read()).jobs.length)).toBe(1)
  await btn('编辑并新建').click()
  await expect(page.locator('.composer fieldset')).toBeEnabled()
  await expect(page.locator('.scene')).toHaveCount(0)
})
