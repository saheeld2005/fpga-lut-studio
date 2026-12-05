<script setup lang="ts">
// Crawlable explanatory copy shown below the workbench (same text is baked into the static HTML).
import type { ArticleSection } from '../../routes/content'

defineProps<{ sections: readonly ArticleSection[] }>()
</script>

<template>
  <article v-if="sections.length" aria-label="About this tool" class="border-t border-slate-800 bg-slate-950 px-4 py-6">
    <div class="mx-auto grid max-w-6xl gap-6 md:grid-cols-2">
      <section v-for="s in sections" :key="s.heading">
        <h2 class="mb-2 text-sm font-semibold text-slate-100">{{ s.heading }}</h2>
        <p v-for="(p, i) in s.paragraphs" :key="i" class="mb-2 text-sm leading-relaxed text-slate-400">{{ p }}</p>
      </section>
    </div>
  </article>
</template>
