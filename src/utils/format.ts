// Display formatting for KPI values and table cells.

export function fmtDb(v: number, digits = 2): string {
  if (Number.isNaN(v)) return '—'
  if (v === Infinity) return '∞'
  if (v === -Infinity) return '−∞'
  return v.toFixed(digits)
}

export function fmtBits(v: number): string {
  if (!Number.isFinite(v)) return Number.isNaN(v) ? '—' : '∞'
  return v.toFixed(2)
}

export function fmtBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 2 : 1)} KiB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MiB`
}

export function fmtInt(n: number): string {
  return n.toLocaleString('en-US')
}

/** Compact real value for tables: fixed for normal magnitudes, exponent for tiny/huge ones. */
export function fmtReal(v: number): string {
  if (!Number.isFinite(v)) return String(v)
  const a = Math.abs(v)
  if (a !== 0 && (a < 1e-4 || a >= 1e6)) return v.toExponential(4)
  return v.toFixed(6)
}
