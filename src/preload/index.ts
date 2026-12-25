import { contextBridge, ipcRenderer } from 'electron'
import { events } from '../shared/events'
import type { TaskService, Workspace } from '../shared/contracts'

const service: TaskService = {
  read: () => ipcRenderer.invoke(events.read),
  submit: (request) => ipcRenderer.invoke(events.submit, request),
  cancel: (id) => ipcRenderer.invoke(events.cancel, id),
  remove: (id) => ipcRenderer.invoke(events.remove, id),
  clear: () => ipcRenderer.invoke(events.clear),
  result: (id) => ipcRenderer.invoke(events.result, id),
  save: (id, format) => ipcRenderer.invoke(events.save, id, format),
  configure: (patch) => ipcRenderer.invoke(events.configure, patch),
  simulateFailure: (value) => ipcRenderer.invoke(events.simulateFailure, value),
  subscribe(callback) {
    const listener = (_: Electron.IpcRendererEvent, state: Workspace) => callback(state)
    ipcRenderer.on(events.changed, listener)
    return () => ipcRenderer.removeListener(events.changed, listener)
  },
}
contextBridge.exposeInMainWorld('superBio', service)
