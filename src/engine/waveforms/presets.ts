// Preset waveform generators. Each returns `depth` ideal float64 samples, k = 0..N-1, t = k/N.

import { sinc } from '../expr/compile'
import type { WaveformKind, WaveParams } from '../types'

export type PresetKind = Exclude<WaveformKind, 'formula' | 'csv'>

export const PRESET_KINDS: readonly PresetKind[] = [
  'sine', 'cosine', 'triangle', 'sawtooth', 'sinc', 'sigmoid', 'tanh',
]

const TWO_PI = 2 * Math.PI

/** Fractional part in [0, 1). */
function frac(x: number): number {
  return x - Math.floor(x)
}

/** Triangle starting at 0, rising: 0 → 1 → -1 → 0 over one period p ∈ [0,1). */
function triangle(p: number): number {
  if (p < 0.25) return 4 * p
  if (p < 0.75) return 2 - 4 * p
  return 4 * p - 4
}

/** Sawtooth starting at 0, rising to +1, jumping to -1 at p = 0.5. */
function sawtooth(p: number): number {
  return 2 * frac(p + 0.5) - 1
}

function hamming(k: number, n: number): number {
  return n <= 1 ? 1 : 0.54 - 0.46 * Math.cos((TWO_PI * k) / (n - 1))
}

type Shape = (k: number, n: number, p: WaveParams) => number

const SHAPES: Record<PresetKind, Shape> = {
  sine: (k, n, p) => Math.sin(TWO_PI * p.cycles * (k / n) + (p.phase * Math.PI) / 180),
  cosine: (k, n, p) => Math.cos(TWO_PI * p.cycles * (k / n) + (p.phase * Math.PI) / 180),
  triangle: (k, n, p) => triangle(frac(p.cycles * (k / n) + p.phase / 360)),
  sawtooth: (k, n, p) => sawtooth(frac(p.cycles * (k / n) + p.phase / 360)),
  // Hamming-windowed sinc low-pass FIR prototype; peak (centre tap) normalized to 1.
  sinc: (k, n, p) => sinc(2 * p.cutoff * (k - (n - 1) / 2)) * hamming(k, n),
  // Logistic over x ∈ [-gain, +gain); output range (0, 1).
  sigmoid: (k, n, p) => 1 / (1 + Math.exp(-p.gain * ((2 * k) / n - 1))),
  tanh: (k, n, p) => Math.tanh(p.gain * ((2 * k) / n - 1)),
}

export function generatePreset(kind: PresetKind, depth: number, params: WaveParams): Float64Array {
  const out = new Float64Array(depth)
  const shape = SHAPES[kind]
  for (let k = 0; k < depth; k++) {
    out[k] = params.amplitude * shape(k, depth, params) + params.offset
  }
  return out
}
