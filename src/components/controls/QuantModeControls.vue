<script setup lang="ts">
import { useId } from 'vue'
import { useLutStore } from '../../composables/useLutStore'
import type { OverflowMode, RoundingMode } from '../../engine/types'
import Panel from '../ui/Panel.vue'
import Segmented from '../ui/Segmented.vue'
import type { SegmentOption } from '../ui/types'

const { config } = useLutStore()
const roundId = useId()

const ROUNDING: { value: RoundingMode; label: string; hint: string }[] = [
  { value: 'round_half_even', label: 'Round half-even (convergent)', hint: 'Unbiased; ties go to the even code. DSP default.' },
  { value: 'round_half_up', label: 'Round half-up', hint: 'floor(x + 0.5). Slight positive bias on ties.' },
  { value: 'truncate', label: 'Truncate (floor)', hint: 'Toward −∞. What dropping LSBs does in hardware.' },
  { value: 'round_toward_zero', label: 'Round toward zero', hint: 'Sign-magnitude truncation. Symmetric error.' },
]

const OVERFLOW: SegmentOption<OverflowMode>[] = [
  { value: 'saturate', label: 'Saturate', title: 'Clamp to [min, max] and flag clipped addresses' },
  { value: 'wrap', label: 'Wrap', title: 'Modulo-2^B two’s-complement wraparound' },
]
</script>

<template>
  <Panel title="Quantization">
    <label :for="roundId" class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">
      Rounding
    </label>
    <select
      :id="roundId"
      v-model="config.rounding"
      class="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-sm text-slate-100 outline-none focus:border-cyan-500"
    >
      <option v-for="r in ROUNDING" :key="r.value" :value="r.value">{{ r.label }}</option>
    </select>
    <p class="mt-1 text-[11px] text-slate-400">{{ ROUNDING.find((r) => r.value === config.rounding)?.hint }}</p>

    <div class="mt-3">
      <Segmented v-model="config.overflow" label="Overflow" :options="OVERFLOW" />
    </div>
  </Panel>
</template>
