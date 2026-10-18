<script setup lang="ts">
import { computed, useId } from 'vue'
import { useLutStore } from '../../composables/useLutStore'
import { EXPR_FUNCTION_NAMES } from '../../engine/expr/compile'
import Panel from '../ui/Panel.vue'

const { config, inputError } = useLutStore()
const id = useId()

const EXAMPLES = [
  'sin(2*pi*t)',
  'sin(2*pi*t) + 0.3*sin(6*pi*t)',
  'sinc(16*(t - 0.5))',
  'exp(-5*t)',
  '2*t - 1',
  'sqrt(t)',
]

const error = computed(() => inputError.value?.message ?? null)
const caret = computed(() => {
  const pos = inputError.value?.pos ?? null
  return pos !== null ? ' '.repeat(Math.max(0, pos)) + '^' : ''
})
</script>

<template>
  <Panel title="Custom formula">
    <label :for="id" class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">
      x(t) =
    </label>
    <input
      :id="id"
      v-model="config.formula"
      type="text"
      spellcheck="false"
      autocomplete="off"
      maxlength="500"
      class="w-full rounded-md border bg-slate-950 px-2 py-1.5 font-mono text-sm text-slate-100 outline-none"
      :class="error ? 'border-rose-500 focus:border-rose-400' : 'border-slate-700 focus:border-cyan-500'"
      :aria-invalid="!!error"
      :aria-describedby="`${id}-err`"
    />
    <div :id="`${id}-err`" aria-live="polite">
      <template v-if="error">
        <pre class="overflow-hidden px-2 font-mono text-sm leading-tight text-rose-400">{{ caret }}</pre>
        <p class="text-xs text-rose-400">{{ error }}</p>
      </template>
    </div>

    <div class="mt-2 flex flex-wrap gap-1">
      <button
        v-for="ex in EXAMPLES"
        :key="ex"
        type="button"
        class="rounded border border-slate-700 px-1.5 py-0.5 font-mono text-[11px] text-slate-300 hover:border-cyan-600 hover:text-cyan-200"
        @click="config.formula = ex"
      >
        {{ ex }}
      </button>
    </div>

    <details class="mt-2 text-xs text-slate-400">
      <summary class="cursor-pointer select-none text-slate-300">Syntax reference</summary>
      <p class="mt-1">
        Variables: <code class="text-cyan-300">k</code> (address), <code class="text-cyan-300">N</code> (depth),
        <code class="text-cyan-300">t</code> = k/N ∈ [0, 1). Constants: <code class="text-cyan-300">pi</code>,
        <code class="text-cyan-300">e</code>. Operators: <code>+ - * / % ^</code>.
      </p>
      <p class="mt-1 font-mono text-[11px] leading-relaxed text-slate-300">{{ EXPR_FUNCTION_NAMES.join(' · ') }}</p>
    </details>
  </Panel>
</template>
