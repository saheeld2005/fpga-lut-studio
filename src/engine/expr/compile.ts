// Compile an AST into a closure. Identifiers resolve only through whitelisted Maps,
// so prototype keys such as `constructor` or `__proto__` can never be reached.

import { parse, type AstNode } from './parser'
import { ExprError } from './tokenizer'

export interface ExprVars {
  k: number
  N: number
  t: number
}

export type CompiledExpr = (vars: ExprVars) => number

type Fn = (...args: number[]) => number

export function sinc(x: number): number {
  if (x === 0) return 1
  const px = Math.PI * x
  return Math.sin(px) / px
}

const FUNCTIONS = new Map<string, { fn: Fn; min: number; max: number }>([
  ['sin', { fn: Math.sin, min: 1, max: 1 }],
  ['cos', { fn: Math.cos, min: 1, max: 1 }],
  ['tan', { fn: Math.tan, min: 1, max: 1 }],
  ['asin', { fn: Math.asin, min: 1, max: 1 }],
  ['acos', { fn: Math.acos, min: 1, max: 1 }],
  ['atan', { fn: Math.atan, min: 1, max: 1 }],
  ['atan2', { fn: Math.atan2, min: 2, max: 2 }],
  ['sinh', { fn: Math.sinh, min: 1, max: 1 }],
  ['cosh', { fn: Math.cosh, min: 1, max: 1 }],
  ['tanh', { fn: Math.tanh, min: 1, max: 1 }],
  ['exp', { fn: Math.exp, min: 1, max: 1 }],
  ['log', { fn: Math.log, min: 1, max: 1 }],
  ['log2', { fn: Math.log2, min: 1, max: 1 }],
  ['log10', { fn: Math.log10, min: 1, max: 1 }],
  ['sqrt', { fn: Math.sqrt, min: 1, max: 1 }],
  ['abs', { fn: Math.abs, min: 1, max: 1 }],
  ['floor', { fn: Math.floor, min: 1, max: 1 }],
  ['ceil', { fn: Math.ceil, min: 1, max: 1 }],
  ['round', { fn: Math.round, min: 1, max: 1 }],
  ['sign', { fn: Math.sign, min: 1, max: 1 }],
  ['pow', { fn: Math.pow, min: 2, max: 2 }],
  ['min', { fn: Math.min, min: 1, max: 16 }],
  ['max', { fn: Math.max, min: 1, max: 16 }],
  ['sinc', { fn: sinc, min: 1, max: 1 }],
])

const CONSTANTS = new Map<string, number>([
  ['pi', Math.PI],
  ['e', Math.E],
])

const VARIABLES = new Set<keyof ExprVars>(['k', 'N', 't'])

export const EXPR_FUNCTION_NAMES = [...FUNCTIONS.keys()]
export const EXPR_CONSTANT_NAMES = [...CONSTANTS.keys()]
export const EXPR_VARIABLE_NAMES = [...VARIABLES]

function build(node: AstNode): CompiledExpr {
  switch (node.kind) {
    case 'num': {
      const v = node.value
      return () => v
    }
    case 'var': {
      const c = CONSTANTS.get(node.name)
      if (c !== undefined) return () => c
      if (VARIABLES.has(node.name as keyof ExprVars)) {
        const key = node.name as keyof ExprVars
        return (vars) => vars[key]
      }
      throw new ExprError(`Unknown variable '${node.name}'`, node.pos)
    }
    case 'call': {
      const entry = FUNCTIONS.get(node.name)
      if (!entry) throw new ExprError(`Unknown function '${node.name}'`, node.pos)
      const n = node.args.length
      if (n < entry.min || n > entry.max) {
        const want = entry.min === entry.max ? `${entry.min}` : `${entry.min}-${entry.max}`
        throw new ExprError(`${node.name}() expects ${want} argument(s), got ${n}`, node.pos)
      }
      const args = node.args.map(build)
      const fn = entry.fn
      if (n === 1) {
        const a = args[0]
        return (v) => fn(a(v))
      }
      return (v) => fn(...args.map((a) => a(v)))
    }
    case 'neg': {
      const a = build(node.arg)
      return (v) => -a(v)
    }
    case 'bin': {
      const l = build(node.left)
      const r = build(node.right)
      switch (node.op) {
        case '+': return (v) => l(v) + r(v)
        case '-': return (v) => l(v) - r(v)
        case '*': return (v) => l(v) * r(v)
        case '/': return (v) => l(v) / r(v)
        case '%': return (v) => l(v) % r(v)
        case '^': return (v) => Math.pow(l(v), r(v))
      }
    }
  }
}

/** Parse + validate + compile. Throws ExprError on any syntax or identifier problem. */
export function compileExpression(src: string): CompiledExpr {
  return build(parse(src))
}

/** Convenience: evaluate once with given variables (defaults k=0, N=1, t=0). */
export function evaluate(src: string, vars: Partial<ExprVars> = {}): number {
  return compileExpression(src)({ k: 0, N: 1, t: 0, ...vars })
}
