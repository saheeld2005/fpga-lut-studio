// Dispatch ideal-sample generation to a preset, a user formula, or imported CSV data.

import { compileExpression } from '../expr/compile'
import type { LutConfig } from '../types'
import { generatePreset } from './presets'

/** Throws ExprError when the formula is invalid. */
export function generateIdeal(cfg: LutConfig): Float64Array {
  const n = cfg.depth
  switch (cfg.waveform) {
    case 'formula': {
      const fn = compileExpression(cfg.formula)
      const out = new Float64Array(n)
      for (let k = 0; k < n; k++) out[k] = fn({ k, N: n, t: k / n })
      return out
    }
    case 'csv': {
      const out = new Float64Array(n)
      out.set(cfg.csvData.slice(0, n))
      return out
    }
    default:
      return generatePreset(cfg.waveform, n, cfg.params)
  }
}
