import { clipboard, dialog, ipcMain, shell, type BrowserWindow } from 'electron'
import { writeFile } from 'node:fs/promises'
import { z } from 'zod'
import { serialize } from '../services/export'
import { events } from '../../shared/contracts/events'
import { githubPages } from '../../shared/contracts/desktop'
import { tasks } from '../../shared/contracts/tasks'
import { profiles } from '../../shared/models/manifest'
import type { Queue } from '../services/queue'
import type { ModelStore } from '../services/models'
import type { ChatService } from '../services/chat'

export function connect(
  window: BrowserWindow,
  homeURL: string,
  devURL: string | false | undefined,
  queue: Queue,
  models: ModelStore,
  chat: ChatService,
) {
  const handle = (channel: string, listener: (...args: unknown[]) => unknown) => {
    ipcMain.handle(channel, (event, ...args) => {
      const frame = event.senderFrame
      if (
        !frame ||
        event.sender !== window.webContents ||
        frame !== window.webContents.mainFrame ||
        (devURL ? new URL(frame.url).origin !== new URL(devURL).origin : frame.url !== homeURL)
      )
        throw new Error('无法识别请求来源')
      return listener(...args)
    })
  }
  const id = z.uuid()
  const task = z.enum(tasks)
  handle(events.read, () => queue.snapshot())
  handle(events.submit, async (value) => queue.submit(await models.prepare(value)))
  handle(events.cancel, (v) => queue.cancel(id.parse(v)))
  handle(events.remove, (v) => queue.remove(id.parse(v)))
  handle(events.clear, () => queue.clear())
  handle(events.result, (v) => queue.result(id.parse(v)))
  handle(events.configure, (patch) => queue.configure(patch))
  handle(events.simulateFailure, (v) => queue.simulateFailure(v))
  handle(events.save, async (value, f) => {
    const job = queue.find(id.parse(value))
    const format = z.enum(['json', 'csv']).parse(f)
    const result = queue.result(job.id)
    const filename = 'SuperBioAgent-' + job.request.kind + '-' + job.id.slice(0, 8) + '.' + format
    const choice = await dialog.showSaveDialog(window, {
      title: '导出分析结果',
      defaultPath: filename,
      filters: [{ name: format.toUpperCase(), extensions: [format] }],
    })
    if (choice.canceled || !choice.filePath) return false
    await writeFile(choice.filePath, serialize(job, result, format), 'utf8')
    return true
  })
  handle(events.models, () => models.list())
  handle(events.modelOpen, async (value) => {
    const kind = task.optional().parse(value)
    const options = await dialog.showOpenDialog(window, {
      title: '打开模型文件',
      properties: ['openFile'],
      filters: [
        { name: '模型描述与权重文件', extensions: ['json', 'safetensors', 'onnx', 'pt', 'pth', 'bin'] },
        { name: '模型描述文件', extensions: ['json'] },
      ],
    })
    if (options.canceled || !options.filePaths[0]) return { type: 'cancel' }
    return models.importFile(options.filePaths[0], kind)
  })
  handle(events.modelDrop, (path, kind) =>
    models.importFile(z.string().max(32767).parse(path), task.optional().parse(kind)),
  )
  handle(events.modelRegister, (token, profile) =>
    models.register(id.parse(token), z.enum(profiles).parse(profile)),
  )
  handle(events.modelSelect, (kind, key) => models.select(task.parse(kind), z.string().max(120).parse(key)))
  handle(events.modelForget, (key) => models.forget(id.parse(key)))
  handle(events.copyText, (v) => clipboard.writeText(z.string().max(128000).parse(v)))
  handle(events.github, (page) =>
    shell.openExternal('https://github.com/' + z.enum(githubPages).parse(page)),
  )
  handle(events.chatRead, () => chat.read())
  handle(events.chatSave, (data) => chat.save(data))
  handle(events.chatTest, (data) => chat.test(data))
  handle(events.chatRemove, (value) => chat.remove(id.parse(value)))
  handle(events.chatSelect, (value) => chat.select(id.parse(value)))
  handle(events.chatSend, (value) => chat.send(value))
  handle(events.chatStop, (value) => chat.stop(id.parse(value)))
  handle(events.chatClear, (value) => chat.clear(id.optional().parse(value)))
  handle(events.chatRemember, (value) => chat.remember(z.boolean().parse(value)))
}
