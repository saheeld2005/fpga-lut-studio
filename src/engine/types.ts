// Shared engine types. Pure TypeScript — no DOM / Vue imports allowed in src/engine/.

export type WaveformKind =
  | 'sine'
  | 'cosine'
  | 'triangle'
  | 'sawtooth'
  | 'sinc'
  | 'sigmoid'
  | 'tanh'
  | 'formula'
  | 'csv'

export type Signedness = 'signed' | 'unsigned'

export type RoundingMode = 'truncate' | 'round_half_up' | 'round_half_even' | 'round_toward_zero'

export type OverflowMode = 'saturate' | 'wrap'

/**
 * symmetric  — peak real value maps to the largest positive code (2^(B-1)-1 for signed Q1.n).
 * pow2       — exact Qm.n scale 2^n; values at +2^(m-1) overflow and are saturated/wrapped.
 * full_range — normalize the signal: unsigned maps [min,max] → [0, 2^B-1];
 *              signed maps max|x| → 2^(B-1)-1.
 */
export type ScaleMode = 'symmetric' | 'pow2' | 'full_range'

export interface WaveParams {
  /** Whole periods across the table (periodic presets). */
  cycles: number
  amplitude: number
  /** Phase offset in degrees (periodic presets). */
  phase: number
  /** DC offset added after shaping. */
  offset: number
  /** Normalized cutoff (0, 0.5] for the Sinc/FIR preset. */
  cutoff: number
  /** Input span ±gain for Sigmoid / Tanh presets. */
  gain: number
}

export interface LutConfig {
  waveform: WaveformKind
  params: WaveParams
  formula: string
  csvData: number[]
  /** Table depth N (number of words). */
  depth: number
  /** Word width B in bits, 2..32. */
  width: number
  signedness: Signedness
  /** Fractional bits n of Qm.n; m = width - n (m includes the sign bit when signed). */
  fracBits: number
  scale: ScaleMode
  rounding: RoundingMode
  overflow: OverflowMode
}

export interface QuantResult {
  /** Quantized integer codes (exact integers stored in float64; |v| <= 2^32). */
  ints: Float64Array
  /** Reconstructed real values: ints / scale + offset. */
  real: Float64Array
  /** Indices that overflowed the representable range (saturated or wrapped). */
  clippedIdx: Uint32Array
  scale: number
  offset: number
  intMin: number
  intMax: number
  /** Count of NaN / ±Infinity ideal samples that were coerced. */
  nonFinite: number
}

export interface SpectrumResult {
  /** Magnitude in dBFS for bins 0..fftSize/2. */
  dbfs: Float64Array
  fftSize: number
  fundamentalBin: number
  spurBin: number
}

export interface Metrics {
  sqnrDb: number
  enob: number
  sfdrDb: number
  clipped: number
  ramBits: number
  ramBytes: number
  bram18: number
  idealMin: number
  idealMax: number
}

/** Input handed to every hardware exporter. */
export interface ExportContext {
  ints: ArrayLike<number>
  cfg: LutConfig
}
