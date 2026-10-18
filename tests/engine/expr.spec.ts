import { describe, expect, it } from 'vitest'
import { compileExpression, evaluate } from '../../src/engine/expr/compile'
import { ExprError } from '../../src/engine/expr/tokenizer'

describe('expression evaluator', () => {
  it('respects precedence and associativity', () => {
    expect(evaluate('1 + 2 * 3')).toBe(7)
    expect(evaluate('(1 + 2) * 3')).toBe(9)
    expect(evaluate('2^3^2')).toBe(512)
    expect(evaluate('-2^2')).toBe(-4)
    expect(evaluate('2^-1')).toBe(0.5)
    expect(evaluate('10 - 4 - 3')).toBe(3)
    expect(evaluate('7 % 4')).toBe(3)
    expect(evaluate('--3')).toBe(3)
    expect(evaluate('1.5e2 + .5')).toBe(150.5)
  })

  it('supports functions, constants and table variables', () => {
    expect(evaluate('sin(pi/2)')).toBeCloseTo(1, 12)
    expect(evaluate('max(1, 5, 3)')).toBe(5)
    expect(evaluate('atan2(1, 1)')).toBeCloseTo(Math.PI / 4, 12)
    expect(evaluate('sinc(0)')).toBe(1)
    expect(evaluate('k + N + t', { k: 2, N: 8, t: 0.25 })).toBe(10.25)
    const fn = compileExpression('sin(2*pi*t)')
    expect(fn({ k: 64, N: 256, t: 0.25 })).toBeCloseTo(1, 12)
  })

  it('rejects unknown identifiers and prototype keys', () => {
    for (const src of ['foo', 'constructor', '__proto__', 'toString(1)', 'window', 'alert(1)', 'Math']) {
      expect(() => compileExpression(src)).toThrow(ExprError)
    }
  })

  it('rejects syntax that could smuggle code', () => {
    for (const src of ['a.b', 'x = 1', '"str"', '[1]', '`t`', 'sin(1);', 'f => 1']) {
      expect(() => compileExpression(src)).toThrow(ExprError)
    }
  })

  it('reports errors with positions', () => {
    try {
      compileExpression('1 + * 2')
      expect.unreachable()
    } catch (e) {
      expect(e).toBeInstanceOf(ExprError)
      expect((e as ExprError).pos).toBe(4)
    }
    expect(() => compileExpression('')).toThrow(/empty/)
    expect(() => compileExpression('sin(1')).toThrow(/'\)'/)
    expect(() => compileExpression('sin(1, 2)')).toThrow(/expects 1/)
    expect(() => compileExpression('1 2')).toThrow(ExprError)
  })

  it('limits length and nesting depth', () => {
    expect(() => compileExpression('1+'.repeat(300) + '1')).toThrow(/longer/)
    expect(() => compileExpression('('.repeat(100) + '1' + ')'.repeat(100))).toThrow(/nested/)
  })
})
