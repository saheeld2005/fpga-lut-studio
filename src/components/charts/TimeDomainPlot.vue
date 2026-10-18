<script setup lang="ts">
// Ideal vs quantized waveform (top) and quantization error in LSBs (bottom), cursor-synced.
import uPlot from 'uplot'
import { computed } from 'vue'
import { useLutStore } from '../../composables/useLutStore'
import { addrHex } from '../../engine/export/radix'
import Panel from '../ui/Panel.vue'
import { COLORS, axis, indexAxis, type ChartMarker } from './chartTheme'
import UPlotChart from './UPlotChart.vue'

const { result, selectedIndex } = useLutStore()
const MAX_CLIP_MARKERS = 64

const sync = { key: 'lut-time', setSeries: false }

const topOptions: Omit<uPlot.Options, 'width' | 'height'> = {
  cursor: { sync, drag: { x: true, y: false } },
  scales: { x: { time: false } },
  series: [
    { label: 'Addr' },
    { label: 'Ideal', stroke: COLORS.ideal, width: 1.5 },
    { label: 'Quantized', stroke: COLORS.quant, width: 1, paths: uPlot.paths.stepped?.({ align: 1 }) },
  ],
  axes: [axis(), axis('Value', { size: 60 })],
}

const errOptions: Omit<uPlot.Options, 'width' | 'height'> = {
  cursor: { sync, drag: { x: true, y: false } },
  scales: { x: { time: false } },
  series: [{ label: 'Addr' }, { label: 'Error (LSB)', stroke: COLORS.error, width: 1 }],
  axes: [axis('Address'), axis('LSB', { size: 60 })],
}

const topData = computed<uPlot.AlignedData>(() => {
  const r = result.value
  return [indexAxis(r.ideal.length), r.ideal, r.quant.real]
})

const errData = computed<uPlot.AlignedData>(() => {
  const r = result.value
  const scale = r.quant.scale
  return [indexAxis(r.error.length), r.error.map((e) => e * scale)]
})

const markers = computed<ChartMarker[]>(() => {
  const r = result.value
  const out: ChartMarker[] = []
  const clipped = r.quant.clippedIdx
  if (clipped.length <= MAX_CLIP_MARKERS) {
    for (const i of clipped) out.push({ x: i, color: COLORS.clip })
  }
  const sel = selectedIndex.value
  if (sel !== null && sel < r.cfg.depth) {
    out.push({ x: sel, color: COLORS.select, label: `@${addrHex(sel, r.cfg.depth)}` })
  }
  return out
})
</script>

<template>
  <Panel title="Time domain">
    <template #actions>
      <span class="text-[11px] text-slate-400">drag to zoom · double-click to reset</span>
    </template>
    <UPlotChart :options="topOptions" :data="topData" :height="220" :markers="markers" />
    <UPlotChart :options="errOptions" :data="errData" :height="140" :markers="markers" />
  </Panel>
</template>
