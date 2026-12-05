import { describe, expect, it } from 'vitest'
import { beaconTag, isValidToken } from '../../build/analytics'

describe('Cloudflare Web Analytics injection', () => {
  const token = '0123456789abcdef0123456789ABCDEF'

  it('accepts only 32-character hex tokens', () => {
    expect(isValidToken(token)).toBe(true)
    expect(isValidToken('')).toBe(false)
    expect(isValidToken('abc')).toBe(false)
    expect(isValidToken(`${token.slice(0, 31)}'`)).toBe(false)
  })

  it('emits a deferred, SPA-aware beacon tag', () => {
    const tag = beaconTag(token)
    expect(tag).toContain('defer src="https://static.cloudflareinsights.com/beacon.min.js"')
    expect(tag).toContain(`data-cf-beacon='{"token":"${token}","spa":true}'`)
  })
})
