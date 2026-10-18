// The four rounding modes from FORMAT_SPECS §1. Inputs are already scaled (x * 2^n).

import type { RoundingMode } from '../types'

export type Rounder = (x: number) => number

/** Floor toward -∞ — matches hardware LSB bit-slicing. */
export const truncate: Rounder = (x) => Math.floor(x)

/** floor(x + 0.5): ties go toward +∞. */
export const roundHalfUp: Rounder = (x) => Math.floor(x + 0.5)

/** Convergent / Banker's rounding: ties go to the even integer. */
export const roundHalfEven: Rounder = (x) => {
  const f = Math.floor(x)
  const diff = x - f
  if (diff > 0.5) return f + 1
  if (diff < 0.5) return f
  return f % 2 === 0 ? f : f + 1
}

/** Sign-magnitude truncation. */
export const roundTowardZero: Rounder = (x) => Math.trunc(x)

export const ROUNDERS: Record<RoundingMode, Rounder> = {
  truncate,
  round_half_up: roundHalfUp,
  round_half_even: roundHalfEven,
  round_toward_zero: roundTowardZero,
}
