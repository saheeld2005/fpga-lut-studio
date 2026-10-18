// Exporter registry — the UI renders one tab per entry. Adding a format = one file + one entry.

import type { ExportContext } from '../types'
import { CHEADER_DEFAULTS, renderCHeader, type CHeaderOptions } from './cheader'
import { COE_DEFAULTS, renderCoe, type CoeOptions } from './coe'
import { MEM_DEFAULTS, renderMem, type MemOptions } from './mem'
import { MIF_DEFAULTS, renderMif, type MifOptions } from './mif'
import { VERILOG_DEFAULTS, renderVerilog, type VerilogOptions } from './verilog'

export interface ExportOptionsMap {
  coe: CoeOptions
  mif: MifOptions
  mem: MemOptions
  verilog: VerilogOptions
  cheader: CHeaderOptions
}

export type ExporterId = keyof ExportOptionsMap

export interface Exporter<K extends ExporterId> {
  id: K
  label: string
  ext: string
  mime: string
  defaults: ExportOptionsMap[K]
  render: (ctx: ExportContext, opts: ExportOptionsMap[K]) => string
}

export const EXPORTERS: { [K in ExporterId]: Exporter<K> } = {
  coe: { id: 'coe', label: 'Xilinx .coe', ext: 'coe', mime: 'text/plain', defaults: COE_DEFAULTS, render: renderCoe },
  mif: { id: 'mif', label: 'Quartus .mif', ext: 'mif', mime: 'text/plain', defaults: MIF_DEFAULTS, render: renderMif },
  mem: { id: 'mem', label: 'Verilog .mem', ext: 'mem', mime: 'text/plain', defaults: MEM_DEFAULTS, render: renderMem },
  verilog: {
    id: 'verilog', label: 'Verilog ROM', ext: 'v', mime: 'text/x-verilog',
    defaults: VERILOG_DEFAULTS, render: renderVerilog,
  },
  cheader: {
    id: 'cheader', label: 'C Header', ext: 'h', mime: 'text/x-c',
    defaults: CHEADER_DEFAULTS, render: renderCHeader,
  },
}

export const EXPORTER_IDS = Object.keys(EXPORTERS) as ExporterId[]

export function renderExport<K extends ExporterId>(
  id: K,
  ctx: ExportContext,
  opts: Partial<ExportOptionsMap[K]> = {},
): string {
  const exporter = EXPORTERS[id] as Exporter<K>
  return exporter.render(ctx, { ...exporter.defaults, ...opts })
}

export type { CHeaderOptions, CoeOptions, MemOptions, MifOptions, VerilogOptions }
