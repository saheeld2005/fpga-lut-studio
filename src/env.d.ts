/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public origin used for canonical URLs and the sitemap, e.g. https://lutstudio.example.com */
  readonly VITE_SITE_URL?: string
  /** Optional Cloudflare Web Analytics token; read at build time by build/analytics.ts. */
  readonly VITE_CF_ANALYTICS_TOKEN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
}
