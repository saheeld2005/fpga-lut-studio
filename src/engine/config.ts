import type {
  LutConfig,
  OverflowMode,
  RoundingMode,
  ScaleMode,
  Signedness,
  WaveformKind,
  WaveParams,
} from './types'

export const MIN_DEPTH = 2
export const MAX_DEPTH = 65536
export const MIN_WIDTH = 2
export const MAX_WIDTH = 32

export const WAVEFORMS: readonly WaveformKind[] = [
  'sine', 'cosine', 'triangle', 'sawtooth', 'sinc', 'sigmoid', 'tanh', 'formula', 'csv',
]
export const ROUNDING_MODES: readonly RoundingMode[] = [
  'truncate', 'round_half_up', 'round_half_even', 'round_toward_zero',
]
export const OVERFLOW_MODES: readonly OverflowMode[] = ['saturate', 'wrap']
export const SCALE_MODES: readonly ScaleMode[] = ['symmetric', 'pow2', 'full_range']
export const SIGNEDNESS: readonly Signedness[] = ['signed', 'unsigned']

export const DEFAULT_PARAMS: WaveParams = {
  cycles: 1,
  amplitude: 1,
  phase: 0,
  offset: 0,
  cutoff: 0.1,
  gain: 6,
}

/** Landing default: 256 x 16-bit signed Q1.15 sine DDS LUT. */
export const DEFAULT_CONFIG: LutConfig = {
  waveform: 'sine',
  params: { ...DEFAULT_PARAMS },
  formula: 'sin(2*pi*t)',
  csvData: [],
  depth: 256,
  width: 16,
  signedness: 'signed',
  fracBits: 15,
  scale: 'symmetric',
  rounding: 'round_half_even',
  overflow: 'saturate',
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function clampInt(value: unknown, lo: number, hi: number, fallback: number): number {
  return Math.min(hi, Math.max(lo, Math.round(finite(value, fallback))))
}

/** Round to the nearest power of two (in log space) within [MIN_DEPTH, MAX_DEPTH]. */
export function nearestPow2(n: number): number {
  const exp = Math.round(Math.log2(Math.max(MIN_DEPTH, Math.min(MAX_DEPTH, n))))
  return 2 ** exp
}

function normalizeParams(p: Partial<WaveParams> | undefined): WaveParams {
  const d = DEFAULT_PARAMS
  return {
    cycles: finite(p?.cycles, d.cycles),
    amplitude: finite(p?.amplitude, d.amplitude),
    phase: finite(p?.phase, d.phase),
    offset: finite(p?.offset, d.offset),
    cutoff: Math.min(0.5, Math.max(1e-4, finite(p?.cutoff, d.cutoff))),
    gain: Math.max(1e-3, finite(p?.gain, d.gain)),
  }
}

/**
 * Coerce any partial / untrusted config (URL, localStorage, route preset) into a valid LutConfig.
 * Never throws; invalid fields fall back to DEFAULT_CONFIG.
 */
export function normalizeConfig(input: Partial<LutConfig> = {}): LutConfig {
  const d = DEFAULT_CONFIG
  const waveform = pick(input.waveform, WAVEFORMS, d.waveform)
  const signedness = pick(input.signedness, SIGNEDNESS, d.signedness)
  const width = clampInt(input.width, MIN_WIDTH, MAX_WIDTH, d.width)
  // Signed Qm.n needs m >= 1 for the sign bit.
  const maxFrac = signedness === 'signed' ? width - 1 : width
  const fracBits = clampInt(input.fracBits, 0, maxFrac, Math.min(maxFrac, d.fracBits))

  const csvData = Array.isArray(input.csvData)
    ? input.csvData.filter((v) => typeof v === 'number').slice(0, MAX_DEPTH)
    : []

  let depth: number
  if (waveform === 'csv' && csvData.length >= MIN_DEPTH) depth = csvData.length
  else depth = nearestPow2(finite(input.depth, d.depth))

  return {
    waveform,
    params: normalizeParams(input.params),
    formula: typeof input.formula === 'string' ? input.formula.slice(0, 500) : d.formula,
    csvData,
    depth,
    width,
    signedness,
    fracBits,
    scale: pick(input.scale, SCALE_MODES, d.scale),
    rounding: pick(input.rounding, ROUNDING_MODES, d.rounding),
    overflow: pick(input.overflow, OVERFLOW_MODES, d.overflow),
  }
}
