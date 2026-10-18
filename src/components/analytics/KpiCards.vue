<script setup lang="ts">
import { computed } from 'vue'
import { useLutStore } from '../../composables/useLutStore'
import { fmtBits, fmtBytes, fmtDb, fmtInt } from '../../utils/format'

const { result } = useLutStore()

interface Kpi {
  label: string
  value: string
  unit: string
  sub: string
  tone?: 'bad' | 'good'
}

const cards = computed<Kpi[]>(() => {
  const { metrics: m, cfg } = result.value
  const ideal = 6.02 * cfg.width + 1.76
  return [
    { label: 'SQNR', value: fmtDb(m.sqnrDb), unit: 'dB', sub: `ideal ${ideal.toFixed(2)} dB @ ${cfg.width}b` },
    { label: 'ENOB', value: fmtBits(m.enob), unit: 'bits', sub: `of ${cfg.width} stored bits` },
    {
      label: 'SFDR',
      value: Number.isFinite(m.sfdrDb) || Number.isNaN(m.sfdrDb) ? fmtDb(m.sfdrDb) : '> 300',
      unit: 'dBc',
      sub: 'fundamental vs worst spur',
    },
    {
      label: 'Memory',
      value: fmtBytes(m.ramBytes),
      unit: '',
      sub: `${fmtInt(m.ramBits)} bits · ${m.bram18} × RAMB18`,
    },
    {
      label: 'Clipped',
      value: fmtInt(m.clipped),
      unit: m.clipped === 1 ? 'word' : 'words',
      sub: m.clipped ? `${cfg.overflow === 'saturate' ? 'saturated' : 'wrapped'} — see inspector` : 'no overflow',
      tone: m.clipped ? 'bad' : 'good',
    },
  ]
})
</script>

<template>
  <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-5">
    <div
      v-for="c in cards"
      :key="c.label"
      class="rounded-lg border bg-slate-900/60 px-3 py-2"
      :class="c.tone === 'bad' ? 'border-rose-500/60' : 'border-slate-800'"
    >
      <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{{ c.label }}</div>
      <div class="mt-0.5 flex items-baseline gap-1">
        <span
          class="font-mono text-xl font-semibold tabular-nums"
          :class="c.tone === 'bad' ? 'text-rose-400' : c.tone === 'good' ? 'text-emerald-300' : 'text-slate-100'"
        >{{ c.value }}</span>
        <span class="text-xs text-slate-400">{{ c.unit }}</span>
      </div>
      <div class="truncate text-[11px] text-slate-400" :title="c.sub">{{ c.sub }}</div>
    </div>
  </div>
</template>
