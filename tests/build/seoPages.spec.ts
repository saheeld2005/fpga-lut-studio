import { describe, expect, it } from 'vitest'
import { renderRouteHtml } from '../../build/seoPages'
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
