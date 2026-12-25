import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const guide = 'SuperBioAgent-Quickstart.zh-CN.md'
const example = 'rna-lab.sba-model.json'

// v0.2.0 and later require a separately approved change to the release policy.
export function patchNumber(tag) {
  const match = /^v0\.1\.(0|[1-9]\d*)$/.exec(tag)
  if (!match || !Number.isSafeInteger(Number(match[1]))) {
    throw new Error('Only canonical v0.1.x release tags are allowed')
  }
  return Number(match[1])
}

export function checkTag(version, tag, previous) {
  const patch = patchNumber(tag)
  if (tag !== 'v' + version) throw new Error('Tag must match package.json')
  if (patch !== patchNumber(previous) + 1) throw new Error('Expected the next patch after ' + previous)
}

export function releaseInfo(base) {
  const read = (file) => readFileSync(join(base, file), 'utf8').replaceAll('\r\n', '\n')
  const { version } = JSON.parse(read('package.json'))
  const tag = 'v' + version
  patchNumber(tag)
  const installer = 'SuperBioAgent-' + version + '-win-x64-setup.exe'
  const quickstart = read('docs/' + guide)
  if (!quickstart.startsWith('# SuperBioAgent ' + tag + ' ') || !quickstart.includes(installer)) {
    throw new Error('Update the version and installer name in the quickstart guide')
  }
  const section = read('CHANGELOG.md').split(/^## /m)[1]
  const heading = section?.split('\n')[0]
  const changes = section?.slice(heading.length).trim()
  if (!changes || (heading !== tag && !heading.startsWith('[' + tag + ']('))) {
    throw new Error('The first CHANGELOG.md entry must document ' + tag)
  }
  return { version, tag, installer, changes }
}

export function prepare(base) {
  const { installer, changes } = releaseInfo(base)
  const output = join(base, 'dist', 'windows-x64')
  const files = [
    ['release', installer],
    ['docs', guide],
    ['tests/fixtures', example],
  ]
  const expected = new Set([...files.map(([, name]) => name), 'SHA256SUMS.txt', 'release-notes.md'])
  mkdirSync(output, { recursive: true })
  for (const entry of readdirSync(output, { withFileTypes: true })) {
    if (!entry.isFile() || !expected.has(entry.name))
      throw new Error('Unexpected entry in bundle: ' + entry.name)
  }
  const checksums = files.map(([directory, name]) => {
    const target = join(output, name)
    copyFileSync(join(base, directory, name), target)
    const contents = readFileSync(target)
    if (!contents.length) throw new Error('Empty release file: ' + name)
    const digest = createHash('sha256').update(contents).digest('hex')
    return digest + '  ' + name
  })
  writeFileSync(join(output, 'SHA256SUMS.txt'), checksums.join('\n') + '\n')
  const hash = checksums[0].split(' ')[0]
  const notes = [
    '## Windows x64',
    '在下方 Assets 下载 **' + installer + '**。升级前请先退出正在运行的旧版。',
    '安装包 SHA-256 为 `' + hash + '`。各附件的校验值见 `SHA256SUMS.txt`。',
    '使用指南见 `' + guide + '`，模型描述示例见 `' + example + '`。',
    changes,
  ]
  writeFileSync(join(output, 'release-notes.md'), notes.join('\n\n') + '\n')
}

if (import.meta.main) {
  const [, , command, ...args] = process.argv
  if (command === 'check' && (args.length === 0 || args.length === 2)) {
    const { version, tag } = releaseInfo(root)
    if (args.length === 2) checkTag(version, args[0], args[1])
    console.log('Checked metadata for ' + tag)
  } else if (command === 'prepare' && args.length === 0) {
    prepare(root)
    console.log('Prepared the verified asset list in dist/windows-x64')
  } else {
    throw new Error('Usage: node scripts/release.mjs check [tag previous-tag] | prepare')
  }
}
