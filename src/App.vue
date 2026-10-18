<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <!-- Keyed by path so each SEO route re-resolves its preset; query-only updates don't remount. -->
  <RouterView :key="$route.path" />
</template>
