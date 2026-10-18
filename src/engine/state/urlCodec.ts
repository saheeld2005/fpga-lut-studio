// Compact, validated config <-> URL query codec. Only fields that differ from a baseline are emitted,
// so an untouched SEO landing page keeps a clean URL. Decoding never throws; bad values are dropped.

import { normalizeConfig } from '../config'
import { EXPORTERS, EXPORTER_IDS, type ExporterId, type ExportOptionsMap } from '../export'
import type { LutConfig, WaveParams } from '../types'

export interface ShareState {
  config: LutConfig
  exporter: ExporterId
  /** Options of the active exporter. */
  exportOptions: Partial<ExportOptionsMap[ExporterId]>
}

export type ConfigPatch = Partial<Omit<LutConfig, 'params'>> & { params?: Partial<WaveParams> }

export interface DecodedShare {
  config: ConfigPatch
  exporter?: ExporterId
  exportOptions?: Record<string, unknown>
}

export type QueryLike = Record<string, unknown>

const CODES = {
  waveform: { sine: 'sin', cosine: 'cos', triangle: 'tri', sawtooth: 'saw', sinc: 'sinc', sigmoid: 'sig', tanh: 'tanh', formula: 'fx', csv: 'csv' },
  signedness: { signed: 's', unsigned: 'u' },
  scale: { symmetric: 'sym', pow2: 'p2', full_range: 'fr' },
  rounding: { truncate: 'tr', round_half_up: 'hu', round_half_even: 'he', round_toward_zero: 'tz' },
  overflow: { saturate: 'sat', wrap: 'wrap' },
} as const

const ENUM_KEYS = { waveform: 'w', signedness: 's', scale: 'sc', rounding: 'r', overflow: 'o' } as const
const INT_KEYS = { depth: 'n', width: 'b', fracBits: 'f' } as const
const PARAM_KEYS: Record<keyof WaveParams, string> = {
  cycles: 'cy', amplitude: 'a', phase: 'ph', offset: 'dc', cutoff: 'fc', gain: 'g',
}

/** Allowed values for enumerated exporter options (anything else is dropped on decode). */
const OPTION_ENUMS: Record<string, readonly unknown[]> = {
  'coe.radix': [2, 10, 16],
  'mif.dataRadix': ['HEX', 'BIN', 'DEC', 'UNS'],
  'mem.radix': ['hex', 'bin'],
  'mem.addrMarkers': ['none', 'start', 'every'],
  'verilog.template': ['bram', 'lut'],
  'cheader.radix': ['dec', 'hex'],
}

export function toBase64Url(text: string): string {
  let bin = ''
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function fromBase64Url(s: string): string | null {
  try {
    const b64 = s.replace(/-/g, '+').replace(/_/g, '/')
    const bin = atob(b64 + '==='.slice((b64.length + 3) % 4))
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
  } catch {
    return null
  }
}

function first(q: QueryLike, key: string): string | undefined {
  const v = q[key]
  const s = Array.isArray(v) ? v[0] : v
  return typeof s === 'string' ? s : undefined
}

function num(q: QueryLike, key: string): number | undefined {
  const s = first(q, key)
  if (s === undefined || s.trim() === '') return undefined
  const v = Number(s)
  return Number.isFinite(v) ? v : undefined
}

function lookup<T extends string>(map: Record<T, string>, code: string | undefined): T | undefined {
  if (code === undefined) return undefined
  return (Object.keys(map) as T[]).find((k) => map[k] === code)
}

function optionDiff(id: ExporterId, opts: Record<string, unknown>): Record<string, unknown> {
  const defaults = EXPORTERS[id].defaults as unknown as Record<string, unknown>
  const diff: Record<string, unknown> = {}
  for (const key of Object.keys(defaults)) {
    if (key in opts && opts[key] !== defaults[key]) diff[key] = opts[key]
  }
  return diff
}

/** Keep only known keys with the right type / allowed value. */
export function sanitizeExportOptions(id: ExporterId, raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const defaults = EXPORTERS[id].defaults as unknown as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!Object.hasOwn(defaults, key) || typeof value !== typeof defaults[key]) continue
    const allowed = OPTION_ENUMS[`${id}.${key}`]
    if (allowed && !allowed.includes(value)) continue
    if (typeof value === 'string') out[key] = value.slice(0, 64)
    else if (typeof value === 'number') out[key] = Math.min(64, Math.max(1, Math.round(value)))
    else out[key] = value
  }
  return out
}

