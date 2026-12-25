import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'

export function readJson(file: string): unknown {
  if (!existsSync(file)) return undefined
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}
// Synchronous replacement keeps small, private snapshots ordered across IPC calls.
export function writeJson(file: string, value: unknown) {
  const tmp = file + '.tmp'
  writeFileSync(tmp, JSON.stringify(value), { encoding: 'utf8', flush: true })
  renameSync(tmp, file)
}
