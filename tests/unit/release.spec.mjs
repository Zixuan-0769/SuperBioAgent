import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempDisposableSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkTag, prepare, releaseInfo } from '../../scripts/release.mjs'

describe('Windows release policy', () => {
  it.each([
    ['0.1.1', 'v0.1.1', 'v0.1.0'],
    ['0.1.10', 'v0.1.10', 'v0.1.9'],
  ])('accepts the next patch %s', (version, tag, previous) => {
    expect(() => checkTag(version, tag, previous)).not.toThrow()
  })

  it.each([
    ['0.1.1', 'v0.1.1', 'v0.1.1'],
    ['0.1.1', 'v0.1.1', 'v0.1.2'],
    ['0.1.3', 'v0.1.3', 'v0.1.1'],
    ['0.1.1', 'v0.1.2', 'v0.1.1'],
    ['0.1.02', 'v0.1.02', 'v0.1.1'],
    ['0.1.2', '0.1.2', 'v0.1.1'],
    ['0.1.2-rc.1', 'v0.1.2-rc.1', 'v0.1.1'],
    ['0.2.0', 'v0.2.0', 'v0.1.1'],
    ['0.1.2', 'v0.1.2', 'invalid'],
  ])('blocks package %s / tag %s / previous %s', (version, tag, previous) => {
    expect(() => checkTag(version, tag, previous)).toThrow()
  })

  it('matches the current desktop metadata', () => {
    const metadata = releaseInfo(resolve('.'))
    expect(metadata.tag).toBe('v' + metadata.version)
    expect(metadata.installer).toBe('SuperBioAgent-' + metadata.version + '-win-x64-setup.exe')
  })

  it('exports only the installer, guide, example, checksums and notes for the tagged version', () => {
    const parent = resolve('test-results')
    mkdirSync(parent, { recursive: true })
    const fixture = mkdtempDisposableSync(join(parent, 'release-test-'))
    try {
      const root = fixture.path
      for (const folder of ['docs', 'tests/fixtures', 'release'])
        mkdirSync(join(root, folder), { recursive: true })
      const put = (path, data) => writeFileSync(join(root, path), data)
      const bundle = join(root, 'dist/windows-x64')
      const read = (file) => readFileSync(join(bundle, file), 'utf8')
      const installer = 'SuperBioAgent-0.1.2-win-x64-setup.exe'
      const guide = 'SuperBioAgent-Quickstart.zh-CN.md'
      const sample = 'rna-lab.sba-model.json'
      put('package.json', JSON.stringify({ version: '0.1.2' }))
      put('docs/' + guide, '# SuperBioAgent v0.1.2 使用指南\n' + installer)
      put('tests/fixtures/' + sample, '{}')
      put('release/' + installer, 'fixture')
      put('release/another-build.exe', 'earlier')
      prepare(root)
      const files = [installer, guide, sample]
      expect(readdirSync(bundle).sort()).toEqual([...files, 'SHA256SUMS.txt', 'release-notes.md'].sort())
      const expected = files.map(
        (file) => createHash('sha256').update(read(file)).digest('hex') + '  ' + file,
      )
      expect(read('SHA256SUMS.txt')).toBe(expected.join('\n') + '\n')
      const notes = read('release-notes.md')
      for (const file of [...files, 'SHA256SUMS.txt']) expect(notes).toContain(file)
      expect(notes).toContain(createHash('sha256').update('fixture').digest('hex'))
      expect(notes).not.toContain('another-build.exe')
      put('dist/windows-x64/unexpected.txt', 'do not publish')
      expect(() => prepare(root)).toThrow('Unexpected entry')
      put('docs/' + guide, '# SuperBioAgent v0.1.1 使用指南\n' + installer)
      expect(() => releaseInfo(root)).toThrow('quickstart')
      put('docs/' + guide, '# SuperBioAgent v0.1.2 使用指南\nwrong-setup.exe')
      expect(() => releaseInfo(root)).toThrow('quickstart')
    } finally {
      fixture.remove()
    }
  })
})
