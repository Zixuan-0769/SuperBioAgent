import type { InputFor } from '../contracts/tasks'
export function symbolTape(req: InputFor<'generation'>) {
  const tapes = ['●◆◈▲◆▲◈●▲●◆◈▲◈◆●', '◆●▲◈▲◈●◆●◆▲◈◆▲◈●', '◈▲◆◆●◈▲●◆◈▲◆●◈●▲']
  const tape =
    tapes[(['ProGen2', 'GenomeOcean', 'HyenaDNA'].indexOf(req.model) + 'ABC'.indexOf(req.sample)) % 3]
  return tape.repeat(3).slice(0, req.length)
}
