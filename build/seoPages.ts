// Build-time SEO: after Vite writes dist/, emit one static HTML file per route with the right
// <title>, description, canonical / Open Graph tags and a crawlable H1 + intro inside #app
// (Vue replaces it on mount). Also emits 404.html (SPA fallback), robots.txt and sitemap.xml.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { ROUTES, canonicalPath, type RouteDef } from '../src/routes/registry'

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function renderRouteHtml(template: string, def: RouteDef, siteUrl: string): string {
  const url = siteUrl ? `${siteUrl}${canonicalPath(def.path)}` : ''
  const head = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${esc(def.title)}" />`,
    `<meta property="og:description" content="${esc(def.description)}" />`,
    `<meta name="twitter:card" content="summary" />`,
    ...(url ? [`<meta property="og:url" content="${esc(url)}" />`, `<link rel="canonical" href="${esc(url)}" />`] : []),
  ].join('\n    ')
  const body =
    `<div id="app"><main style="padding:1rem;font-family:system-ui,sans-serif">` +
    `<h1>${esc(def.h1)}</h1><p>${esc(def.intro)}</p>` +
    `<noscript>This tool runs entirely in your browser and needs JavaScript enabled.</noscript>` +
    `</main></div>`
  return template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(def.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(def.description)}" />`)
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="app"></div>', body)
}

function sitemap(siteUrl: string): string {
  const urls = ROUTES.map((r) => `  <url><loc>${esc(siteUrl + canonicalPath(r.path))}</loc></url>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

export function seoPages(): Plugin {
  let siteUrl = ''
  let outDir = 'dist'
  return {
    name: 'lut-studio-seo-pages',
    apply: 'build',
    configResolved(config) {
      siteUrl = String(config.env.VITE_SITE_URL ?? '').replace(/\/+$/, '')
      outDir = join(config.root, config.build.outDir)
    },
    closeBundle() {
      const template = readFileSync(join(outDir, 'index.html'), 'utf8')
      for (const def of ROUTES) {
        const html = renderRouteHtml(template, def, siteUrl)
        if (def.path === '/') {
          writeFileSync(join(outDir, 'index.html'), html)
          writeFileSync(join(outDir, '404.html'), html)
        } else {
          const dir = join(outDir, def.path.slice(1))
          mkdirSync(dir, { recursive: true })
          writeFileSync(join(dir, 'index.html'), html)
        }
      }
      const robots = ['User-agent: *', 'Allow: /', ...(siteUrl ? [`Sitemap: ${siteUrl}/sitemap.xml`] : [])]
      writeFileSync(join(outDir, 'robots.txt'), robots.join('\n') + '\n')
      if (siteUrl) writeFileSync(join(outDir, 'sitemap.xml'), sitemap(siteUrl))
      else this.warn('VITE_SITE_URL is not set: sitemap.xml and canonical URLs were skipped.')
    },
  }
}
