// Build-time SEO: after Vite writes dist/, emit one static HTML file per route with the right
// <title>, description, canonical / Open Graph / Twitter tags, WebApplication JSON-LD and the
// route's crawlable H1, intro and article copy inside #app (Vue replaces it on mount).
// Also emits a noindex 404.html, _redirects (alias 301s), robots.txt and sitemap.xml.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { contentFor } from '../src/routes/content'
import { ROUTE_ALIASES, ROUTES, canonicalPath, type RouteDef } from '../src/routes/registry'

export const OG_IMAGE = { path: '/og-image.png', width: 1200, height: 630 }
const OG_ALT = 'FPGA LUT Studio workbench showing a quantized sine LUT, its error, FFT spectrum and .coe export'

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** schema.org WebApplication; `<` is escaped so the JSON can never close its <script> tag. */
export function jsonLd(def: RouteDef, url: string): string {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: def.h1,
    description: def.description,
    ...(url ? { url } : {}),
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Any (runs in a web browser)',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    license: 'https://www.apache.org/licenses/LICENSE-2.0',
  }
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

function articleHtml(def: RouteDef): string {
  return contentFor(def.name)
    .map((s) => `<h2>${esc(s.heading)}</h2>` + s.paragraphs.map((p) => `<p>${esc(p)}</p>`).join(''))
    .join('')
}

export function renderRouteHtml(template: string, def: RouteDef, siteUrl: string): string {
  const url = siteUrl ? `${siteUrl}${canonicalPath(def.path)}` : ''
  const image = `${siteUrl}${OG_IMAGE.path}`
  const head = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="FPGA LUT Studio" />`,
    `<meta property="og:title" content="${esc(def.title)}" />`,
    `<meta property="og:description" content="${esc(def.description)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:image:width" content="${OG_IMAGE.width}" />`,
    `<meta property="og:image:height" content="${OG_IMAGE.height}" />`,
    `<meta property="og:image:alt" content="${esc(OG_ALT)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    ...(url ? [`<meta property="og:url" content="${esc(url)}" />`, `<link rel="canonical" href="${esc(url)}" />`] : []),
    `<script type="application/ld+json">${jsonLd(def, url)}</script>`,
  ].join('\n    ')
  const body =
    `<div id="app"><main style="padding:1rem;font-family:system-ui,sans-serif;max-width:60rem">` +
    `<h1>${esc(def.h1)}</h1><p>${esc(def.intro)}</p>${articleHtml(def)}` +
    `<noscript>This tool runs entirely in your browser and needs JavaScript enabled.</noscript>` +
    `</main></div>`
  return template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(def.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(def.description)}" />`)
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="app"></div>', body)
}

/** Served with a real 404 status by static hosts; the app then routes the visitor to the home page. */
export function renderNotFoundHtml(template: string): string {
  return template
    .replace(/<title>[\s\S]*?<\/title>/, '<title>Page not found · FPGA LUT Studio</title>')
    .replace('</head>', '    <meta name="robots" content="noindex" />\n  </head>')
    .replace(
      '<div id="app"></div>',
      '<div id="app"><main style="padding:1rem;font-family:system-ui,sans-serif">' +
        '<h1>Page not found</h1><p><a href="/">Go to FPGA LUT Studio</a></p></main></div>',
    )
}

/** Netlify-style _redirects: permanent redirects for alias slugs (with and without trailing slash). */
export function redirectsFile(): string {
  const lines = Object.entries(ROUTE_ALIASES).flatMap(([from, to]) => [
    `${from}  ${canonicalPath(to)}  301`,
    `${canonicalPath(from)}  ${canonicalPath(to)}  301`,
  ])
  return lines.join('\n') + '\n'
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
        const dir = def.path === '/' ? outDir : join(outDir, def.path.slice(1))
        mkdirSync(dir, { recursive: true })
        writeFileSync(join(dir, 'index.html'), html)
      }
      writeFileSync(join(outDir, '404.html'), renderNotFoundHtml(template))
      writeFileSync(join(outDir, '_redirects'), redirectsFile())
      const robots = ['User-agent: *', 'Allow: /', ...(siteUrl ? [`Sitemap: ${siteUrl}/sitemap.xml`] : [])]
      writeFileSync(join(outDir, 'robots.txt'), robots.join('\n') + '\n')
      if (siteUrl) writeFileSync(join(outDir, 'sitemap.xml'), sitemap(siteUrl))
      else this.warn('VITE_SITE_URL is not set: sitemap.xml, canonical URLs and absolute og:image were skipped.')
    },
  }
}
