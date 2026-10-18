<script setup lang="ts">
// Windowed address-by-address table. Only visible rows are rendered, so 65,536 words stay smooth.
import { computed, ref, useId } from 'vue'
import { useLutStore } from '../../composables/useLutStore'
import { addrHex, toBin, toHex } from '../../engine/export/radix'
import { fmtReal } from '../../utils/format'
import Panel from '../ui/Panel.vue'

const ROW_H = 24
const VIEW_H = 312
const OVERSCAN = 6
const GRID = 'grid grid-cols-[56px_96px_88px_72px_minmax(120px,1fr)_64px] gap-x-2'

const { result, selectedIndex } = useLutStore()
const scroller = ref<HTMLDivElement>()
const scrollTop = ref(0)
const jump = ref('')
const jumpId = useId()

const depth = computed(() => result.value.cfg.depth)
const clippedFlags = computed(() => {
  const flags = new Uint8Array(depth.value)
  for (const i of result.value.quant.clippedIdx) flags[i] = 1
  return flags
})

const rows = computed(() => {
  const r = result.value
  const n = depth.value
  const w = r.cfg.width
  const start = Math.max(0, Math.floor(scrollTop.value / ROW_H) - OVERSCAN)
  const end = Math.min(n, Math.ceil((scrollTop.value + VIEW_H) / ROW_H) + OVERSCAN)
  const out = []
  for (let i = start; i < end; i++) {
    const code = r.quant.ints[i]
    out.push({
      i,
      addr: addrHex(i, n),
      ideal: fmtReal(r.ideal[i]),
      code,
      hex: toHex(code, w),
      bin: toBin(code, w),
      err: (r.error[i] * r.quant.scale).toFixed(3),
      clipped: clippedFlags.value[i] === 1,
    })
  }
  return out
})

function onScroll(): void {
  scrollTop.value = scroller.value?.scrollTop ?? 0
}

function select(i: number): void {
  selectedIndex.value = selectedIndex.value === i ? null : i
}

/** Accepts decimal ("100"), 0x-hex ("0x64") or Verilog-style hex ("h64"). */
function goTo(): void {
  const s = jump.value.trim().toLowerCase()
  const i = /^(0x|h)[0-9a-f]+$/.test(s) ? parseInt(s.replace(/^(0x|h)/, ''), 16) : /^\d+$/.test(s) ? +s : NaN
  if (!Number.isInteger(i) || i < 0 || i >= depth.value) return
  selectedIndex.value = i
  scroller.value?.scrollTo({ top: Math.max(0, i * ROW_H - VIEW_H / 2) })
}
</script>

<template>
  <Panel title="Memory inspector">
    <template #actions>
      <form class="flex items-center gap-1" @submit.prevent="goTo">
        <label :for="jumpId" class="text-[11px] text-slate-400">Go to</label>
        <input
          :id="jumpId"
          v-model="jump"
          type="text"
          placeholder="0x40"
          spellcheck="false"
          class="w-20 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono text-xs text-slate-100 outline-none focus:border-cyan-500"
        />
      </form>
    </template>

    <div
      ref="scroller"
      class="overflow-auto rounded-md border border-slate-800 bg-slate-950 font-mono text-[12px]"
      :style="{ height: `${VIEW_H}px` }"
      role="table"
      aria-label="Memory contents"
      @scroll.passive="onScroll"
    >
      <div class="min-w-max">
        <div
          role="row"
          :class="GRID"
          class="sticky top-0 z-10 border-b border-slate-800 bg-slate-900 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400"
        >
          <span role="columnheader">Addr</span>
          <span role="columnheader">Ideal</span>
          <span role="columnheader" class="text-right">Int</span>
          <span role="columnheader">Hex</span>
          <span role="columnheader">Bin</span>
          <span role="columnheader" class="text-right">Err LSB</span>
        </div>
        <div class="relative" :style="{ height: `${depth * ROW_H}px` }">
          <div
            v-for="row in rows"
            :key="row.i"
            role="row"
            tabindex="0"
            :class="[
              GRID,
              selectedIndex === row.i ? 'bg-pink-500/20' : row.clipped ? 'bg-rose-500/10' : 'hover:bg-slate-800/60',
            ]"
            class="absolute inset-x-0 cursor-pointer items-center px-2"
            :style="{ top: `${row.i * ROW_H}px`, height: `${ROW_H}px` }"
            @click="select(row.i)"
            @keydown.enter="select(row.i)"
          >
            <span role="cell" class="text-slate-400">{{ row.addr }}</span>
            <span role="cell" class="text-sky-300">{{ row.ideal }}</span>
            <span role="cell" class="text-right text-amber-300">{{ row.code }}</span>
            <span role="cell" class="text-slate-200">{{ row.hex }}</span>
            <span role="cell" class="text-slate-400">{{ row.bin }}</span>
            <span role="cell" class="text-right" :class="row.clipped ? 'font-bold text-rose-400' : 'text-violet-300'">
              {{ row.clipped ? 'CLIP' : row.err }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </Panel>
</template>
