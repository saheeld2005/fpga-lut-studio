<script setup lang="ts">
// Generic uPlot wrapper: responsive width, data updates without re-creation, vertical markers.
import uPlot from 'uplot'
import 'uplot/dist/uPlot.min.css'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ChartMarker } from './chartTheme'

const props = defineProps<{
  options: Omit<uPlot.Options, 'width' | 'height'>
  data: uPlot.AlignedData
  height: number
  markers?: ChartMarker[]
}>()

const el = ref<HTMLDivElement>()
let chart: uPlot | null = null
let ro: ResizeObserver | null = null

function markerPlugin(): uPlot.Plugin {
  return {
    hooks: {
      draw: [
        (u) => {
          const markers = props.markers
          if (!markers?.length) return
          const { ctx, bbox } = u
          const dpr = devicePixelRatio || 1
          ctx.save()
          ctx.lineWidth = dpr
          ctx.font = `${10 * dpr}px ui-monospace, monospace`
          for (const m of markers) {
            const x = Math.round(u.valToPos(m.x, 'x', true))
            if (x < bbox.left || x > bbox.left + bbox.width) continue
            ctx.strokeStyle = m.color
            ctx.setLineDash([4 * dpr, 3 * dpr])
            ctx.beginPath()
            ctx.moveTo(x, bbox.top)
            ctx.lineTo(x, bbox.top + bbox.height)
            ctx.stroke()
            if (m.label) {
              ctx.fillStyle = m.color
              const w = ctx.measureText(m.label).width
              const right = x + 4 * dpr + w > bbox.left + bbox.width
              ctx.fillText(m.label, right ? x - 4 * dpr - w : x + 4 * dpr, bbox.top + 12 * dpr)
            }
          }
          ctx.restore()
        },
      ],
    },
  }
}

function width(): number {
  return Math.max(200, el.value?.clientWidth ?? 0)
}

function create(): void {
  chart?.destroy()
  chart = null
  if (!el.value) return
  const opts: uPlot.Options = {
    ...props.options,
    width: width(),
    height: props.height,
    plugins: [...(props.options.plugins ?? []), markerPlugin()],
  }
  chart = new uPlot(opts, props.data, el.value)
  // Time-to-first-chart marker (ms since navigation start), read via performance.getEntriesByName.
  if (!performance.getEntriesByName('lut:first-chart').length) performance.mark('lut:first-chart')
}

onMounted(() => {
  create()
  ro = new ResizeObserver(() => {
    if (chart && el.value && el.value.clientWidth > 0) chart.setSize({ width: width(), height: props.height })
  })
  if (el.value) ro.observe(el.value)
})

onBeforeUnmount(() => {
  ro?.disconnect()
  chart?.destroy()
  chart = null
})

watch(
  () => props.data,
  (data) => {
    if (!chart) return
    if (data.length !== chart.data.length) create()
    else chart.setData(data)
  },
)
watch(() => props.options, create)
watch(() => props.markers, () => chart?.redraw(false), { deep: true })
</script>

<template>
  <div ref="el" class="uplot-host w-full min-w-0" />
</template>

<style>
.uplot-host .u-legend {
  font-size: 11px;
  color: #cbd5e1;
}
.uplot-host .u-legend .u-marker {
  width: 10px;
  height: 3px;
}
.uplot-host .u-select {
  background: rgba(56, 189, 248, 0.12);
}
</style>
