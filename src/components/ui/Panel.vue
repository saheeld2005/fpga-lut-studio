<script setup lang="ts">
defineProps<{ title?: string }>()
</script>

<template>
  <section class="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
    <header v-if="title || $slots.actions" class="mb-2 flex items-center justify-between gap-2">
      <h2 class="text-xs font-semibold uppercase tracking-wider text-slate-300">{{ title }}</h2>
      <slot name="actions" />
    </header>
    <slot />
  </section>
</template>
