import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, normalizeConfig } from '../../src/engine/config'
import { runPipeline } from '../../src/engine/pipeline'
import { parseCsv } from '../../src/engine/waveforms/csv'
import { PRESET_KINDS, generatePreset } from '../../src/engine/waveforms/presets'

describe('normalizeConfig', () => {
  it('returns defaults for empty / garbage input', () => {
    expect(normalizeConfig()).toEqual(DEFAULT_CONFIG)
    const bad = normalizeConfig({ width: 99, depth: 300, rounding: 'nope', waveform: 'x' } as never)
    expect(bad.width).toBe(32)
    expect(bad.depth).toBe(256)
    expect(bad.rounding).toBe('round_half_even')
    expect(bad.waveform).toBe('sine')
  })

  it('keeps fracBits consistent with width and signedness', () => {
    expect(normalizeConfig({ width: 8, fracBits: 15 }).fracBits).toBe(7)
    expect(normalizeConfig({ width: 8, fracBits: 15, signedness: 'unsigned' }).fracBits).toBe(8)
  })

  it('CSV depth follows the data length', () => {
    expect(normalizeConfig({ waveform: 'csv', csvData: [1, 2, 3, 4, 5] }).depth).toBe(5)
  })
})

describe('presets', () => {
  it('each preset produces finite, bounded samples', () => {
    for (const kind of PRESET_KINDS) {
      const out = generatePreset(kind, 256, DEFAULT_CONFIG.params)
      expect(out).toHaveLength(256)
      for (const v of out) {
        expect(Number.isFinite(v)).toBe(true)
        expect(Math.abs(v)).toBeLessThanOrEqual(1 + 1e-12)
      }
    }
  })

  it('sine hits exact peaks at N/4 and 3N/4', () => {
    const s = generatePreset('sine', 256, DEFAULT_CONFIG.params)
    expect(s[0]).toBe(0)
    expect(s[64]).toBe(1)
    expect(s[192]).toBeCloseTo(-1, 15)
  })
})

describe('csv parsing', () => {
  it('accepts mixed separators, skips comments, reports bad tokens', () => {
    const r = parseCsv('# header\n1, 2;3\n4\t5 abc\n// note\n0x10')
    expect(r.values).toEqual([1, 2, 3, 4, 5, 16])
    expect(r.errors).toEqual([{ line: 3, token: 'abc' }])
    expect(r.truncated).toBe(false)
  })

  it('caps at the limit', () => {
    const r = parseCsv('1 2 3 4 5', 3)
    expect(r.values).toEqual([1, 2, 3])
    expect(r.truncated).toBe(true)
  })
})

describe('runPipeline', () => {
  it('formula errors are reported, not thrown', () => {
    const r = runPipeline({ waveform: 'formula', formula: 'sin(' })
    expect(r.errors).toHaveLength(1)
    expect(r.errorPos).not.toBeNull()
    expect(r.ideal.every((v) => v === 0)).toBe(true)
  })

  it('formula sine matches the preset sine bit-for-bit', () => {
    const a = runPipeline({ waveform: 'formula', formula: 'sin(2*pi*t)' })
    const b = runPipeline({})
    expect(Array.from(a.quant.ints)).toEqual(Array.from(b.quant.ints))
  })

  it('warns about clipping and zero-padding', () => {
    expect(runPipeline({ scale: 'pow2' }).warnings[0]).toMatch(/1 sample\(s\) overflowed/)
    const csv = runPipeline({ waveform: 'csv', csvData: Array.from({ length: 100 }, (_, i) => Math.sin(i)) })
    expect(csv.warnings.some((w) => w.includes('zero-padded to 128'))).toBe(true)
  })

  it('handles 65,536-point tables', () => {
    const r = runPipeline({ depth: 65536, width: 18, fracBits: 17 })
    expect(r.quant.ints).toHaveLength(65536)
    expect(r.spectrum.dbfs).toHaveLength(32769)
  })
})

describe('engine purity & file size discipline', () => {
  const root = join(__dirname, '../../src/engine')
  const files: string[] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name)
      if (statSync(p).isDirectory()) walk(p)
      else if (p.endsWith('.ts')) files.push(p)
    }
  }
  walk(root)

  it('has no Vue / DOM dependencies', () => {
    for (const f of files) {
      const src = readFileSync(f, 'utf8')
      expect(src, f).not.toMatch(/from ['"]vue|\bwindow\.|\bdocument\.|\blocalStorage\./)
    }
  })

  it('every engine file is under 250 lines', () => {
    for (const f of files) {
      expect(readFileSync(f, 'utf8').split('\n').length, f).toBeLessThan(250)
    }
  })
})
