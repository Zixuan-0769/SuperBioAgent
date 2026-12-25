import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const list = [
  'marked',
  'highlight.js',
  'react',
  'react-dom',
  'scheduler',
  'zod',
  'lucide-react',
  'three',
  '@fontsource-variable/inter',
  '@fontsource-variable/noto-sans-sc',
  'electron',
]
const notices = list.map((name) => {
  const root = join('node_modules', name)
  const { version, license } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  return [
    name + ' ' + version + ' (' + license + ')',
    readFileSync(join(root, 'LICENSE'), 'utf8').trim(),
  ].join('\n\n')
})
const intro = [
  'SuperBioAgent | Third-party notices',
  'Chromium and Electron license files also ship alongside the application.',
  'Reference coordinates from the Protein Data Bank (CC0), www.rcsb.org.',
  '1UBQ — Vijay-Kumar, S., Bugg, C.E., Cook, W.J. https://doi.org/10.2210/pdb1UBQ/pdb',
  '1EMA — Ormo, M. et al. https://doi.org/10.2210/pdb1EMA/pdb',
  'The illustrations and simulated outputs should not be confused with experimental or predicted structures.',
]
writeFileSync(
  'docs/THIRD-PARTY-NOTICES.txt',
  [intro.join('\n'), ...notices].join('\n\n' + '-'.repeat(66) + '\n\n') + '\n',
)
