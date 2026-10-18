// Xilinx Vivado / ISE .coe (FORMAT_SPECS §3A).

import type { ExportContext } from '../types'
import { commentBlock } from './meta'
import { toBin, toHex, toUDec } from './radix'

export interface CoeOptions {
  radix: 2 | 10 | 16
}

export const COE_DEFAULTS: CoeOptions = { radix: 16 }

export function renderCoe({ ints, cfg }: ExportContext, opts: CoeOptions = COE_DEFAULTS): string {
  const fmt =
    opts.radix === 16 ? (v: number) => toHex(v, cfg.width)
    : opts.radix === 2 ? (v: number) => toBin(v, cfg.width)
    : (v: number) => toUDec(v, cfg.width)

  const lines = commentBlock(cfg, ';')
  lines.push(`memory_initialization_radix=${opts.radix};`)
  lines.push('memory_initialization_vector=')
  const last = ints.length - 1
  for (let i = 0; i <= last; i++) {
    lines.push(fmt(ints[i]) + (i === last ? ';' : ','))
  }
  return lines.join('\n') + '\n'
}
