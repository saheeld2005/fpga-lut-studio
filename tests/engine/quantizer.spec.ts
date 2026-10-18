import { describe, expect, it } from 'vitest'
import { normalizeConfig } from '../../src/engine/config'
import { chooseScale, formatLabel, intRange, parseQ } from '../../src/engine/quant/qformat'
import { quantize, wrapToRange } from '../../src/engine/quant/quantizer'
import type { LutConfig } from '../../src/engine/types'

const q = (values: number[], cfg: Partial<LutConfig>) =>
  quantize(Float64Array.from(values), normalizeConfig(cfg))

describe('Qm.n helpers', () => {
  it('parses and labels Q formats', () => {
    expect(parseQ('Q1.15')).toEqual({ m: 1, n: 15 })
    expect(parseQ('uq0.16')).toEqual({ m: 0, n: 16 })
    expect(parseQ('Q1')).toBeNull()
    expect(formatLabel({ signedness: 'signed', width: 16, fracBits: 15 })).toBe('Signed Q1.15')
    expect(formatLabel({ signedness: 'unsigned', width: 16, fracBits: 16 })).toBe('Unsigned UQ0.16')
  })

  it('computes integer ranges including 32-bit extremes', () => {
    expect(intRange('signed', 16)).toEqual({ min: -32768, max: 32767 })
    expect(intRange('signed', 32)).toEqual({ min: -2147483648, max: 2147483647 })
    expect(intRange('unsigned', 32)).toEqual({ min: 0, max: 4294967295 })
    expect(intRange('signed', 2)).toEqual({ min: -2, max: 1 })
  })

  it('symmetric scale for signed Q1.15 is 2^15-1', () => {
    const cfg = normalizeConfig({ width: 16, fracBits: 15, scale: 'symmetric' })
    expect(chooseScale(cfg, [])).toEqual({ scale: 32767, offset: 0 })
  })
})

describe('asymmetric peak guard', () => {
  const base = { width: 16, fracBits: 15, signedness: 'signed' as const }

  it('pow2 scale: +1.0 overflows and saturates to +32767 and is flagged', () => {
    const r = q([1, -1, 0.5], { ...base, scale: 'pow2', overflow: 'saturate' })
    expect(Array.from(r.ints)).toEqual([32767, -32768, 16384])
    expect(Array.from(r.clippedIdx)).toEqual([0])
  })

  it('pow2 scale + wrap: +1.0 wraps to -32768 (two’s complement)', () => {
    const r = q([1], { ...base, scale: 'pow2', overflow: 'wrap' })
    expect(Array.from(r.ints)).toEqual([-32768])
    expect(r.clippedIdx.length).toBe(1)
  })

  it('symmetric scale: full-scale sine never clips', () => {
    const r = q([1, -1, 0], { ...base, scale: 'symmetric' })
    expect(Array.from(r.ints)).toEqual([32767, -32767, 0])
    expect(r.clippedIdx.length).toBe(0)
  })
})

describe('overflow wrap', () => {
  it('wraps modulo 2^B for signed B=8', () => {
    expect(wrapToRange(128, 8, true)).toBe(-128)
    expect(wrapToRange(129, 8, true)).toBe(-127)
    expect(wrapToRange(-129, 8, true)).toBe(127)
    expect(wrapToRange(256, 8, true)).toBe(0)
  })

  it('wraps unsigned B=8 and is bit-exact at B=32', () => {
    expect(wrapToRange(256, 8, false)).toBe(0)
    expect(wrapToRange(-1, 8, false)).toBe(255)
    expect(wrapToRange(2 ** 31, 32, true)).toBe(-(2 ** 31))
    expect(wrapToRange(2 ** 32, 32, false)).toBe(0)
  })

  it('B=8 Q8.0 integer quantizer wraps 128 → -128', () => {
    const r = q([128, 127, -128, -129], { width: 8, fracBits: 0, scale: 'pow2', overflow: 'wrap' })
    expect(Array.from(r.ints)).toEqual([-128, 127, -128, 127])
    expect(Array.from(r.clippedIdx)).toEqual([0, 3])
  })
})

describe('width extremes', () => {
  it('B=2 signed Q1.1', () => {
    const r = q([-1, -0.5, 0, 0.5, 1], { width: 2, fracBits: 1, scale: 'pow2' })
    expect(Array.from(r.ints)).toEqual([-2, -1, 0, 1, 1])
    expect(Array.from(r.clippedIdx)).toEqual([4])
  })

  it('B=32 signed Q1.31 saturates exactly at int32 limits', () => {
    const r = q([1, -1, 2 ** -31], { width: 32, fracBits: 31, scale: 'pow2' })
    expect(Array.from(r.ints)).toEqual([2147483647, -2147483648, 1])
  })
})

describe('unsigned & full-range mapping', () => {
  it('full_range unsigned maps min → 0 and max → 2^B-1', () => {
    const r = q([-1, 0, 1], { width: 8, fracBits: 8, signedness: 'unsigned', scale: 'full_range' })
    expect(Array.from(r.ints)).toEqual([0, 128, 255])
    expect(r.clippedIdx.length).toBe(0)
  })

  it('pow2 unsigned saturates negatives to 0', () => {
    const r = q([-0.5, 0.5], { width: 8, fracBits: 8, signedness: 'unsigned', scale: 'pow2' })
    expect(Array.from(r.ints)).toEqual([0, 128])
    expect(Array.from(r.clippedIdx)).toEqual([0])
  })

  it('reconstructs real values as code / scale + offset', () => {
    const r = q([0.25], { width: 16, fracBits: 15, scale: 'pow2' })
    expect(r.real[0]).toBe(0.25)
  })
})

describe('non-finite inputs', () => {
  it('coerces NaN to 0 and saturates ±Infinity', () => {
    const r = q([NaN, Infinity, -Infinity], { width: 8, fracBits: 7, overflow: 'wrap' })
    expect(Array.from(r.ints)).toEqual([0, 127, -128])
    expect(r.nonFinite).toBe(3)
  })
})
