<script setup lang="ts">
import { useLutStore } from '../../composables/useLutStore'
import CsvImport from './CsvImport.vue'
import DimensionControls from './DimensionControls.vue'
import FormatControls from './FormatControls.vue'
import FormulaInput from './FormulaInput.vue'
import QuantModeControls from './QuantModeControls.vue'
import WaveformPicker from './WaveformPicker.vue'

const { config } = useLutStore()
</script>

<template>
  <div class="space-y-3">
    <WaveformPicker />
    <FormulaInput v-if="config.waveform === 'formula'" />
    <CsvImport v-else-if="config.waveform === 'csv'" />
    <DimensionControls />
    <FormatControls />
    <QuantModeControls />
  </div>
</template>
