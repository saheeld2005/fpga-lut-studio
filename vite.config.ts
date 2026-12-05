/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { cloudflareAnalytics } from './build/analytics'
import { seoPages } from './build/seoPages'

export default defineConfig({
  plugins: [vue(), tailwindcss(), cloudflareAnalytics(), seoPages()],
  test: {
    include: ['tests/**/*.spec.ts'],
    environment: 'node',
  },
})
