/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { seoPages } from './build/seoPages'

export default defineConfig({
  plugins: [vue(), tailwindcss(), seoPages()],
  test: {
    include: ['tests/**/*.spec.ts'],
    environment: 'node',
  },
})
