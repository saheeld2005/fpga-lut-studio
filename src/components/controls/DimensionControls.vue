<script setup lang="ts">
import { useId } from 'vue'
import { useLutStore } from '../../composables/useLutStore'
import { MAX_WIDTH, MIN_WIDTH } from '../../engine/config'
import { fmtInt } from '../../utils/format'
import NumberField from '../ui/NumberField.vue'
import Panel from '../ui/Panel.vue'

const { config } = useLutStore()
const depthId = useId()
const widthId = useId()

const DEPTHS = Array.from({ length: 13 }, (_, i) => 2 ** (i + 4)) // 16 … 65,536
</script>

<template>
  <Panel title="Table geometry">
    <div class="grid grid-cols-2 gap-2">
      <label :for="depthId" class="block">
        <span class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">Depth N</span>
        <select
          :id="depthId"
          v-model.number="config.depth"
          :disabled="config.waveform === 'csv'"
          class="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-sm text-slate-100 outline-none focus:border-cyan-500 disabled:opacity-50"
        >
          <option v-if="!DEPTHS.includes(config.depth)" :value="config.depth">{{ fmtInt(config.depth) }}</option>
          <option v-for="d in DEPTHS" :key="d" :value="d">{{ fmtInt(d) }}</option>
        </select>
      </label>
      <NumberField v-model="config.width" label="Width B" :min="MIN_WIDTH" :max="MAX_WIDTH" :step="1" suffix="bits" />
    </div>
    <label :for="widthId" class="sr-only">Width slider</label>
    <input
      :id="widthId"
      v-model.number="config.width"
      type="range"
      :min="MIN_WIDTH"
      :max="MAX_WIDTH"
      step="1"
      class="mt-2 w-full accent-cyan-500"
    />
    <p v-if="config.waveform === 'csv'" class="mt-1 text-xs text-slate-400">Depth is set by the CSV length.</p>
  </Panel>
</template>
