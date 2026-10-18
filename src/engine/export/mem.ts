// Verilog $readmemh / $readmemb .mem (FORMAT_SPECS §3C).

import type { ExportContext } from '../types'
import { commentBlock } from './meta'
import { addrHex, toBin, toHex } from './radix'

export interface MemOptions {
  radix: 'hex' | 'bin'
  /** none: plain words; start: single @0 marker; every: `@ADDR WORD` per line. */
  addrMarkers: 'none' | 'start' | 'every'
}

export const MEM_DEFAULTS: MemOptions = { radix: 'hex', addrMarkers: 'none' }

export function renderMem({ ints, cfg }: ExportContext, opts: MemOptions = MEM_DEFAULTS): string {
  const w = cfg.width
  const fmt = opts.radix === 'hex' ? (v: number) => toHex(v, w) : (v: number) => toBin(v, w)
  const reader = opts.radix === 'hex' ? '$readmemh' : '$readmemb'

  const lines = commentBlock(cfg, '//')
  lines.push(`// Load with: ${reader}("lut.mem", rom);`)
  if (opts.addrMarkers === 'start') lines.push(`@${addrHex(0, ints.length)}`)
  for (let i = 0; i < ints.length; i++) {
    const word = fmt(ints[i])
    lines.push(opts.addrMarkers === 'every' ? `@${addrHex(i, ints.length)} ${word}` : word)
  }
  return lines.join('\n') + '\n'
}
