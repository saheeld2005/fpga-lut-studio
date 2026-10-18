import { describe, expect, it } from 'vitest'
import { ROUNDERS } from '../../src/engine/quant/rounding'
import type { RoundingMode } from '../../src/engine/types'

const inputs = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5, -1.2, 1.7, -1.7]

const expected: Record<RoundingMode, number[]> = {
  truncate: [-3, -2, -1, 0, 1, 2, -2, 1, -2],
  round_half_up: [-2, -1, 0, 1, 2, 3, -1, 2, -2],
  round_half_even: [-2, -2, 0, 0, 2, 2, -1, 2, -2],
  round_toward_zero: [-2, -1, 0, 0, 1, 2, -1, 1, -1],
}

describe('rounding modes', () => {
  for (const mode of Object.keys(expected) as RoundingMode[]) {
    it(`${mode} matches the reference table`, () => {
      // `+ 0` folds -0 into 0 so toEqual compares numerically.
      expect(inputs.map((x) => ROUNDERS[mode](x) + 0)).toEqual(expected[mode])
    })
  }

  it('truncate floors negatives while toward-zero does not', () => {
    expect(ROUNDERS.truncate(-0.25)).toBe(-1)
    expect(ROUNDERS.round_toward_zero(-0.25) + 0).toBe(0)
  })

  it('integers are fixed points of every mode', () => {
    for (const mode of Object.keys(ROUNDERS) as RoundingMode[]) {
      for (const v of [-32768, -1, 0, 1, 32767, 2 ** 31 - 1, -(2 ** 31)]) {
        expect(ROUNDERS[mode](v)).toBe(v)
      }
    }
  })

  it('banker’s rounding is unbiased over symmetric ties', () => {
    let sum = 0
    for (let i = -100; i < 100; i++) sum += ROUNDERS.round_half_even(i + 0.5) - (i + 0.5)
    expect(sum).toBe(0)
  })
})
