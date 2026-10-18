<script setup lang="ts" generic="T extends string | number">
import type { SegmentOption } from './types'

defineProps<{
  label?: string
  options: SegmentOption<T>[]
  modelValue: T
}>()
const emit = defineEmits<{ 'update:modelValue': [value: T] }>()
</script>

<template>
  <div class="min-w-0">
    <span v-if="label" class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">
      {{ label }}
    </span>
    <div role="radiogroup" :aria-label="label" class="flex flex-wrap gap-1 rounded-md bg-slate-950 p-0.5">
      <button
        v-for="opt in options"
        :key="String(opt.value)"
        type="button"
        role="radio"
        :aria-checked="opt.value === modelValue"
        :title="opt.title"
        class="flex-1 whitespace-nowrap rounded px-2 py-1 text-xs font-medium transition-colors"
        :class="
          opt.value === modelValue
            ? 'bg-cyan-700 text-white shadow'
            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
        "
        @click="emit('update:modelValue', opt.value)"
      >
        {{ opt.label }}
      </button>
    </div>
  </div>
</template>
