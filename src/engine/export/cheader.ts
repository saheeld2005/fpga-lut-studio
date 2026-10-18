// Embedded C/C++ header (FORMAT_SPECS §3E).

import type { ExportContext, LutConfig } from '../types'
import { commentBlock } from './meta'
import { toHex } from './radix'
import { sanitizeIdentifier } from './verilog'

export interface CHeaderOptions {
  arrayName: string
  radix: 'dec' | 'hex'
  /** Place the table in AVR flash via PROGMEM (no-op macro on other targets). */
  progmem: boolean
  /** Add __attribute__((aligned(4))). */
  aligned: boolean
  valuesPerLine: number
}

export const CHEADER_DEFAULTS: CHeaderOptions = {
  arrayName: 'lut_table',
  radix: 'dec',
  progmem: false,
  aligned: false,
  valuesPerLine: 8,
}

/** Smallest stdint type holding `width` bits with the configured signedness. */
export function cType(cfg: Pick<LutConfig, 'width' | 'signedness'>): { name: string; bits: number } {
  const bits = cfg.width <= 8 ? 8 : cfg.width <= 16 ? 16 : 32
  return { name: `${cfg.signedness === 'signed' ? '' : 'u'}int${bits}_t`, bits }
}

/** One C literal. INT32_MIN cannot be written as a plain literal, so it is spelled as an expression. */
export function cLiteral(code: number, type: { name: string; bits: number }, radix: 'dec' | 'hex'): string {
  const signed = !type.name.startsWith('u')
  if (radix === 'hex') {
    // Mask to the C type width (not B) so sign extension survives the cast.
    const lit = `0x${toHex(code, type.bits)}`
    if (signed) return `(${type.name})${lit}${type.bits === 32 ? 'u' : ''}`
    return type.bits === 32 ? `${lit}u` : lit
  }
  if (signed && type.bits === 32 && code === -2147483648) return '(-2147483647 - 1)'
  if (!signed && type.bits === 32) return `${code}u`
  return String(code)
}

export function renderCHeader(
  { ints, cfg }: ExportContext,
  opts: CHeaderOptions = CHEADER_DEFAULTS,
): string {
  const name = sanitizeIdentifier(opts.arrayName, 'lut_table')
  const macro = name.toUpperCase()
  const type = cType(cfg)
  const perLine = Math.max(1, Math.floor(opts.valuesPerLine))

  const lines = ['/*', ...commentBlock(cfg, ' *'), ' */', '#pragma once', '', '#include <stdint.h>']
  if (opts.progmem) {
    lines.push('#if defined(__AVR__)', '#include <avr/pgmspace.h>', '#else', '#ifndef PROGMEM',
      '#define PROGMEM', '#endif', '#endif')
  }
  lines.push(
    '',
    `#define ${macro}_DEPTH ${ints.length}u`,
    `#define ${macro}_WIDTH ${cfg.width}u`,
    `#define ${macro}_FRAC_BITS ${cfg.fracBits}u`,
    '',
  )

  const qualifiers = [opts.aligned ? '__attribute__((aligned(4)))' : '', opts.progmem ? 'PROGMEM' : '']
    .filter(Boolean)
    .join(' ')
  lines.push(`static const ${type.name} ${name}[${macro}_DEPTH]${qualifiers ? ' ' + qualifiers : ''} = {`)

  for (let i = 0; i < ints.length; i += perLine) {
    const chunk: string[] = []
    for (let j = i; j < Math.min(i + perLine, ints.length); j++) {
      chunk.push(cLiteral(ints[j], type, opts.radix))
    }
    const isLast = i + perLine >= ints.length
    lines.push(`    ${chunk.join(', ')}${isLast ? '' : ','}`)
  }
  lines.push('};')
  return lines.join('\n') + '\n'
}
