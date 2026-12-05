<script setup lang="ts">
// Mounted by every SEO route (keyed by path in App.vue). Resolves the initial state, then keeps
// URL + localStorage in sync. Precedence: DEFAULT ← localStorage (home, clean URL only) ← route preset ← URL.
import { ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import RouteArticle from '../components/layout/RouteArticle.vue'
import WorkbenchLayout from '../components/layout/WorkbenchLayout.vue'
import { useLutStore } from '../composables/useLutStore'
import { applySeoMeta } from '../composables/useSeoMeta'
import { loadLocalState, useUrlSync } from '../composables/useUrlSync'
import { normalizeConfig } from '../engine/config'
import { EXPORTERS } from '../engine/export'
import { applyPatch, decodeShare, sanitizeExportOptions, type ShareState } from '../engine/state/urlCodec'
import { contentFor } from '../routes/content'
import { ROUTES, routeByName } from '../routes/registry'
import { copyText } from '../utils/clipboard'

const route = useRoute()
const def = routeByName(route.name)
const article = contentFor(def.name)
const store = useLutStore()

function routeBaseline(): ShareState {
  return {
    config: applyPatch(normalizeConfig(), def.preset),
    exporter: def.exporter,
    exportOptions: { ...EXPORTERS[def.exporter].defaults },
  }
}

function restore(): void {
  // A shared link must reproduce the sender's table exactly, so it never mixes with local state.
  // Only recognized keys count (an unrelated ?utm_source=… must not suppress the saved session).
  const url = decodeShare(route.query)
  const hasQuery = Object.keys(url.config).length > 0 || !!url.exporter || !!url.exportOptions
  const local = def.path === '/' && !hasQuery ? loadLocalState() : null

  let cfg = applyPatch(applyPatch(applyPatch(normalizeConfig(), local?.config), def.preset), url.config)
  if (local?.csv?.length) cfg = normalizeConfig({ ...cfg, csvData: local.csv })
  store.applyConfig(cfg)

  const source = hasQuery ? url : local
  const exporter = source?.exporter ?? def.exporter
  store.setExport(exporter, sanitizeExportOptions(exporter, source?.exportOptions))
  store.selectedIndex.value = null
}

function reset(): void {
  store.applyConfig(routeBaseline().config)
  store.setExport(def.exporter)
  store.selectedIndex.value = null
}

restore()
applySeoMeta(def)
const { shareUrl, isOwnQuery } = useUrlSync(routeBaseline)

// Same-path navigation (back/forward, a link to this page with another query) doesn't remount,
// so re-resolve state whenever the query changes from outside.
watch(
  () => route.query,
  (q) => {
    if (!isOwnQuery(q)) restore()
  },
)

const shareState = ref<'idle' | 'ok' | 'fail'>('idle')
async function share(): Promise<void> {
  shareState.value = (await copyText(shareUrl())) ? 'ok' : 'fail'
  setTimeout(() => (shareState.value = 'idle'), 1800)
}
</script>

<template>
  <WorkbenchLayout :initial-pane="def.focus ?? 'analytics'" @reset="reset">
    <template #header-actions>
      <button
        type="button"
        class="whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors"
        :class="
          shareState === 'ok'
            ? 'border-emerald-500 text-emerald-300'
            : 'border-cyan-600 text-cyan-200 hover:bg-cyan-600/20'
        "
        :title="
          store.config.waveform === 'csv'
            ? 'CSV samples are not included in links; the recipient sees an empty table'
            : 'Copy a link that reproduces this exact configuration'
        "
        @click="share"
      >
        {{ shareState === 'ok' ? 'Link copied ✓' : shareState === 'fail' ? 'Copy failed' : 'Share link' }}
      </button>
    </template>

    <template #intro>
      <section aria-labelledby="page-title" class="border-b border-slate-800 px-4 py-2">
        <h1 id="page-title" class="text-sm font-semibold text-slate-100">{{ def.h1 }}</h1>
        <p class="max-w-4xl text-xs text-slate-400">{{ def.intro }}</p>
      </section>
    </template>
  </WorkbenchLayout>

  <RouteArticle :sections="article" />

  <footer class="border-t border-slate-800 bg-slate-950 px-4 py-4 text-xs text-slate-400">
    <nav aria-label="Generators" class="flex flex-wrap gap-x-4 gap-y-1">
      <RouterLink
        v-for="r in ROUTES"
        :key="r.path"
        :to="r.path"
        class="hover:text-cyan-300"
        active-class=""
        exact-active-class="text-cyan-400"
      >
        {{ r.h1 }}
      </RouterLink>
    </nav>
    <p class="mt-2">
      Runs entirely in your browser: no uploads, no accounts, no cookies. Only anonymous page views are counted. Configurations are saved locally and in the page URL.
    </p>
  </footer>
</template>
