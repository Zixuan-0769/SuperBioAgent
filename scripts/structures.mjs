// Offline reference views only. Keep the PDB C-alpha trace, author residue IDs and secondary structure labels.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const models = {}
for (const code of ['1UBQ', '1EMA']) {
  const lines = readFileSync(join(process.argv[2], code.toLowerCase() + '.pdb'), 'utf8').split(/\r?\n/)
  const segments = lines.flatMap((l) => {
    if (l.startsWith('HELIX ') && l[19] === 'A') return [['H', +l.slice(21, 25), +l.slice(33, 37)]]
    if (l.startsWith('SHEET ') && l[21] === 'A') return [['E', +l.slice(22, 26), +l.slice(33, 37)]]
    return []
  })
  const trace = lines
    .filter(
      (l) =>
        /^(ATOM  |HETATM)/.test(l) &&
        l[21] === 'A' &&
        l.slice(12, 16).trim() === 'CA' &&
        ' A'.includes(l[16]),
    )
    .map((l) => {
      const id = +l.slice(22, 26)
      const segment = segments.find(([, start, end]) => id >= start && id <= end)
      return {
        id,
        residue: l.slice(17, 20),
        type: segment?.[0] ?? 'C',
        xyz: [+l.slice(30, 38), +l.slice(38, 46), +l.slice(46, 54)],
      }
    })
  assert.equal(trace.length, code === '1UBQ' ? 76 : 225)
  assert.equal(new Set(trace.map((r) => r.id)).size, trace.length)
  assert.ok(trace.every((r) => r.xyz.every(Number.isFinite)))
  models[code] = trace
}
writeFileSync('src/renderer/src/tasks/fold/structures.json', JSON.stringify(models) + '\n')
