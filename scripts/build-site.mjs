import { copyFileSync, lstatSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Keep unrelated documents, desktop binaries and local settings out of the public artifact.
const docs = fileURLToPath(new URL('../docs/', import.meta.url))
const output = fileURLToPath(new URL('../dist/site/', import.meta.url))
const files = [
  'index.html',
  'site.css',
  'site.js',
  'site-logo.svg',
  'site-helix.webp',
  'site-night.webp',
  'site-desktop.webp',
  'site-runtime.webp',
  'inter-latin.woff2',
  'THIRD-PARTY-NOTICES.txt',
]
const screenshots = [
  'workbench',
  'models',
  'embedding',
  'workflow',
  'chat',
  'vectors',
  'generation',
  'scoring',
  'mask',
  'contact',
  'fold',
  'cells',
  'dock',
  'benchmark',
]
const assets = new Set([...files, ...screenshots.map((name) => 'screenshots/' + name + '.png')])

// Rebuilding is safe in place. Never delete or silently publish files outside the manifest.
for (const folder of ['', 'screenshots']) {
  const directory = join(output, folder)
  mkdirSync(directory, { recursive: true })
  if (!lstatSync(directory).isDirectory()) throw new Error('Expected a directory at ' + directory)
  for (const item of readdirSync(directory, { withFileTypes: true })) {
    if (!folder && item.isDirectory() && item.name === 'screenshots') continue
    const file = folder ? folder + '/' + item.name : item.name
    if (!item.isFile() || !assets.has(file)) throw new Error('Unexpected entry in dist/site/' + file)
  }
}
for (const file of assets) {
  const source = join(docs, file)
  if (!lstatSync(source).isFile()) throw new Error('Expected a regular file at docs/' + file)
  copyFileSync(source, join(output, file))
}
console.log('Built ' + assets.size + ' static files in dist/site')
