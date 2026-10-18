// Recursive-descent parser producing an AST.
//
// Grammar (lowest → highest precedence):
//   expr    := add
//   add     := mul (('+' | '-') mul)*
//   mul     := unary (('*' | '/' | '%') unary)*
//   unary   := ('-' | '+') unary | power
//   power   := primary ('^' unary)?        // right-assoc; -2^2 = -4; 2^-1 = 0.5
//   primary := number | ident | ident '(' args ')' | '(' expr ')'

import { ExprError, tokenize, type Token } from './tokenizer'

export type BinaryOp = '+' | '-' | '*' | '/' | '%' | '^'

export type AstNode =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: string; pos: number }
  | { kind: 'call'; name: string; args: AstNode[]; pos: number }
  | { kind: 'neg'; arg: AstNode }
  | { kind: 'bin'; op: BinaryOp; left: AstNode; right: AstNode }

const MAX_DEPTH = 64

export function parse(src: string): AstNode {
  const tokens = tokenize(src)
  let i = 0
  let depth = 0

  const peek = (): Token => tokens[i]
  const next = (): Token => tokens[i++]

  function expect(type: Token['type'], what: string): Token {
    const t = peek()
    if (t.type !== type) throw new ExprError(`Expected ${what}`, t.pos)
    return next()
  }

  function enter(pos: number): void {
    if (++depth > MAX_DEPTH) throw new ExprError('Expression nested too deeply', pos)
  }

  function parseAdd(): AstNode {
    let left = parseMul()
    while (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = next().value as BinaryOp
      left = { kind: 'bin', op, left, right: parseMul() }
    }
    return left
  }

  function parseMul(): AstNode {
    let left = parseUnary()
    while (peek().type === 'op' && '*/%'.includes(peek().value)) {
      const op = next().value as BinaryOp
      left = { kind: 'bin', op, left, right: parseUnary() }
    }
    return left
  }

  function parseUnary(): AstNode {
    const t = peek()
    if (t.type === 'op' && (t.value === '-' || t.value === '+')) {
      next()
      enter(t.pos)
      const arg = parseUnary()
      depth--
      return t.value === '-' ? { kind: 'neg', arg } : arg
    }
    return parsePower()
  }

  function parsePower(): AstNode {
    const base = parsePrimary()
    if (peek().type === 'op' && peek().value === '^') {
      const t = next()
      enter(t.pos)
      const exponent = parseUnary()
      depth--
      return { kind: 'bin', op: '^', left: base, right: exponent }
    }
    return base
  }

  function parsePrimary(): AstNode {
    const t = next()
    switch (t.type) {
      case 'num':
        return { kind: 'num', value: Number(t.value) }
      case 'id': {
        if (peek().type !== 'lparen') return { kind: 'var', name: t.value, pos: t.pos }
        next()
        enter(t.pos)
        const args: AstNode[] = []
        if (peek().type !== 'rparen') {
          args.push(parseAdd())
          while (peek().type === 'comma') {
            next()
            args.push(parseAdd())
          }
        }
        expect('rparen', "')' after function arguments")
        depth--
        return { kind: 'call', name: t.value, args, pos: t.pos }
      }
      case 'lparen': {
        enter(t.pos)
        const inner = parseAdd()
        expect('rparen', "')'")
        depth--
        return inner
      }
      case 'eof':
        throw new ExprError('Unexpected end of expression', t.pos)
      default:
        throw new ExprError(`Unexpected '${t.value}'`, t.pos)
    }
  }

  if (peek().type === 'eof') throw new ExprError('Expression is empty', 0)
  const ast = parseAdd()
  const tail = peek()
  if (tail.type !== 'eof') throw new ExprError(`Unexpected '${tail.value}'`, tail.pos)
  return ast
}
