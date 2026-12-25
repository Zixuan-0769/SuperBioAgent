import {
  appendFileSync,
  copyFileSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import site from '../docs/site-preview.js'
import { latestRelease, renderRelease, verifyRelease } from './site-release.mjs'

const [mode, ...extra] = process.argv.slice(2)
if (extra.length || (mode && mode !== '--release')) throw new Error('Usage: build-site.mjs [--release]')
// Production has no sample-data fallback. Complete verification before touching existing output.
const release =
  mode === '--release'
    ? await verifyRelease(await latestRelease(process.env.GH_TOKEN), process.env.EXPECTED_TAG)
    : site.preview
const json = JSON.stringify(release)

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
  if (file === 'index.html') {
    writeFileSync(join(output, file), renderRelease(readFileSync(source, 'utf8'), release))
  } else {
    copyFileSync(source, join(output, file))
  }
}
// Keep the independent test expectation outside the public artifact.
writeFileSync(new URL('../dist/site-release.json', import.meta.url), json + '\n')
if (mode === '--release' && process.env.GITHUB_OUTPUT)
  appendFileSync(process.env.GITHUB_OUTPUT, 'release=' + json + '\n')
console.log(
  'Built ' +
    assets.size +
    ' static files in dist/site for ' +
    release.tag +
    (mode ? ' (verified)' : ' (preview)'),
)
