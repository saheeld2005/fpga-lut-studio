<script setup lang="ts">
// Single-sided FFT magnitude of the quantized table in dBFS, with fundamental / worst-spur markers.
import type uPlot from 'uplot'
import { computed } from 'vue'
import { useLutStore } from '../../composables/useLutStore'
import { DB_FLOOR } from '../../engine/dsp/fft'
import Panel from '../ui/Panel.vue'
import { COLORS, axis, indexAxis, type ChartMarker } from './chartTheme'
import UPlotChart from './UPlotChart.vue'

const { result } = useLutStore()

const options: Omit<uPlot.Options, 'width' | 'height'> = {
  cursor: { drag: { x: true, y: false } },
  scales: {
    x: { time: false },
    y: { range: (_u, min) => [Math.floor(min / 20) * 20, 10] },
  },
  series: [
    { label: 'Bin' },
    {
      label: 'dBFS',
      stroke: COLORS.spectrum,
      width: 1,
      fill: 'rgba(52, 211, 153, 0.10)',
      fillTo: (u) => u.scales.y.min ?? DB_FLOOR,
      value: (_u, v) => (v == null ? '—' : v.toFixed(1)),
    },
  ],
  axes: [axis('FFT bin (cycles per table)'), axis('dBFS', { size: 50 })],
}

/** Clamp numerically-empty bins to just below the visible noise floor so they don't squash the plot. */
const data = computed<uPlot.AlignedData>(() => {
  const s = result.value.spectrum
  let lowest = 0
  for (const v of s.dbfs) if (v > DB_FLOOR && v < lowest) lowest = v
  const floor = Math.max(DB_FLOOR, lowest - 10)
  return [indexAxis(s.dbfs.length), s.dbfs.map((v) => Math.max(v, floor))]
})

const markers = computed<ChartMarker[]>(() => {
  const s = result.value.spectrum
  const out: ChartMarker[] = []
  if (s.fundamentalBin) out.push({ x: s.fundamentalBin, color: COLORS.fundamental, label: 'fund' })
  if (s.spurBin) out.push({ x: s.spurBin, color: COLORS.spur, label: 'max spur' })
  return out
})

const subtitle = computed(() => {
  const { fftSize } = result.value.spectrum
  return `${fftSize.toLocaleString('en-US')}-point FFT · rectangular window`
})
</script>

<template>
  <Panel title="Frequency domain">
    <template #actions>
      <span class="text-[11px] text-slate-400">{{ subtitle }}</span>
    </template>
    <UPlotChart :options="options" :data="data" :height="220" :markers="markers" />
  </Panel>
</template>
