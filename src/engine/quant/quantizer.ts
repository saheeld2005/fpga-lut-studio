// Fixed-point quantizer (FORMAT_SPECS §1).
// Scaling + rounding run in float64 (exact for |code| < 2^53, far beyond B <= 32).
// Overflow wraparound is computed with BigInt so 32-bit widths stay bit-exact.

import type { LutConfig, QuantResult } from '../types'
import { chooseScale, intRange } from './qformat'
import { ROUNDERS } from './rounding'

/** Two's-complement / modulo-2^B wraparound of an integer code into [min, max]. */
export function wrapToRange(code: number, width: number, signed: boolean): number {
  const mod = 1n << BigInt(width)
  const min = signed ? -(1n << BigInt(width - 1)) : 0n
  let v = (BigInt(code) - min) % mod
  if (v < 0n) v += mod
  return Number(v + min)
}

export function quantize(ideal: Float64Array, cfg: LutConfig): QuantResult {
  const len = ideal.length
  const { min: intMin, max: intMax } = intRange(cfg.signedness, cfg.width)
  const { scale, offset } = chooseScale(cfg, ideal)
  const round = ROUNDERS[cfg.rounding]
  const signed = cfg.signedness === 'signed'
  const saturate = cfg.overflow === 'saturate'

  const ints = new Float64Array(len)
  const real = new Float64Array(len)
  const clipped: number[] = []
  let nonFinite = 0

  for (let k = 0; k < len; k++) {
    const x = ideal[k]
    let code: number
    if (Number.isNaN(x)) {
      nonFinite++
      code = 0
    } else if (!Number.isFinite(x)) {
      // ±Infinity always saturates — there is no meaningful wrapped value.
      nonFinite++
      code = x > 0 ? intMax : intMin
      clipped.push(k)
    } else {
      code = round((x - offset) * scale)
      if (code > intMax || code < intMin) {
        clipped.push(k)
        if (saturate) code = code > intMax ? intMax : intMin
        else code = wrapToRange(code, cfg.width, signed)
      }
    }
    ints[k] = code === 0 ? 0 : code // normalize -0
    real[k] = code / scale + offset
  }

  return {
    ints,
    real,
    clippedIdx: Uint32Array.from(clipped),
    scale,
    offset,
    intMin,
    intMax,
    nonFinite,
  }
}
