<script setup lang="ts">
// Per-format exporter options, bound directly to the store's exportOptions.
import { useLutStore } from '../../composables/useLutStore'
import type { MemOptions, MifOptions, VerilogOptions } from '../../engine/export'
import NumberField from '../ui/NumberField.vue'
import Segmented from '../ui/Segmented.vue'
import type { SegmentOption } from '../ui/types'

const { activeExporter, exportOptions: o } = useLutStore()

const COE_RADIX: SegmentOption<2 | 10 | 16>[] = [
  { value: 16, label: 'Hex' },
  { value: 10, label: 'Dec' },
  { value: 2, label: 'Bin' },
]
const MIF_RADIX: SegmentOption<MifOptions['dataRadix']>[] = [
  { value: 'HEX', label: 'HEX' },
  { value: 'BIN', label: 'BIN' },
  { value: 'DEC', label: 'DEC', title: 'Signed decimal' },
  { value: 'UNS', label: 'UNS', title: 'Unsigned decimal of the bit pattern' },
]
const MEM_RADIX: SegmentOption<MemOptions['radix']>[] = [
  { value: 'hex', label: '$readmemh' },
  { value: 'bin', label: '$readmemb' },
]
const MEM_ADDR: SegmentOption<MemOptions['addrMarkers']>[] = [
  { value: 'none', label: 'No @addr' },
  { value: 'start', label: '@0 once' },
  { value: 'every', label: '@addr each' },
]
const VERILOG_TPL: SegmentOption<VerilogOptions['template']>[] = [
  { value: 'bram', label: 'Sync BRAM', title: 'always @(posedge clk) — infers Block RAM' },
  { value: 'lut', label: 'Comb. LUT', title: 'always @(*) — distributed LUT ROM' },
]
const C_RADIX: SegmentOption<'dec' | 'hex'>[] = [
  { value: 'dec', label: 'Decimal' },
  { value: 'hex', label: 'Hex' },
]

const textClass =
  'w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-sm text-slate-100 outline-none focus:border-cyan-500'
const labelClass = 'mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400'
</script>

<template>
  <div class="grid gap-2">
    <Segmented v-if="activeExporter === 'coe'" v-model="o.coe.radix" label="Radix" :options="COE_RADIX" />

    <Segmented v-else-if="activeExporter === 'mif'" v-model="o.mif.dataRadix" label="Data radix" :options="MIF_RADIX" />

    <template v-else-if="activeExporter === 'mem'">
      <Segmented v-model="o.mem.radix" label="Word radix" :options="MEM_RADIX" />
      <Segmented v-model="o.mem.addrMarkers" label="Address markers" :options="MEM_ADDR" />
    </template>

    <template v-else-if="activeExporter === 'verilog'">
      <Segmented v-model="o.verilog.template" label="Template" :options="VERILOG_TPL" />
      <label class="block">
        <span :class="labelClass">Module name</span>
        <input v-model="o.verilog.moduleName" type="text" spellcheck="false" maxlength="64" :class="textClass" />
      </label>
    </template>

    <template v-else-if="activeExporter === 'cheader'">
      <div class="grid grid-cols-2 gap-2">
        <label class="block">
          <span :class="labelClass">Array name</span>
          <input v-model="o.cheader.arrayName" type="text" spellcheck="false" maxlength="64" :class="textClass" />
        </label>
        <NumberField v-model="o.cheader.valuesPerLine" label="Values / line" :min="1" :max="64" :step="1" />
      </div>
      <Segmented v-model="o.cheader.radix" label="Literal radix" :options="C_RADIX" />
      <div class="flex flex-wrap gap-4 text-xs text-slate-300">
        <label class="flex items-center gap-1.5">
          <input v-model="o.cheader.progmem" type="checkbox" class="accent-cyan-500" />
          PROGMEM (AVR flash)
        </label>
        <label class="flex items-center gap-1.5">
          <input v-model="o.cheader.aligned" type="checkbox" class="accent-cyan-500" />
          <code>aligned(4)</code>
        </label>
      </div>
    </template>
  </div>
</template>
