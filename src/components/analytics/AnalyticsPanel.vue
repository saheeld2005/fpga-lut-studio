<script setup lang="ts">
import { useLutStore } from '../../composables/useLutStore'
import SpectrumPlot from '../charts/SpectrumPlot.vue'
import TimeDomainPlot from '../charts/TimeDomainPlot.vue'
import KpiCards from './KpiCards.vue'

const { result, inputError } = useLutStore()
</script>

<template>
  <div class="space-y-3">
    <div v-if="inputError || result.warnings.length" class="space-y-1" aria-live="polite">
      <p
        v-if="inputError"
        class="rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300"
      >
        {{ inputError.message }}. Showing the last valid table.
      </p>
      <p
        v-for="w in result.warnings"
        :key="w"
        class="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200"
      >
        {{ w }}
      </p>
    </div>
    <KpiCards />
    <TimeDomainPlot />
    <SpectrumPlot />
  </div>
</template>