/** Encode `state` as query params, emitting only what differs from `base`. */
export function encodeShare(state: ShareState, base: ShareState): Record<string, string> {
  const q: Record<string, string> = {}
  const c = state.config
  const b = base.config
  for (const field of Object.keys(ENUM_KEYS) as (keyof typeof ENUM_KEYS)[]) {
    if (c[field] !== b[field]) q[ENUM_KEYS[field]] = (CODES[field] as Record<string, string>)[c[field]]
  }
  for (const field of Object.keys(INT_KEYS) as (keyof typeof INT_KEYS)[]) {
    if (c[field] !== b[field]) q[INT_KEYS[field]] = String(c[field])
  }
  for (const key of Object.keys(PARAM_KEYS) as (keyof WaveParams)[]) {
    if (c.params[key] !== b.params[key]) q[PARAM_KEYS[key]] = String(c.params[key])
  }
  if (c.waveform === 'formula' && c.formula !== b.formula) q.fx = toBase64Url(c.formula)
  if (state.exporter !== base.exporter) q.x = state.exporter
  const diff = optionDiff(state.exporter, state.exportOptions as Record<string, unknown>)
  if (Object.keys(diff).length) q.xo = toBase64Url(JSON.stringify(diff))
  return q
}

/** Decode a query into a validated patch. Unknown keys and invalid values are ignored. */
export function decodeShare(q: QueryLike): DecodedShare {
  const config: ConfigPatch = {}
  const waveform = lookup(CODES.waveform, first(q, 'w'))
  if (waveform) config.waveform = waveform
  const signedness = lookup(CODES.signedness, first(q, 's'))
  if (signedness) config.signedness = signedness
  const scale = lookup(CODES.scale, first(q, 'sc'))
  if (scale) config.scale = scale
  const rounding = lookup(CODES.rounding, first(q, 'r'))
  if (rounding) config.rounding = rounding
  const overflow = lookup(CODES.overflow, first(q, 'o'))
  if (overflow) config.overflow = overflow

  for (const field of Object.keys(INT_KEYS) as (keyof typeof INT_KEYS)[]) {
    const v = num(q, INT_KEYS[field])
    if (v !== undefined) config[field] = Math.round(v)
  }
  const params: Partial<WaveParams> = {}
  for (const key of Object.keys(PARAM_KEYS) as (keyof WaveParams)[]) {
    const v = num(q, PARAM_KEYS[key])
    if (v !== undefined) params[key] = v
  }
  if (Object.keys(params).length) config.params = params

  const fx = first(q, 'fx')
  const formula = fx !== undefined ? fromBase64Url(fx) : null
  if (formula !== null) config.formula = formula.slice(0, 500)

  const out: DecodedShare = { config }
  const x = first(q, 'x')
  if (x && (EXPORTER_IDS as string[]).includes(x)) out.exporter = x as ExporterId
  const xo = first(q, 'xo')
  const xoJson = xo !== undefined ? fromBase64Url(xo) : null
  if (xoJson !== null) {
    try {
      out.exportOptions = JSON.parse(xoJson) as Record<string, unknown>
    } catch {
      // ignore malformed options
    }
  }
  return out
}

/** Apply a decoded patch on top of a full config (params merged field-by-field), then normalize. */
export function applyPatch(base: LutConfig, patch: ConfigPatch | undefined): LutConfig {
  if (!patch) return normalizeConfig(base)
  return normalizeConfig({ ...base, ...patch, params: { ...base.params, ...patch.params } })
}
