import { describe, expect, it } from 'vitest'
import { jsonLd, redirectsFile, renderNotFoundHtml, renderRouteHtml } from '../../build/seoPages'
import { contentFor } from '../../src/routes/content'
import { ROUTE_ALIASES, ROUTES, canonicalPath } from '../../src/routes/registry'

const TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <title>Old</title>
    <meta name="description" content="old" />
  </head>
  <body><div id="app"></div></body>
</html>`

describe('route registry', () => {
  it('has unique paths and names, and SEO copy within sensible limits', () => {
    expect(new Set(ROUTES.map((r) => r.path)).size).toBe(ROUTES.length)
    expect(new Set(ROUTES.map((r) => r.name)).size).toBe(ROUTES.length)
    for (const r of ROUTES) {
      expect(r.title.length, r.path).toBeLessThanOrEqual(80)
      expect(r.description.length, r.path).toBeLessThanOrEqual(175)
    }
  })

  it('canonical paths use the trailing-slash form static hosts serve route/index.html at', () => {
    expect(canonicalPath('/')).toBe('/')
    expect(canonicalPath('/xilinx-coe-generator')).toBe('/xilinx-coe-generator/')
    expect(canonicalPath('/quartus-mif-generator/')).toBe('/quartus-mif-generator/')
  })

  it('aliases point at real routes', () => {
    for (const to of Object.values(ROUTE_ALIASES)) expect(ROUTES.some((r) => r.path === to)).toBe(true)
  })
})

describe('renderRouteHtml', () => {
  const def = ROUTES.find((r) => r.path === '/xilinx-coe-generator')!

  it('injects title, description, canonical, OG tags and crawlable H1', () => {
    const html = renderRouteHtml(TEMPLATE, def, 'https://lut.example')
    expect(html).toContain(`<title>${def.title}</title>`)
    expect(html).toContain(`<meta name="description" content="${def.description}" />`)
    expect(html).toContain('<link rel="canonical" href="https://lut.example/xilinx-coe-generator/" />')
    expect(html).toContain('og:title')
    expect(html).toContain(`<h1>${def.h1}</h1>`)
    expect(html).not.toContain('Old')
  })

  it('omits canonical URLs when no site URL is configured', () => {
    const html = renderRouteHtml(TEMPLATE, def, '')
    expect(html).not.toContain('canonical')
    expect(html).not.toContain('og:url')
  })

  it('escapes HTML-significant characters', () => {
    const html = renderRouteHtml(TEMPLATE, { ...def, h1: '<script>&"' }, '')
    expect(html).toContain('<h1>&lt;script&gt;&amp;&quot;</h1>')
  })
})

describe('social preview, structured data and article copy', () => {
  const def = ROUTES.find((r) => r.path === '/quartus-mif-generator')!
  const html = renderRouteHtml(TEMPLATE, def, 'https://lut.example')

  it('uses an absolute 1200x630 og:image with a large Twitter card', () => {
    expect(html).toContain('<meta property="og:image" content="https://lut.example/og-image.png" />')
    expect(html).toContain('<meta property="og:image:width" content="1200" />')
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />')
  })

  it('embeds valid WebApplication JSON-LD that cannot break out of its script tag', () => {
    const raw = /<script type="application\/ld\+json">(.*?)<\/script>/.exec(html)?.[1] ?? ''
    const data = JSON.parse(raw)
    expect(data['@type']).toBe('WebApplication')
    expect(data.url).toBe('https://lut.example/quartus-mif-generator/')
    expect(data.isAccessibleForFree).toBe(true)
    expect(jsonLd({ ...def, h1: '</script><b>' }, '')).not.toContain('<')
  })

  it('every route has substantial crawlable article copy baked into its static HTML', () => {
    for (const r of ROUTES) {
      const sections = contentFor(r.name)
      const words = sections.flatMap((s) => s.paragraphs).join(' ').split(/\s+/).length
      expect(words, r.path).toBeGreaterThanOrEqual(120)
      expect(renderRouteHtml(TEMPLATE, r, '')).toContain(`<h2>${sections[0].heading}</h2>`)
    }
  })
})

describe('404 page and redirects', () => {
  it('404.html is noindex and has no canonical', () => {
    const html = renderNotFoundHtml(TEMPLATE)
    expect(html).toContain('<meta name="robots" content="noindex" />')
    expect(html).not.toContain('canonical')
    expect(html).toContain('<h1>Page not found</h1>')
  })

  it('aliases 301 to the canonical slash URL, with no SPA catch-all', () => {
    const file = redirectsFile()
    expect(file).toContain('/verilog-rom-generator  /verilog-sine-lut-generator/  301')
    expect(file).toContain('/q-format-quantizer/  /fixed-point-q-format-calculator/  301')
    expect(file).not.toContain('/*')
  })
})
