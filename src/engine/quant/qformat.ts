// Qm.n helpers: parsing, labels, representable ranges and scale selection.

import type { LutConfig, Signedness } from '../types'

export interface QFormat {
  /** Integer bits (includes the sign bit when signed). */
  m: number
  /** Fractional bits. */
  n: number
}

/** Parse "Q1.15", "UQ0.16", "q3.13" → { m, n }. Returns null when malformed. */
export function parseQ(text: string): QFormat | null {
  const match = /^\s*U?Q(\d{1,2})\.(\d{1,2})\s*$/i.exec(text)
  if (!match) return null
  return { m: Number(match[1]), n: Number(match[2]) }
}

export function qLabel(signedness: Signedness, width: number, fracBits: number): string {
  return `${signedness === 'signed' ? '' : 'U'}Q${width - fracBits}.${fracBits}`
}

/** e.g. "Signed Q1.15" — used in every exported file header. */
export function formatLabel(cfg: Pick<LutConfig, 'signedness' | 'width' | 'fracBits'>): string {
  const kind = cfg.signedness === 'signed' ? 'Signed' : 'Unsigned'
  return `${kind} ${qLabel(cfg.signedness, cfg.width, cfg.fracBits)}`
}

/** Representable integer code range (exact in float64 for B <= 32). */
export function intRange(signedness: Signedness, width: number): { min: number; max: number } {
  if (signedness === 'signed') return { min: -(2 ** (width - 1)), max: 2 ** (width - 1) - 1 }
  return { min: 0, max: 2 ** width - 1 }
}

/** Representable real-value range of the Qm.n format. */
export function realRange(signedness: Signedness, width: number, fracBits: number) {
  const { min, max } = intRange(signedness, width)
  const lsb = 2 ** -fracBits
  return { min: min * lsb, max: max * lsb, lsb }
}

export interface ScaleChoice {
  /** Codes = round((x - offset) * scale). */
  scale: number
  offset: number
}

/**
 * Pick the real→code mapping for the configured ScaleMode.
 *  - pow2:       scale = 2^n (exact Qm.n; full-scale positive peak overflows and saturates/wraps).
 *  - symmetric:  scale = codeMax / 2^(m-1) (signed) or codeMax / 2^m (unsigned), so the format's
 *                nominal full-scale maps to the largest code (2^(B-1)-1 for signed Q1.n).
 *  - full_range: normalize the actual signal; unsigned [min,max] → [0, 2^B-1],
 *                signed max|x| → 2^(B-1)-1.
 */
export function chooseScale(cfg: LutConfig, ideal: ArrayLike<number>): ScaleChoice {
  const { width: b, fracBits: n, signedness } = cfg
  const m = b - n
  const { max: codeMax } = intRange(signedness, b)

  if (cfg.scale === 'pow2') return { scale: 2 ** n, offset: 0 }

  if (cfg.scale === 'symmetric') {
    const fullScale = signedness === 'signed' ? 2 ** (m - 1) : 2 ** m
    return { scale: codeMax / fullScale, offset: 0 }
  }

  let lo = Infinity
  let hi = -Infinity
  for (let i = 0; i < ideal.length; i++) {
    const v = ideal[i]
    if (!Number.isFinite(v)) continue
    if (v < lo) lo = v
    if (v > hi) hi = v
  }
  if (!Number.isFinite(lo)) return { scale: 1, offset: 0 }

  if (signedness === 'unsigned') {
    const span = hi - lo
    return span > 0 ? { scale: codeMax / span, offset: lo } : { scale: 1, offset: lo }
  }
  const peak = Math.max(Math.abs(lo), Math.abs(hi))
  return peak > 0 ? { scale: codeMax / peak, offset: 0 } : { scale: 1, offset: 0 }
}
