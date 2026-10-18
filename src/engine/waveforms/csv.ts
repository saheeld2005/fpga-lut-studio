// Parse user-pasted CSV / whitespace / newline separated numeric samples.

import { MAX_DEPTH } from '../config'

export interface CsvParseError {
  line: number
  token: string
}

export interface CsvParseResult {
  values: number[]
  errors: CsvParseError[]
  truncated: boolean
}

const MAX_REPORTED_ERRORS = 20

export function parseCsv(text: string, limit = MAX_DEPTH): CsvParseResult {
  const values: number[] = []
  const errors: CsvParseError[] = []
  let truncated = false
  const lines = text.split(/\r?\n/)

  outer: for (let li = 0; li < lines.length; li++) {
    const line = lines[li].trim()
    if (line === '' || line.startsWith('#') || line.startsWith('//')) continue
    for (const token of line.split(/[\s,;]+/)) {
      if (token === '') continue
      const v = Number(token)
      if (!Number.isFinite(v)) {
        if (errors.length < MAX_REPORTED_ERRORS) errors.push({ line: li + 1, token })
        continue
      }
      if (values.length >= limit) {
        truncated = true
        break outer
      }
      values.push(v)
    }
  }
  return { values, errors, truncated }
}
