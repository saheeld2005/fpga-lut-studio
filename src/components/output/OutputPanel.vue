<script setup lang="ts">
import { useLutStore } from '../../composables/useLutStore'
import { EXPORTERS, EXPORTER_IDS } from '../../engine/export'
import Panel from '../ui/Panel.vue'
import CodePreview from './CodePreview.vue'
import ExportOptions from './ExportOptions.vue'

const { activeExporter } = useLutStore()
</script>

<template>
  <Panel title="Hardware output">
    <div role="tablist" aria-label="Export format" class="mb-3 flex flex-wrap gap-1 border-b border-slate-800 pb-2">
      <button
        v-for="id in EXPORTER_IDS"
        :key="id"
        type="button"
        role="tab"
        :aria-selected="activeExporter === id"
        class="rounded-md px-2.5 py-1 text-xs font-semibold transition-colors"
        :class="
          activeExporter === id
            ? 'bg-cyan-700 text-white'
            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
        "
        @click="activeExporter = id"
      >
        {{ EXPORTERS[id].label }}
      </button>
    </div>
    <div role="tabpanel" class="space-y-3">
      <ExportOptions />
      <CodePreview />
    </div>
  </Panel>
</template>
