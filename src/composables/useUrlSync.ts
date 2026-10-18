// Mirror workbench state into the URL query (shareable links) and localStorage (last session).

import { onScopeDispose, toRaw, watch } from 'vue'
import { useRoute, useRouter, type LocationQuery } from 'vue-router'
import { normalizeConfig } from '../engine/config'
import { EXPORTERS } from '../engine/export'
import { decodeShare, encodeShare, type DecodedShare, type ShareState } from '../engine/state/urlCodec'
import { useLutStore } from './useLutStore'

const STATE_KEY = 'fpga-lut-studio:state:v1'
const CSV_KEY = 'fpga-lut-studio:csv:v1'
const SYNC_DEBOUNCE_MS = 300

/** Baseline for localStorage: the global default (not a route preset). */
function globalBaseline(): ShareState {
  return { config: normalizeConfig(), exporter: 'coe', exportOptions: { ...EXPORTERS.coe.defaults } }
}

export interface LocalState extends DecodedShare {
  csv?: number[]
}

/** Never throws: private mode, quota errors and corrupted JSON all yield null. */
export function loadLocalState(): LocalState | null {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    if (!raw) return null
    const query: unknown = JSON.parse(raw)
    if (!query || typeof query !== 'object') return null
    const state: LocalState = decodeShare(query as Record<string, unknown>)
    const csvRaw = localStorage.getItem(CSV_KEY)
    const csv: unknown = csvRaw ? JSON.parse(csvRaw) : null
    if (Array.isArray(csv)) state.csv = csv.filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    return state
  } catch {
    return null
  }
}

function sameQuery(a: Record<string, string>, b: LocationQuery): boolean {
  const ka = Object.keys(a)
  if (ka.length !== Object.keys(b).length) return false
  return ka.every((k) => b[k] === a[k])
}

export function useUrlSync(routeBaseline: () => ShareState) {
  const store = useLutStore()
  const route = useRoute()
  const router = useRouter()
  let timer: ReturnType<typeof setTimeout> | undefined
  let savedCsv: readonly number[] | null = null
  /** Last query this composable wrote, to tell our own replace() apart from user navigation. */
  let lastWritten: Record<string, string> | null = null

  function current(): ShareState {
    const id = store.activeExporter.value
    return { config: store.snapshotConfig(), exporter: id, exportOptions: { ...store.exportOptions[id] } }
  }

  function currentQuery(): Record<string, string> {
    return encodeShare(current(), routeBaseline())
  }

  function saveLocal(): void {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(encodeShare(current(), globalBaseline())))
      const csv = toRaw(store.config.csvData)
      if (csv !== savedCsv) {
        if (csv.length) localStorage.setItem(CSV_KEY, JSON.stringify(csv))
        else localStorage.removeItem(CSV_KEY)
        savedCsv = csv
      }
    } catch {
      // storage unavailable or full; the URL still carries the config
    }
  }

  function flush(): void {
    clearTimeout(timer)
    const q = currentQuery()
    lastWritten = q
    if (!sameQuery(q, route.query)) void router.replace({ query: q })
    saveLocal()
  }

  /** True when `q` is the query this composable last wrote (i.e. not an external navigation). */
  function isOwnQuery(q: LocationQuery): boolean {
    return lastWritten !== null && sameQuery(lastWritten, q)
  }

  watch(
    [store.config, store.activeExporter, store.exportOptions],
    () => {
      clearTimeout(timer)
      timer = setTimeout(flush, SYNC_DEBOUNCE_MS)
    },
    { deep: true },
  )

  // On route change the pending URL update belongs to the old route, so only persist locally.
  onScopeDispose(() => {
    if (timer !== undefined) saveLocal()
    clearTimeout(timer)
  })

  /** Absolute share URL for the current state (computed now, not after the debounce). */
  function shareUrl(): string {
    const href = router.resolve({ path: route.path, query: currentQuery() }).href
    return new URL(href, window.location.origin).toString()
  }

  return { shareUrl, flush, isOwnQuery }
}
