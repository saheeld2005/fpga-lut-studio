import { describe, expect, it } from 'vitest'
import { amplitudeSpectrum, fft, nextPow2 } from '../../src/engine/dsp/fft'
import { bram18Count, enob, sfdr, sqnrDb } from '../../src/engine/dsp/metrics'
import { runPipeline } from '../../src/engine/pipeline'

describe('fft', () => {
  it('impulse → flat unit spectrum', () => {
    const re = new Float64Array(16)
    const im = new Float64Array(16)
    re[0] = 1
    fft(re, im)
    for (let k = 0; k < 16; k++) {
      expect(re[k]).toBeCloseTo(1, 12)
      expect(im[k]).toBeCloseTo(0, 12)
    }
  })

  it('pure tone lands in its bin with correct amplitude', () => {
    const n = 1024
    const sig = Array.from({ length: n }, (_, k) => 0.5 * Math.sin((2 * Math.PI * 37 * k) / n))
    const { amp, fftSize } = amplitudeSpectrum(sig)
    expect(fftSize).toBe(n)
    let peak = 0
    for (let k = 1; k < amp.length; k++) if (amp[k] > amp[peak]) peak = k
    expect(peak).toBe(37)
    expect(amp[37]).toBeCloseTo(0.5, 10)
  })

  it('matches a naive DFT on random data', () => {
    const n = 32
    const x = Array.from({ length: n }, (_, i) => Math.sin(i * 1.37) + 0.3 * Math.cos(i * 0.41))
    const re = Float64Array.from(x)
    const im = new Float64Array(n)
    fft(re, im)
    for (let k = 0; k < n; k++) {
      let sr = 0
      let si = 0
      for (let t = 0; t < n; t++) {
        sr += x[t] * Math.cos((2 * Math.PI * k * t) / n)
        si -= x[t] * Math.sin((2 * Math.PI * k * t) / n)
      }
      expect(re[k]).toBeCloseTo(sr, 9)
      expect(im[k]).toBeCloseTo(si, 9)
    }
  })

  it('zero-pads non power-of-two lengths', () => {
    expect(nextPow2(100)).toBe(128)
    expect(amplitudeSpectrum(new Array(100).fill(0)).fftSize).toBe(128)
  })
})

describe('metrics', () => {
  it('SQNR and ENOB follow the spec formulas', () => {
    expect(sqnrDb([1, 1], [0.1, 0.1])).toBeCloseTo(20, 10)
    expect(sqnrDb([1], [0])).toBe(Infinity)
    expect(enob(98.08)).toBeCloseTo(16, 2)
  })

  it('SFDR excludes DC and reports fundamental vs largest spur', () => {
    const amp = Float64Array.from([10, 0.001, 1, 0.01, 0.001])
    const r = sfdr(amp)
    expect(r.fundamentalBin).toBe(2)
    expect(r.spurBin).toBe(3)
    expect(r.sfdrDb).toBeCloseTo(40, 10)
  })

  it('16-bit 4096-point sine: SQNR ≈ 6.02·16 + 1.76 dB, ENOB ≈ 16', () => {
    const r = runPipeline({ depth: 4096, width: 16, fracBits: 15 })
    expect(r.metrics.sqnrDb).toBeGreaterThan(97.08)
    expect(r.metrics.sqnrDb).toBeLessThan(99.08)
    expect(r.metrics.enob).toBeGreaterThan(15.8)
    expect(r.metrics.enob).toBeLessThan(16.2)
    expect(r.spectrum.fundamentalBin).toBe(1)
    expect(r.metrics.clipped).toBe(0)
  })

  it('each extra bit adds ~6 dB of SQNR', () => {
    const a = runPipeline({ depth: 4096, width: 12, fracBits: 11 }).metrics.sqnrDb
    const b = runPipeline({ depth: 4096, width: 13, fracBits: 12 }).metrics.sqnrDb
    expect(b - a).toBeGreaterThan(5)
    expect(b - a).toBeLessThan(7)
  })

  it('default landing config: 256×16 sine, no clipping, high SFDR', () => {
    const r = runPipeline({})
    expect(r.cfg.depth).toBe(256)
    expect(r.metrics.sqnrDb).toBeGreaterThan(95)
    expect(r.metrics.sfdrDb).toBeGreaterThan(90)
    expect(r.warnings).toEqual([])
    expect(r.errors).toEqual([])
  })

  it('estimates RAMB18 usage', () => {
    expect(bram18Count(256, 16)).toBe(1)
    expect(bram18Count(1024, 18)).toBe(1)
    expect(bram18Count(4096, 16)).toBe(4)
    expect(bram18Count(65536, 32)).toBe(128)
  })
})
