import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, normalizeConfig } from '../../src/engine/config'
import { EXPORTERS, renderExport } from '../../src/engine/export'
import { runPipeline } from '../../src/engine/pipeline'
import {
  applyPatch,
  decodeShare,
  encodeShare,
  fromBase64Url,
  sanitizeExportOptions,
  toBase64Url,
  type ShareState,
} from '../../src/engine/state/urlCodec'

const base: ShareState = { config: normalizeConfig(), exporter: 'coe', exportOptions: { ...EXPORTERS.coe.defaults } }

/** Simulate a real URL round-trip through URLSearchParams. */
function viaUrl(q: Record<string, string>): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(new URLSearchParams(q).toString()))
}

describe('base64url', () => {
  it('round-trips unicode and URL-hostile characters', () => {
    for (const s of ['sin(2*pi*t)', 'a+b/c=d?&#', 'θ · ±1 → ∞', '']) {
      const enc = toBase64Url(s)
      expect(enc).toMatch(/^[A-Za-z0-9_-]*$/)
      expect(fromBase64Url(enc)).toBe(s)
    }
  })

  it('returns null on garbage', () => {
    expect(fromBase64Url('a')).toBeNull()
    expect(fromBase64Url('!!!')).toBeNull()
  })
})

describe('encodeShare', () => {
  it('the baseline encodes to an empty query', () => {
    expect(encodeShare(base, base)).toEqual({})
  })

  it('emits only changed fields with short keys', () => {
    const state: ShareState = {
      ...base,
      config: normalizeConfig({ width: 12, fracBits: 11, rounding: 'truncate', params: { ...DEFAULT_CONFIG.params, cycles: 3 } }),
    }
    expect(encodeShare(state, base)).toEqual({ b: '12', f: '11', r: 'tr', cy: '3' })
  })

  it('omits the formula unless the waveform is formula', () => {
    const cfg = normalizeConfig({ formula: 'exp(-t)' })
    expect(encodeShare({ ...base, config: cfg }, base).fx).toBeUndefined()
  })
})

describe('round trip', () => {
  it('reproduces config, exporter and options exactly', () => {
    const state: ShareState = {
      config: normalizeConfig({
        waveform: 'formula',
        formula: 'sin(2*pi*t) + 0.25*sin(6*pi*t)',
        depth: 4096,
        width: 18,
        fracBits: 16,
        signedness: 'signed',
        scale: 'full_range',
        rounding: 'round_toward_zero',
        overflow: 'wrap',
        params: { ...DEFAULT_CONFIG.params, amplitude: 0.7071067811865476, phase: -12.5 },
      }),
      exporter: 'verilog',
      exportOptions: { template: 'lut', moduleName: 'dds_rom' },
    }
    const decoded = decodeShare(viaUrl(encodeShare(state, base)))
    expect(applyPatch(base.config, decoded.config)).toEqual(state.config)
    expect(decoded.exporter).toBe('verilog')
    expect(sanitizeExportOptions('verilog', decoded.exportOptions)).toEqual({ template: 'lut', moduleName: 'dds_rom' })
  })

  it('a shared link reproduces identical export bytes', () => {
    const cfg = normalizeConfig({ depth: 512, width: 10, fracBits: 9, rounding: 'truncate', scale: 'pow2' })
    const q = viaUrl(encodeShare({ ...base, config: cfg, exportOptions: { radix: 2 } }, base))
    const d = decodeShare(q)
    const a = runPipeline(cfg)
    const b = runPipeline(applyPatch(base.config, d.config))
    const opts = sanitizeExportOptions('coe', d.exportOptions)
    expect(renderExport('coe', { ints: b.quant.ints, cfg: b.cfg }, opts)).toBe(
      renderExport('coe', { ints: a.quant.ints, cfg: a.cfg }, { radix: 2 }),
    )
  })

  it('is relative to a route baseline', () => {
    const route: ShareState = { ...base, config: normalizeConfig({ depth: 1024, width: 14, fracBits: 13 }), exporter: 'verilog' }
    expect(encodeShare(route, route)).toEqual({})
    const d = decodeShare({})
    expect(applyPatch(route.config, d.config)).toEqual(route.config)
  })
})

describe('decodeShare robustness', () => {
  it('ignores unknown keys, bad codes and non-numeric values', () => {
    const d = decodeShare({ w: 'nope', r: 'xx', b: 'abc', n: '', zz: '1', x: 'pdf', cy: 'NaN' })
    expect(d).toEqual({ config: {} })
  })

  it('takes the first value of repeated params and clamps via normalizeConfig', () => {
    const d = decodeShare({ b: ['99', '8'], n: '300' })
    const cfg = applyPatch(base.config, d.config)
    expect(cfg.width).toBe(32)
    expect(cfg.depth).toBe(256)
  })

  it('drops malformed or hostile exporter options', () => {
    expect(sanitizeExportOptions('coe', { radix: 7 })).toEqual({})
    expect(sanitizeExportOptions('coe', { radix: '16' })).toEqual({})
    expect(sanitizeExportOptions('cheader', { progmem: 'yes', valuesPerLine: 1e9, __proto__: { x: 1 } })).toEqual({
      valuesPerLine: 64,
    })
    expect(sanitizeExportOptions('mif', 'not-an-object')).toEqual({})
    expect(decodeShare({ xo: toBase64Url('{bad json') }).exportOptions).toBeUndefined()
  })
})
