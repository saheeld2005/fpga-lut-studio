// In-place iterative radix-2 Cooley–Tukey FFT on Float64 real/imag arrays.

const twiddleCache = new Map<number, { cos: Float64Array; sin: Float64Array }>()

function twiddles(n: number) {
  let t = twiddleCache.get(n)
  if (!t) {
    const half = n >> 1
    const cos = new Float64Array(half)
    const sin = new Float64Array(half)
    for (let i = 0; i < half; i++) {
      cos[i] = Math.cos((2 * Math.PI * i) / n)
      sin[i] = -Math.sin((2 * Math.PI * i) / n)
    }
    t = { cos, sin }
    twiddleCache.set(n, t)
  }
  return t
}

export function isPow2(n: number): boolean {
  return n > 0 && (n & (n - 1)) === 0
}

export function nextPow2(n: number): number {
  let p = 1
  while (p < n) p <<= 1
  return p
}

/** Forward FFT, in place. `re.length` must be a power of two. */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length
  if (!isPow2(n) || im.length !== n) throw new Error('fft: length must be a power of two')
  if (n === 1) return

  // Bit-reversal permutation.
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      let tmp = re[i]; re[i] = re[j]; re[j] = tmp
      tmp = im[i]; im[i] = im[j]; im[j] = tmp
    }
  }

  const { cos, sin } = twiddles(n)
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1
    const step = n / size
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < half; k++) {
        const wr = cos[k * step]
        const wi = sin[k * step]
        const a = start + k
        const b = a + half
        const xr = re[b] * wr - im[b] * wi
        const xi = re[b] * wi + im[b] * wr
        re[b] = re[a] - xr
        im[b] = im[a] - xi
        re[a] += xr
        im[a] += xi
      }
    }
  }
}

/**
 * Single-sided amplitude spectrum (bins 0..N/2) of a real signal, zero-padded to a power of two.
 * Amplitudes are scaled so a sinusoid of peak A reads A (DC and Nyquist read their mean value).
 */
export function amplitudeSpectrum(signal: ArrayLike<number>): { amp: Float64Array; fftSize: number } {
  const fftSize = Math.max(2, nextPow2(signal.length))
  const re = new Float64Array(fftSize)
  const im = new Float64Array(fftSize)
  for (let i = 0; i < signal.length; i++) re[i] = signal[i]
  fft(re, im)

  const half = fftSize >> 1
  const amp = new Float64Array(half + 1)
  for (let k = 0; k <= half; k++) {
    const mag = Math.hypot(re[k], im[k])
    amp[k] = k === 0 || k === half ? mag / fftSize : (2 * mag) / fftSize
  }
  return { amp, fftSize }
}

export const DB_FLOOR = -300

/** 20·log10(amp / fullScale), floored at DB_FLOOR. */
export function toDb(amp: Float64Array, fullScale: number): Float64Array {
  const out = new Float64Array(amp.length)
  for (let k = 0; k < amp.length; k++) {
    const r = amp[k] / fullScale
    out[k] = r > 0 ? Math.max(DB_FLOOR, 20 * Math.log10(r)) : DB_FLOOR
  }
  return out
}
