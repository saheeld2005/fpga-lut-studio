<script setup lang="ts">
import { computed } from 'vue'
import { useLutStore } from '../../composables/useLutStore'
import type { WaveformKind } from '../../engine/types'
import NumberField from '../ui/NumberField.vue'
import Panel from '../ui/Panel.vue'

const { config } = useLutStore()

const KINDS: { id: WaveformKind; label: string }[] = [
  { id: 'sine', label: 'Sine' },
  { id: 'cosine', label: 'Cosine' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'sawtooth', label: 'Sawtooth' },
  { id: 'sinc', label: 'Sinc / FIR' },
  { id: 'sigmoid', label: 'Sigmoid' },
  { id: 'tanh', label: 'Tanh' },
  { id: 'formula', label: 'f(t) Formula' },
  { id: 'csv', label: 'CSV Import' },
]

const isPreset = computed(() => config.waveform !== 'formula' && config.waveform !== 'csv')
const isPeriodic = computed(() => ['sine', 'cosine', 'triangle', 'sawtooth'].includes(config.waveform))
const usesGain = computed(() => config.waveform === 'sigmoid' || config.waveform === 'tanh')
</script>

<template>
  <Panel title="Waveform">
    <div class="grid grid-cols-3 gap-1">
      <button
        v-for="k in KINDS"
        :key="k.id"
        type="button"
        :aria-pressed="config.waveform === k.id"
        class="rounded-md border px-1.5 py-1.5 text-xs font-medium transition-colors"
        :class="
          config.waveform === k.id
            ? 'border-cyan-500 bg-cyan-500/15 text-cyan-200'
            : 'border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
        "
        @click="config.waveform = k.id"
      >
        {{ k.label }}
      </button>
    </div>

    <div v-if="isPreset" class="mt-3 grid grid-cols-2 gap-2">
      <template v-if="isPeriodic">
        <NumberField v-model="config.params.cycles" label="Cycles" :step="1" live />
        <NumberField v-model="config.params.phase" label="Phase" suffix="deg" :step="15" live />
      </template>
      <NumberField
        v-if="config.waveform === 'sinc'"
        v-model="config.params.cutoff"
        label="Cutoff (fc/fs)"
        :min="0.0001"
        :max="0.5"
        :step="0.01"
        live
      />
      <NumberField v-if="usesGain" v-model="config.params.gain" label="Input span ±" :min="0.001" :step="1" live />
      <NumberField v-model="config.params.amplitude" label="Amplitude" :step="0.05" live />
      <NumberField v-model="config.params.offset" label="DC offset" :step="0.05" live />
    </div>
  </Panel>
</template>
