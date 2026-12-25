import { domain, modelOptions, type Request, type Task, type InputFor } from '../contracts/tasks'

const sequences = {
  蛋白质: ['MDKQTVKELAGSTVDALEKAIGKPLVEEATGQLKDATKSVLGG', 'MKGGELQTAEKVPDLTAGDEVVLAKSTGEKVADQLG'],
  DNA: ['ACGTGATCTAGCGTACCTGATCGATCGGTAGCATCGTAACGCTT', 'TCGAGCATGGTACCTATGACCTGTAGCTAATCGCTC'],
  RNA: ['ACGUCUAUGGACUAGUCUGCAUUGGCUAUGCAACUG', 'AUCGUAUCGGACGUGAUUACGCAUCGUAUACU'],
  文本: ['Hello, Scientist-vLLM!', '统一推理运行时的普通文本示例'],
}
export function sample(model: string, alternate = false) {
  return sequences[domain(model)][alternate ? 1 : 0]
}

const templates: { [K in Task]: InputFor<K> } = {
  embedding: { kind: 'embedding', model: 'RNA-FM', input: sample('RNA-FM'), pooling: 'mean' },
  generation: { kind: 'generation', model: 'ProGen2', sample: 'A', length: 24 },
  scoring: {
    kind: 'scoring',
    model: 'ProGen2',
    input: sample('ProGen2'),
    comparison: sample('ProGen2', true),
  },
  mask: { kind: 'mask', model: 'ESM-2', input: sample('ESM-2'), position: 12, top: 4 },
  contact: { kind: 'contact', model: 'ESM-2', input: sample('ESM-2') },
  fold: { kind: 'fold', model: 'ESMFold', pdb: '1UBQ', style: 'ribbon' },
  cell: { kind: 'cell', model: 'scGPT', dataset: 'islands', size: 600 },
  dock: { kind: 'dock', model: 'DynamicBind', scene: 'a', count: 3 },
  benchmark: { kind: 'benchmark', model: 'ESM-2', batch: 8, requests: 64 },
}
export function preset(kind: Task, model?: string): Request {
  const base = { ...templates[kind] }
  if (!model || !(modelOptions[kind] as readonly string[]).includes(model)) return base
  const result = { ...base, model } as Request
  if ('input' in result) result.input = sample(model)
  if (result.kind === 'scoring') result.comparison = sample(model, true)
  return result
}

export const structures = { '1UBQ': '泛素', '1EMA': '绿色荧光蛋白' }
export const datasets = { islands: '四个细胞群', arc: '弧形分布', paired: '双样本对照' }
export const scenes = { a: '球状口袋', b: '开放沟槽' }
export const prefixes = { A: '◈ ● ◆', B: '▲ ◈ ●', C: '◆ ▲ ◈' }
