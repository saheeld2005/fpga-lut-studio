// Optional, cookieless Cloudflare Web Analytics. Injected into index.html at build time only when
// VITE_CF_ANALYTICS_TOKEN is set (e.g. in Netlify's environment), so local builds and forks ship no
// tracking script. Counts anonymous page views only: no cookies, no personal data, nothing the user
// enters in the tool. seoPages() later copies the tag into every route page and 404.html.

import type { Plugin } from 'vite'

const BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js'

/** Cloudflare beacon tokens are 32 hex characters; anything else is rejected rather than injected. */
export function isValidToken(token: string): boolean {
  return /^[a-f0-9]{32}$/i.test(token)
}

export function beaconTag(token: string): string {
  const config = JSON.stringify({ token, spa: true })
  return `<script defer src="${BEACON_SRC}" data-cf-beacon='${config}'></script>`
}

export function cloudflareAnalytics(): Plugin {
  let token = ''
  return {
    name: 'lut-studio-analytics',
    apply: 'build',
    configResolved(config) {
      token = String(config.env.VITE_CF_ANALYTICS_TOKEN ?? '').trim()
      if (token && !isValidToken(token)) {
        config.logger.warn('VITE_CF_ANALYTICS_TOKEN is not a 32-character hex token; analytics disabled.')
        token = ''
      }
    },
    transformIndexHtml(html) {
      return token ? html.replace('</body>', `  ${beaconTag(token)}\n  </body>`) : html
    },
  }
}
