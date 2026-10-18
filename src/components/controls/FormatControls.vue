<script setup lang="ts">
import { computed } from 'vue'
import { useLutStore } from '../../composables/useLutStore'
import { qLabel, realRange } from '../../engine/quant/qformat'
import type { ScaleMode, Signedness } from '../../engine/types'
import NumberField from '../ui/NumberField.vue'
import Panel from '../ui/Panel.vue'
import Segmented from '../ui/Segmented.vue'
import type { SegmentOption } from '../ui/types'

const { config } = useLutStore()

const SIGN_OPTIONS: SegmentOption<Signedness>[] = [
  { value: 'signed', label: 'Signed (2’s comp)' },
  { value: 'unsigned', label: 'Unsigned' },
]
const SCALE_OPTIONS: SegmentOption<ScaleMode>[] = [
  { value: 'symmetric', label: 'Symmetric peak', title: 'Full-scale maps to 2^(B-1)-1 — no +1.0 overflow' },
  { value: 'pow2', label: 'Exact 2ⁿ', title: 'Exact Qm.n scale 2^n; +full-scale saturates/wraps' },
  { value: 'full_range', label: 'Normalize', title: 'Stretch the signal to use every code' },
]

const SCALE_HINTS: Record<ScaleMode, string> = {
  symmetric: 'Peak scale 2^(B−1)−1: a ±1.0 sine fits exactly, with no asymmetric overflow at +1.0.',
  pow2: 'Exact Qm.n (×2ⁿ). +1.0 in Q1.n overflows to −2^(B−1) unless saturated: the asymmetric peak guard.',
  full_range: 'Unsigned: min→0, max→2ᴮ−1. Signed: max|x|→2^(B−1)−1. Uses the whole code range.',
}

const maxFrac = computed(() => (config.signedness === 'signed' ? config.width - 1 : config.width))
const label = computed(() => qLabel(config.signedness, config.width, config.fracBits))
const range = computed(() => realRange(config.signedness, config.width, config.fracBits))

function fmt(v: number): string {
  return Math.abs(v) >= 1e5 || (v !== 0 && Math.abs(v) < 1e-4) ? v.toExponential(3) : String(+v.toFixed(8))
}

function setFractional(): void {
  config.fracBits = maxFrac.value
}
function setInteger(): void {
  config.fracBits = 0
}
</script>

<template>
  <Panel title="Number format">
    <Segmented v-model="config.signedness" :options="SIGN_OPTIONS" />

    <div class="mt-3 grid grid-cols-2 items-end gap-2">
      <NumberField v-model="config.fracBits" label="Fraction bits n" :min="0" :max="maxFrac" :step="1" />
      <div class="pb-1 text-right">
        <div class="font-mono text-lg font-semibold text-cyan-300">{{ label }}</div>
        <div class="text-[11px] text-slate-400">m = {{ config.width - config.fracBits }} int bits</div>
      </div>
    </div>
    <div class="mt-2 flex gap-1">
      <button
        type="button"
        class="flex-1 rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:border-slate-500"
        @click="setFractional"
      >
        Pure fractional
      </button>
      <button
        type="button"
        class="flex-1 rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:border-slate-500"
        @click="setInteger"
      >
        Integer (n = 0)
      </button>
    </div>
    <p class="mt-2 font-mono text-[11px] text-slate-400">
      range [{{ fmt(range.min) }}, {{ fmt(range.max) }}] · LSB {{ fmt(range.lsb) }}
    </p>

    <div class="mt-3">
      <Segmented v-model="config.scale" label="Scaling" :options="SCALE_OPTIONS" />
      <p class="mt-1 text-[11px] leading-snug text-slate-400">{{ SCALE_HINTS[config.scale] }}</p>
    </div>
  </Panel>
</template>
