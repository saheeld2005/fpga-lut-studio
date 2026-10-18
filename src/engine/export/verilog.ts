// Synthesizable Verilog ROM module (FORMAT_SPECS §3D).
//   bram — always @(posedge clk) + case(addr): infers FPGA Block RAM (registered output).
//   lut  — always @(*) + case(addr): combinational distributed-LUT ROM.

import type { ExportContext } from '../types'
import { commentBlock } from './meta'
import { addrBits, toHex } from './radix'

export interface VerilogOptions {
  template: 'bram' | 'lut'
  moduleName: string
}

export const VERILOG_DEFAULTS: VerilogOptions = { template: 'bram', moduleName: 'lut_rom' }

const RESERVED = new Set([
  'module', 'endmodule', 'input', 'output', 'wire', 'reg', 'always', 'begin', 'end', 'case',
  'endcase', 'default', 'if', 'else', 'assign', 'initial', 'signed', 'integer', 'parameter',
])

/** Coerce to a legal Verilog identifier: [A-Za-z_][A-Za-z0-9_$]*, not a keyword. */
export function sanitizeIdentifier(name: string, fallback = 'lut_rom'): string {
  let id = name.trim().replace(/[^A-Za-z0-9_]/g, '_')
  if (id === '') return fallback
  if (!/^[A-Za-z_]/.test(id)) id = `_${id}`
  if (RESERVED.has(id)) id = `${id}_rom`
  return id
}

export function renderVerilog(
  { ints, cfg }: ExportContext,
  opts: VerilogOptions = VERILOG_DEFAULTS,
): string {
  const name = sanitizeIdentifier(opts.moduleName)
  const w = cfg.width
  const aw = addrBits(ints.length)
  const sync = opts.template === 'bram'
  const assign = sync ? '<=' : '='
  const signed = cfg.signedness === 'signed' ? 'signed ' : ''
  const addrPad = Math.ceil(aw / 4)
  const pad = '            '

  const lines = commentBlock(cfg, '//')
  lines.push(
    sync
      ? '// Template: synchronous Block RAM inference (registered output, 1-cycle latency)'
      : '// Template: combinational distributed LUT ROM',
    '',
    `module ${name} (`,
  )
  if (sync) lines.push('    input  wire clk,')
  lines.push(
    `    input  wire [${aw - 1}:0] addr,`,
    `    output reg  ${signed}[${w - 1}:0] data`,
    ');',
    '',
    sync ? '    always @(posedge clk) begin' : '    always @(*) begin',
    '        case (addr)',
  )
  for (let i = 0; i < ints.length; i++) {
    const a = i.toString(16).toUpperCase().padStart(addrPad, '0')
    lines.push(`${pad}${aw}'h${a}: data ${assign} ${w}'h${toHex(ints[i], w)};`)
  }
  lines.push(
    `${pad}default: data ${assign} ${w}'h${toHex(0, w)};`,
    '        endcase',
    '    end',
    '',
    'endmodule',
  )
  return lines.join('\n') + '\n'
}
