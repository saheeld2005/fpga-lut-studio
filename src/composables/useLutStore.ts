// Single app-wide workbench store: reactive config → debounced engine pipeline → derived export text.

import { computed, markRaw, reactive, ref, shallowRef, toRaw, watch } from 'vue'
import { DEFAULT_CONFIG, normalizeConfig } from '../engine/config'
import { EXPORTERS, renderExport, type ExporterId, type ExportOptionsMap } from '../engine/export'
import { runPipeline, type PipelineResult } from '../engine/pipeline'
import type { LutConfig } from '../engine/types'

const RECOMPUTE_DEBOUNCE_MS = 120

function freshConfig(): LutConfig {
  return { ...DEFAULT_CONFIG, params: { ...DEFAULT_CONFIG.params }, csvData: markRaw([]) }
}

function freshExportOptions(): ExportOptionsMap {
  return {
    coe: { ...EXPORTERS.coe.defaults },
    mif: { ...EXPORTERS.mif.defaults },
    mem: { ...EXPORTERS.mem.defaults },
    verilog: { ...EXPORTERS.verilog.defaults },
    cheader: { ...EXPORTERS.cheader.defaults },
  }
}

function snapshot(cfg: LutConfig): LutConfig {
  const raw = toRaw(cfg)
  return { ...raw, params: { ...toRaw(raw.params) }, csvData: toRaw(raw.csvData) }
}

const config = reactive<LutConfig>(freshConfig())
const result = shallowRef<PipelineResult>(runPipeline(snapshot(config)))
const computing = ref(false)
/** Latest input error (bad formula). While set, `result` keeps the last valid table. */
const inputError = shallowRef<{ message: string; pos: number | null } | null>(null)
const activeExporter = ref<ExporterId>('coe')
const exportOptions = reactive<ExportOptionsMap>(freshExportOptions())
/** Address selected in the memory inspector; highlighted on the time-domain plot. */
const selectedIndex = ref<number | null>(null)

// Keep interdependent fields legal immediately (e.g. fracBits <= width - 1 when signed),
// so controls never display a value the engine would silently change.
// Changing B keeps the integer bits m fixed (Q1.15 → B=18 → Q1.17).
watch(
  () => [config.width, config.signedness, config.fracBits, config.depth, config.waveform, config.csvData] as const,
  (now, prev) => {
    if (prev && now[0] !== prev[0] && Number.isFinite(now[0]) && Number.isFinite(prev[0])) {
      config.fracBits = Math.max(0, config.fracBits + (now[0] - prev[0]))
    }
    const n = normalizeConfig(snapshot(config))
    if (n.width !== config.width) config.width = n.width
    if (n.fracBits !== config.fracBits) config.fracBits = n.fracBits
    if (n.depth !== config.depth) config.depth = n.depth
  },
  { flush: 'sync' },
)

let timer: ReturnType<typeof setTimeout> | undefined
let lastKey = ''
let lastCsv: readonly number[] | null = null

/** Run the pipeline now unless the config is identical to the last computed one. */
function recomputeNow(): void {
  clearTimeout(timer)
  computing.value = false
  const cfg = snapshot(config)
  const key = JSON.stringify({ ...cfg, csvData: cfg.csvData.length })
  if (key === lastKey && cfg.csvData === lastCsv) return
  const next = runPipeline(cfg)
  lastKey = key
  lastCsv = cfg.csvData
  if (next.errors.length) {
    inputError.value = { message: next.errors[0], pos: next.errorPos }
    return
  }
  inputError.value = null
  result.value = next
  if (selectedIndex.value !== null && selectedIndex.value >= next.cfg.depth) selectedIndex.value = null
}

watch(
  config,
  () => {
    computing.value = true
    clearTimeout(timer)
    timer = setTimeout(recomputeNow, RECOMPUTE_DEBOUNCE_MS)
  },
  { deep: true },
)

const exportText = computed(() => {
  const r = result.value
  const id = activeExporter.value
  return renderExport(id, { ints: r.quant.ints, cfg: r.cfg }, exportOptions[id])
})

const exportFilename = computed(() => {
  const id = activeExporter.value
  const ext = EXPORTERS[id].ext
  if (id === 'verilog') return `${exportOptions.verilog.moduleName || 'lut_rom'}.${ext}`
  if (id === 'cheader') return `${exportOptions.cheader.arrayName || 'lut_table'}.${ext}`
  const { waveform, depth, width } = result.value.cfg
  return `${waveform}_${depth}x${width}.${ext}`
})

/**
 * Replace the whole config (route preset, shared URL, reset) and recompute immediately,
 * so a landing page never flashes the previous table. csvData is kept non-reactive.
 */
function applyConfig(cfg: LutConfig): void {
  const next = normalizeConfig(cfg)
  Object.assign(config, { ...next, params: { ...next.params }, csvData: markRaw(next.csvData) })
  recomputeNow()
}

function setCsvData(values: number[]): void {
  config.csvData = markRaw(values.slice())
  config.waveform = 'csv'
  config.depth = values.length
}

/** Select an exporter and reset every exporter's options to defaults plus `opts` for the active one. */
function setExport(id: ExporterId, opts: Record<string, unknown> = {}): void {
  Object.assign(exportOptions, freshExportOptions())
  Object.assign(exportOptions[id], opts)
  activeExporter.value = id
}

/** Normalized, non-reactive copy of the current config. */
function snapshotConfig(): LutConfig {
  return normalizeConfig(snapshot(config))
}

export function useLutStore() {
  return {
    config,
    result,
    computing,
    inputError,
    activeExporter,
    exportOptions,
    exportText,
    exportFilename,
    selectedIndex,
    applyConfig,
    setCsvData,
    setExport,
    snapshotConfig,
  }
}
