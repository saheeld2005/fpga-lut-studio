<script setup lang="ts">
// Three-column workbench (controls · analytics · output). Below `lg` it collapses to one column with tabs.
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useLutStore } from '../../composables/useLutStore'
import AnalyticsPanel from '../analytics/AnalyticsPanel.vue'
import ControlPanel from '../controls/ControlPanel.vue'
import MemoryInspector from '../output/MemoryInspector.vue'
import OutputPanel from '../output/OutputPanel.vue'

type Pane = 'controls' | 'analytics' | 'output'
const PANES: { id: Pane; label: string }[] = [
  { id: 'controls', label: 'Configure' },
  { id: 'analytics', label: 'Analyze' },
  { id: 'output', label: 'Export' },
]

const props = withDefaults(defineProps<{ initialPane?: Pane }>(), { initialPane: 'analytics' })
const emit = defineEmits<{ reset: [] }>()

const { computing } = useLutStore()
const pane = ref<Pane>(props.initialPane)

function paneClass(id: Pane): string {
  return pane.value === id ? 'block' : 'hidden lg:block'
}
</script>

<template>
  <div class="min-h-screen bg-slate-950 text-slate-100">
    <header class="flex items-center gap-3 border-b border-slate-800 px-4 py-2.5">
      <div class="min-w-0">
        <RouterLink to="/" class="block truncate text-base font-bold tracking-tight hover:opacity-90">
          <span class="text-cyan-400">FPGA</span> LUT / ROM Studio
        </RouterLink>
        <p class="hidden truncate text-xs text-slate-400 sm:block">
          <slot name="tagline">Fixed-point lookup tables → .coe · .mif · .mem · Verilog · C header. 100% in your browser.</slot>
        </p>
      </div>
      <span
        class="ml-auto flex items-center gap-1.5 text-[11px] text-slate-400 transition-opacity"
        :class="computing ? 'opacity-100' : 'opacity-0'"
        aria-live="polite"
      >
        <span class="h-1.5 w-1.5 motion-safe:animate-pulse rounded-full bg-cyan-400" /> computing
      </span>
      <slot name="header-actions" />
      <button
        type="button"
        class="whitespace-nowrap rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-500 hover:text-white"
        @click="emit('reset')"
      >
        Reset
      </button>
    </header>

    <slot name="intro" />

    <nav class="sticky top-0 z-20 flex gap-1 border-b border-slate-800 bg-slate-950/95 px-4 py-1.5 backdrop-blur lg:hidden">
      <button
        v-for="p in PANES"
        :key="p.id"
        type="button"
        class="flex-1 rounded-md px-2 py-1 text-xs font-semibold"
        :class="pane === p.id ? 'bg-cyan-700 text-white' : 'text-slate-300 hover:bg-slate-800'"
        :aria-pressed="pane === p.id"
        @click="pane = p.id"
      >
        {{ p.label }}
      </button>
    </nav>

    <main
      class="grid gap-3 p-3 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_minmax(0,460px)]"
    >
      <aside :class="paneClass('controls')" class="lg:row-span-2 xl:row-span-1" aria-label="Configuration">
        <ControlPanel />
      </aside>
      <section :class="paneClass('analytics')" class="min-w-0" aria-label="Signal analytics">
        <AnalyticsPanel />
      </section>
      <section :class="paneClass('output')" class="min-w-0 space-y-3 lg:col-start-2 xl:col-start-3" aria-label="Hardware output">
        <OutputPanel />
        <MemoryInspector />
      </section>
    </main>
  </div>
</template>
