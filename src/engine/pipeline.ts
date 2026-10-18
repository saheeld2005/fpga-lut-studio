// Single entry point used by the UI: config → ideal → quantized → error → spectrum → metrics.

import { normalizeConfig } from './config'
import { computeMetrics, quantError, spectrumOf } from './dsp/metrics'
import { ExprError } from './expr/tokenizer'
import { quantize } from './quant/quantizer'
import type { LutConfig, Metrics, QuantResult, SpectrumResult } from './types'
import { generateIdeal } from './waveforms/generate'

export interface PipelineResult {
  cfg: LutConfig
  ideal: Float64Array
  quant: QuantResult
  error: Float64Array
  spectrum: SpectrumResult
  metrics: Metrics
  /** Non-fatal notices (clipping, non-finite samples, zero-padding). */
  warnings: string[]
  /** Fatal input problems (bad formula); ideal falls back to zeros. */
  errors: string[]
  /** Character position of a formula error, if any. */
  errorPos: number | null
}

export function runPipeline(input: Partial<LutConfig>): PipelineResult {
  const cfg = normalizeConfig(input)
  const warnings: string[] = []
  const errors: string[] = []
  let errorPos: number | null = null

  let ideal: Float64Array
  try {
    ideal = generateIdeal(cfg)
  } catch (err) {
    if (!(err instanceof ExprError)) throw err
    errors.push(err.message)
    errorPos = err.pos
    ideal = new Float64Array(cfg.depth)
  }

  if (cfg.waveform === 'csv' && cfg.csvData.length === 0) {
    warnings.push('No CSV data loaded — table is all zeros.')
  }

  const quant = quantize(ideal, cfg)
  const error = quantError(ideal, quant.real)
  const { spectrum, sfdrDb } = spectrumOf(quant, cfg)
  const metrics = computeMetrics(ideal, error, quant, sfdrDb, cfg)

  if (quant.clippedIdx.length > 0) {
    const verb = cfg.overflow === 'saturate' ? 'saturated' : 'wrapped'
    warnings.push(`${quant.clippedIdx.length} sample(s) overflowed and were ${verb}.`)
  }
  if (quant.nonFinite > 0) {
    warnings.push(`${quant.nonFinite} non-finite sample(s) (NaN/±Inf) were coerced.`)
  }
  if (spectrum.fftSize !== cfg.depth) {
    warnings.push(`Depth ${cfg.depth} zero-padded to ${spectrum.fftSize} for FFT analysis.`)
  }

  return { cfg, ideal, quant, error, spectrum, metrics, warnings, errors, errorPos }
}
