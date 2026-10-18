<script setup lang="ts">
import { nextTick, ref, useId } from 'vue'

const props = withDefaults(
  defineProps<{
    label: string
    modelValue: number
    min?: number
    max?: number
    step?: number | 'any'
    suffix?: string
    /** Emit on every keystroke instead of on blur / Enter. */
    live?: boolean
    disabled?: boolean
  }>(),
  { step: 'any', live: false, disabled: false },
)
const emit = defineEmits<{ 'update:modelValue': [value: number] }>()
const id = useId()
const input = ref<HTMLInputElement>()

async function commit(): Promise<void> {
  const el = input.value
  if (!el) return
  const v = el.value.trim() === '' ? NaN : Number(el.value)
  if (Number.isFinite(v)) emit('update:modelValue', v)
  // Re-sync with the (possibly clamped) store value.
  await nextTick()
  if (el && document.activeElement !== el) el.value = String(props.modelValue)
}

function onInput(): void {
  if (props.live) void commit()
}
</script>

<template>
  <label :for="id" class="block min-w-0">
    <span class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">{{ label }}</span>
    <span class="relative block">
      <input
        :id="id"
        ref="input"
        type="number"
        inputmode="decimal"
        :value="modelValue"
        :min="min"
        :max="max"
        :step="step"
        :disabled="disabled"
        class="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-sm text-slate-100 outline-none focus:border-cyan-500 disabled:opacity-50"
        :class="suffix ? 'pr-9' : ''"
        @input="onInput"
        @change="commit"
        @blur="commit"
      />
      <span
        v-if="suffix"
        class="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400"
      >{{ suffix }}</span>
    </span>
  </label>
</template>
