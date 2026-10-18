// Tokenizer for the safe math expression language. Never uses eval / Function.

export type TokenType = 'num' | 'id' | 'op' | 'lparen' | 'rparen' | 'comma' | 'eof'

export interface Token {
  type: TokenType
  value: string
  pos: number
}

export class ExprError extends Error {
  constructor(message: string, public readonly pos: number) {
    super(`${message} (at position ${pos + 1})`)
    this.name = 'ExprError'
  }
}

export const MAX_EXPR_LENGTH = 500

const NUMBER_RE = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/
const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*/
const OPERATORS = '+-*/%^'

export function tokenize(src: string): Token[] {
  if (src.length > MAX_EXPR_LENGTH) {
    throw new ExprError(`Expression longer than ${MAX_EXPR_LENGTH} characters`, MAX_EXPR_LENGTH)
  }
  const tokens: Token[] = []
  let i = 0
  while (i < src.length) {
    const ch = src[i]
    if (/\s/.test(ch)) {
      i++
      continue
    }
    const rest = src.slice(i)
    const num = NUMBER_RE.exec(rest)
    if (num) {
      tokens.push({ type: 'num', value: num[0], pos: i })
      i += num[0].length
      continue
    }
    const id = IDENT_RE.exec(rest)
    if (id) {
      tokens.push({ type: 'id', value: id[0], pos: i })
      i += id[0].length
      continue
    }
    if (OPERATORS.includes(ch)) tokens.push({ type: 'op', value: ch, pos: i })
    else if (ch === '(') tokens.push({ type: 'lparen', value: ch, pos: i })
    else if (ch === ')') tokens.push({ type: 'rparen', value: ch, pos: i })
    else if (ch === ',') tokens.push({ type: 'comma', value: ch, pos: i })
    else throw new ExprError(`Unexpected character '${ch}'`, i)
    i++
  }
  tokens.push({ type: 'eof', value: '', pos: src.length })
  return tokens
}
