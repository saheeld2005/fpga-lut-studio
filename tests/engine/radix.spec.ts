import { describe, expect, it } from 'vitest'
import {
  addrBits,
  addrHex,
  hexDigits,
  toBin,
  toHex,
  toUDec,
  toUnsigned,
} from '../../src/engine/export/radix'

describe('two’s-complement bit masking', () => {
  it('applies the spec formula with BigInt', () => {
    expect(toUnsigned(-1, 16)).toBe(65535n)
    expect(toUnsigned(-32768, 16)).toBe(32768n)
    expect(toUnsigned(1234, 16)).toBe(1234n)
  })

  it('handles 32-bit widths without int32 overflow', () => {
    expect(toHex(-1, 32)).toBe('FFFFFFFF')
    expect(toHex(-2147483648, 32)).toBe('80000000')
    expect(toHex(2147483647, 32)).toBe('7FFFFFFF')
    expect(toHex(4294967295, 32)).toBe('FFFFFFFF')
    expect(toUDec(-1, 32)).toBe('4294967295')
  })
})

describe('hex formatting', () => {
  it('pads to ceil(B/4) digits, uppercase', () => {
    expect(toHex(-1, 16)).toBe('FFFF')
    expect(toHex(0x324, 16)).toBe('0324')
    expect(toHex(-0x324, 16)).toBe('FCDC')
    expect(hexDigits(12)).toBe(3)
    expect(toHex(-1, 12)).toBe('FFF')
    expect(toHex(1, 12)).toBe('001')
    expect(toHex(-1, 2)).toBe('3')
    expect(toHex(-1, 5)).toBe('1F')
  })
})

describe('binary formatting', () => {
  it('pads to exactly B digits', () => {
    expect(toBin(1, 8)).toBe('00000001')
    expect(toBin(-1, 8)).toBe('11111111')
    expect(toBin(-2, 3)).toBe('110')
    expect(toBin(-1, 32)).toBe('1'.repeat(32))
  })
})

describe('address helpers', () => {
  it('computes address width and hex digits', () => {
    expect(addrBits(256)).toBe(8)
    expect(addrBits(2)).toBe(1)
    expect(addrBits(65536)).toBe(16)
    expect(addrBits(100)).toBe(7)
    expect(addrHex(255, 256)).toBe('FF')
    expect(addrHex(1, 4)).toBe('1')
    expect(addrHex(0x1f, 65536)).toBe('001F')
  })
})
