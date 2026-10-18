<script setup lang="ts">
// Live export preview. Shows the first PREVIEW_LINES lines; Copy / Download always use the full file.
import { computed, ref } from 'vue'
import { useLutStore } from '../../composables/useLutStore'
import { EXPORTERS } from '../../engine/export'
import { copyText } from '../../utils/clipboard'
import { downloadText } from '../../utils/download'
import { fmtBytes, fmtInt } from '../../utils/format'

const PREVIEW_LINES = 2000

const { exportText, exportFilename, activeExporter } = useLutStore()
const copyState = ref<'idle' | 'ok' | 'fail'>('idle')
let resetTimer: ReturnType<typeof setTimeout> | undefined

const preview = computed(() => {
  const text = exportText.value
  let lines = 0
  let cut = -1
  for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) {
    lines++
    if (lines === PREVIEW_LINES) cut = i + 1
  }
  if (!text.endsWith('\n') && text.length) lines++
  const truncated = cut !== -1 && cut < text.length
  return { body: truncated ? text.slice(0, cut) : text, lines, truncated }
})

async function copy(): Promise<void> {
  copyState.value = (await copyText(exportText.value)) ? 'ok' : 'fail'
  clearTimeout(resetTimer)
  resetTimer = setTimeout(() => (copyState.value = 'idle'), 1500)
}

function download(): void {
  downloadText(exportFilename.value, exportText.value, EXPORTERS[activeExporter.value].mime)
}
</script>

<template>
  <div>
    <div class="mb-2 flex flex-wrap items-center gap-2">
      <span class="truncate font-mono text-xs text-slate-300" :title="exportFilename">{{ exportFilename }}</span>
      <span class="text-[11px] text-slate-400">
        {{ fmtInt(preview.lines) }} lines · {{ fmtBytes(exportText.length) }}
      </span>
      <div class="ml-auto flex gap-1.5">
        <button
          type="button"
          class="rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors"
          :class="
            copyState === 'ok'
              ? 'border-emerald-500 text-emerald-300'
              : copyState === 'fail'
                ? 'border-rose-500 text-rose-300'
                : 'border-slate-600 text-slate-200 hover:border-slate-400'
          "
          @click="copy"
        >
          {{ copyState === 'ok' ? 'Copied ✓' : copyState === 'fail' ? 'Copy failed' : 'Copy' }}
        </button>
        <button
          type="button"
          class="rounded-md bg-cyan-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-cyan-600"
          @click="download"
        >
          Download
        </button>
      </div>
    </div>
    <pre
      class="max-h-[420px] overflow-auto rounded-md border border-slate-800 bg-slate-950 p-2 font-mono text-[12px] leading-snug text-slate-200"
      tabindex="0"
      aria-label="Generated file preview"
    >{{ preview.body }}</pre>
    <p v-if="preview.truncated" class="mt-1 text-[11px] text-amber-300">
      Preview truncated to {{ fmtInt(PREVIEW_LINES) }} lines. Copy / Download include all {{ fmtInt(preview.lines) }}.
    </p>
  </div>
</template>
