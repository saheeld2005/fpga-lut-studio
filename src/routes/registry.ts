// SEO landing routes. Every route mounts the same workbench with its own defaults and metadata.
// Also imported by the build plugin (build/seoPages.ts) to emit per-route static HTML + sitemap,
// so keep this file free of Vue / DOM imports.

import type { ExporterId } from '../engine/export'
import type { ConfigPatch } from '../engine/state/urlCodec'

export interface RouteDef {
  path: string
  name: string
  /** <title> */
  title: string
  /** <meta name="description"> (aim for ≤ 160 chars) */
  description: string
  h1: string
  intro: string
  /** Applied on top of DEFAULT_CONFIG. */
  preset: ConfigPatch
  exporter: ExporterId
  /** Which workbench pane to show first on narrow screens. */
  focus?: 'analytics' | 'output'
}

export const ROUTES: readonly RouteDef[] = [
  {
    path: '/',
    name: 'home',
    title: 'FPGA LUT Studio: Fixed-Point LUT & ROM Generator (.coe, .mif, Verilog, C)',
    description:
      'Generate fixed-point lookup tables and ROM init files in your browser: sine/DDS, FIR, tanh or custom formula to .coe, .mif, .mem, Verilog or C, with SQNR/SFDR analysis.',
    h1: 'Fixed-Point LUT & ROM Generator',
    intro:
      'Design a lookup table, watch its quantization error and spectrum update live, and export hardware-ready init files. Free, no sign-up, and your data never leaves your browser.',
    preset: {},
    exporter: 'coe',
  },
  {
    path: '/xilinx-coe-generator',
    name: 'xilinx-coe',
    title: 'Xilinx COE File Generator: Vivado Block RAM / ROM .coe',
    description:
      'Create Vivado .coe memory initialization files for Block Memory Generator and Distributed Memory IP. Set depth, width, Qm.n format and radix, and check SQNR before export.',
    h1: 'Xilinx .coe Generator for Vivado Block RAM',
    intro:
      'Produces memory_initialization_radix / memory_initialization_vector files ready for the Block Memory Generator. Negative values are two’s-complement masked to your exact word width.',
    preset: { depth: 1024 },
    exporter: 'coe',
  },
  {
    path: '/quartus-mif-generator',
    name: 'quartus-mif',
    title: 'Quartus MIF Generator: Intel / Altera Memory Initialization File (.mif)',
    description:
      'Generate Intel Quartus .mif files for ROM and RAM IP with WIDTH, DEPTH, ADDRESS_RADIX, DATA_RADIX and CONTENT blocks, using HEX, BIN, signed DEC or UNS data.',
    h1: 'Quartus .mif Generator for Intel FPGAs',
    intro:
      'Builds a syntactically exact Memory Initialization File for ROM: 1-PORT and ALTSYNCRAM. Pick a waveform, or paste your own coefficients as CSV.',
    preset: { width: 12, fracBits: 11 },
    exporter: 'mif',
  },
  {
    path: '/verilog-sine-lut-generator',
    name: 'verilog-sine-lut',
    title: 'Verilog Sine LUT Generator: Synthesizable DDS / NCO ROM Module',
    description:
      'Generate a synthesizable Verilog sine lookup table for DDS and NCO designs, as a clocked Block RAM ROM or a combinational LUT. Check SFDR and SQNR before synthesis.',
    h1: 'Verilog Sine LUT Generator for DDS / NCO',
    intro:
      'Emits a ready-to-instantiate module with a case(addr) ROM: registered for Block RAM inference, or always @(*) for small distributed LUTs.',
    preset: { waveform: 'sine', depth: 1024, width: 14, fracBits: 13 },
    exporter: 'verilog',
  },
  {
    path: '/fixed-point-q-format-calculator',
    name: 'q-format-calculator',
    title: 'Fixed-Point Q-Format Calculator: Qm.n Quantizer & Converter',
    description:
      'Convert real values to Qm.n fixed point with truncation, rounding, convergent rounding, saturation or wraparound. Inspect every word in hex, binary and two’s complement.',
    h1: 'Fixed-Point Qm.n Calculator & Quantizer',
    intro:
      'Set the integer and fraction bits, rounding and overflow mode, then inspect each address: ideal value, integer code, hex, binary and the error in LSBs.',
    preset: { waveform: 'formula', formula: '7.5*(2*t - 1)', depth: 64, width: 16, fracBits: 12, scale: 'pow2' },
    exporter: 'cheader',
    focus: 'output',
  },
]

/** Legacy / alternate slugs that redirect to a canonical route. */
export const ROUTE_ALIASES: Readonly<Record<string, string>> = {
  '/verilog-rom-generator': '/verilog-sine-lut-generator',
  '/q-format-quantizer': '/fixed-point-q-format-calculator',
}

/**
 * Public URL path for canonical / og:url / sitemap. Each route is built as `route/index.html`, which
 * static hosts (e.g. Netlify) serve at `/route/` and 301-redirect `/route` to, so use the slash form.
 */
export function canonicalPath(path: string): string {
  return path.endsWith('/') ? path : `${path}/`
}

export function routeByName(name: unknown): RouteDef {
  return ROUTES.find((r) => r.name === name) ?? ROUTES[0]
}
