<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { useLutStore } from '../../composables/useLutStore'
import { MAX_DEPTH, MIN_DEPTH } from '../../engine/config'
import { parseCsv } from '../../engine/waveforms/csv'
import { fmtInt } from '../../utils/format'
import Panel from '../ui/Panel.vue'

const { config, setCsvData } = useLutStore()
const id = useId()
const text = ref('')
const fileName = ref<string | null>(null)

const parsed = computed(() => (text.value.trim() ? parseCsv(text.value) : null))
const canApply = computed(() => (parsed.value?.values.length ?? 0) >= MIN_DEPTH)

function onFile(e: Event): void {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  fileName.value = file.name
  const reader = new FileReader()
  reader.onload = () => {
    text.value = String(reader.result ?? '')
  }
  reader.readAsText(file)
}

function apply(): void {
  if (parsed.value && canApply.value) setCsvData(parsed.value.values)
}
</script>

<template>
  <Panel title="CSV import">
    <p class="mb-2 text-xs text-slate-400">
      Paste numbers separated by commas, spaces or newlines (max {{ fmtInt(MAX_DEPTH) }}). Lines starting with
      <code>#</code> or <code>//</code> are ignored. Your samples never leave your browser.
    </p>
    <label :for="id" class="sr-only">CSV samples</label>
    <textarea
      :id="id"
      v-model="text"
      rows="5"
      spellcheck="false"
      placeholder="0, 0.0245, 0.0491, ..."
      class="w-full resize-y rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-cyan-500"
    />
    <div class="mt-2 flex items-center gap-2">
      <label
        class="cursor-pointer rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:border-slate-500 hover:text-white"
      >
        Load file…
        <input type="file" accept=".csv,.txt,.dat,text/plain,text/csv" class="sr-only" @change="onFile" />
      </label>
      <span v-if="fileName" class="truncate text-xs text-slate-400">{{ fileName }}</span>
      <button
        type="button"
        class="ml-auto rounded-md bg-cyan-700 px-3 py-1 text-xs font-semibold text-white hover:bg-cyan-600 disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="!canApply"
        @click="apply"
      >
        Use {{ parsed ? fmtInt(parsed.values.length) : 0 }} samples
      </button>
    </div>
    <div v-if="parsed" class="mt-2 space-y-0.5 text-xs" aria-live="polite">
      <p v-if="parsed.truncated" class="text-amber-400">Truncated to the first {{ fmtInt(MAX_DEPTH) }} values.</p>
      <p v-for="err in parsed.errors" :key="`${err.line}-${err.token}`" class="text-rose-400">
        Line {{ err.line }}: skipped “{{ err.token }}”
      </p>
      <p v-if="!canApply" class="text-slate-400">Need at least {{ MIN_DEPTH }} numeric values.</p>
    </div>
    <p v-if="config.waveform === 'csv' && config.csvData.length" class="mt-2 text-xs text-emerald-400">
      Active: {{ fmtInt(config.csvData.length) }} samples loaded.
    </p>
  </Panel>
</template>
