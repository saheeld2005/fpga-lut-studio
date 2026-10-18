// Signal-quality metrics (FORMAT_SPECS §2) and memory-usage estimates.

import type { LutConfig, Metrics, QuantResult, SpectrumResult } from '../types'
import { amplitudeSpectrum, toDb } from './fft'

/** e[k] = x_quantized_real[k] - x_ideal[k] */
export function quantError(ideal: Float64Array, real: Float64Array): Float64Array {
  const e = new Float64Array(ideal.length)
  for (let k = 0; k < ideal.length; k++) e[k] = real[k] - ideal[k]
  return e
}

/** 10·log10(Σx² / Σe²). Infinity when error power is zero; NaN when the signal is all zero. */
export function sqnrDb(ideal: ArrayLike<number>, error: ArrayLike<number>): number {
  let ps = 0
  let pe = 0
  for (let k = 0; k < ideal.length; k++) {
    if (Number.isFinite(ideal[k])) ps += ideal[k] * ideal[k]
    if (Number.isFinite(error[k])) pe += error[k] * error[k]
  }
  if (ps === 0) return NaN
  if (pe === 0) return Infinity
  return 10 * Math.log10(ps / pe)
}

export function enob(sqnr: number): number {
  return (sqnr - 1.76) / 6.02
}

/**
 * SFDR in dBc from a single-sided amplitude spectrum.
 * Fundamental = largest non-DC bin; spur = largest remaining non-DC bin.
 */
export function sfdr(amp: Float64Array): { sfdrDb: number; fundamentalBin: number; spurBin: number } {
  let fundamentalBin = 0
  for (let k = 1; k < amp.length; k++) {
    if (fundamentalBin === 0 || amp[k] > amp[fundamentalBin]) fundamentalBin = k
  }
  let spurBin = 0
  for (let k = 1; k < amp.length; k++) {
    if (k === fundamentalBin) continue
    if (spurBin === 0 || amp[k] > amp[spurBin]) spurBin = k
  }
  const fund = fundamentalBin ? amp[fundamentalBin] : 0
  const spur = spurBin ? amp[spurBin] : 0
  let sfdrDb: number
  if (fund === 0) sfdrDb = NaN
  else if (spur === 0) sfdrDb = Infinity
  else sfdrDb = 20 * Math.log10(fund / spur)
  return { sfdrDb, fundamentalBin, spurBin }
}

/** Spectrum of the quantized integer codes, in dBFS relative to a full-scale sine (2^(B-1)). */
export function spectrumOf(q: QuantResult, cfg: LutConfig): { spectrum: SpectrumResult; sfdrDb: number } {
  const { amp, fftSize } = amplitudeSpectrum(q.ints)
  const { sfdrDb, fundamentalBin, spurBin } = sfdr(amp)
  const fullScale = 2 ** (cfg.width - 1)
  return { spectrum: { dbfs: toDb(amp, fullScale), fftSize, fundamentalBin, spurBin }, sfdrDb }
}

/** Xilinx 7-series RAMB18 aspect ratios: [data width, depth]. */
const BRAM18_SHAPES: readonly [number, number][] = [
  [1, 16384], [2, 8192], [4, 4096], [9, 2048], [18, 1024], [36, 512],
]

/** Minimum RAMB18 primitives for a depth × width ROM (best single aspect ratio). */
export function bram18Count(depth: number, width: number): number {
  let best = Infinity
  for (const [w, d] of BRAM18_SHAPES) {
    best = Math.min(best, Math.ceil(width / w) * Math.ceil(depth / d))
  }
  return best
}

export function computeMetrics(
  ideal: Float64Array,
  error: Float64Array,
  q: QuantResult,
  sfdrDb: number,
  cfg: LutConfig,
): Metrics {
  const sqnr = sqnrDb(ideal, error)
  let idealMin = Infinity
  let idealMax = -Infinity
  for (const v of ideal) {
    if (!Number.isFinite(v)) continue
    if (v < idealMin) idealMin = v
    if (v > idealMax) idealMax = v
  }
  const ramBits = cfg.depth * cfg.width
  return {
    sqnrDb: sqnr,
    enob: enob(sqnr),
    sfdrDb,
    clipped: q.clippedIdx.length,
    ramBits,
    ramBytes: Math.ceil(ramBits / 8),
    bram18: bram18Count(cfg.depth, cfg.width),
    idealMin: Number.isFinite(idealMin) ? idealMin : 0,
    idealMax: Number.isFinite(idealMax) ? idealMax : 0,
  }
}
