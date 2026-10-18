// Intel / Altera Quartus .mif (FORMAT_SPECS §3B).

import type { ExportContext } from '../types'
import { commentBlock } from './meta'
import { addrHex, toBin, toHex, toSDec, toUDec } from './radix'

export type MifDataRadix = 'HEX' | 'BIN' | 'DEC' | 'UNS'

export interface MifOptions {
  dataRadix: MifDataRadix
}

export const MIF_DEFAULTS: MifOptions = { dataRadix: 'HEX' }

export function renderMif({ ints, cfg }: ExportContext, opts: MifOptions = MIF_DEFAULTS): string {
  const w = cfg.width
  const fmt: Record<MifDataRadix, (v: number) => string> = {
    HEX: (v) => toHex(v, w),
    BIN: (v) => toBin(v, w),
    // Signed decimal is only meaningful for signed tables; unsigned tables print as-is.
    DEC: (v) => toSDec(v),
    UNS: (v) => toUDec(v, w),
  }
  const format = fmt[opts.dataRadix]

  const lines = commentBlock(cfg, '--')
  lines.push(
    `WIDTH=${w};`,
    `DEPTH=${ints.length};`,
    'ADDRESS_RADIX=HEX;',
    `DATA_RADIX=${opts.dataRadix};`,
    '',
    'CONTENT BEGIN',
  )
  for (let i = 0; i < ints.length; i++) {
    lines.push(`    ${addrHex(i, ints.length)} : ${format(ints[i])};`)
  }
  lines.push('END;')
  return lines.join('\n') + '\n'
}
