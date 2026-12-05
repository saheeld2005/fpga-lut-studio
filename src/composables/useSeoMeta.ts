// Per-route <title>, description, canonical and Open Graph tags (runtime counterpart of build/seoPages.ts).

import { canonicalPath, type RouteDef } from '../routes/registry'

export function siteUrl(): string {
  return (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, '')
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

function upsertCanonical(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.rel = 'canonical'
    document.head.appendChild(el)
  }
  el.href = href
}

export function applySeoMeta(def: RouteDef): void {
  const url = siteUrl() + canonicalPath(def.path)
  document.title = def.title
  upsertMeta('name', 'description', def.description)
  upsertMeta('property', 'og:type', 'website')
  upsertMeta('property', 'og:title', def.title)
  upsertMeta('property', 'og:description', def.description)
  upsertMeta('property', 'og:url', url)
  upsertMeta('name', 'twitter:card', 'summary')
  upsertCanonical(url)
}
