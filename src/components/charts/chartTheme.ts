// Shared uPlot styling for the dark workbench theme.

import type uPlot from 'uplot'

export const COLORS = {
  ideal: '#38bdf8',
  quant: '#f59e0b',
  error: '#a78bfa',
  spectrum: '#34d399',
  fundamental: '#22c55e',
  spur: '#f43f5e',
  select: '#f472b6',
  clip: '#ef4444',
} as const

export interface ChartMarker {
  x: number
  color: string
  label?: string
}

const FONT = '11px ui-sans-serif, system-ui, sans-serif'

export function axis(label?: string, extra: Partial<uPlot.Axis> = {}): uPlot.Axis {
  return {
    label,
    stroke: '#94a3b8',
    font: FONT,
    labelFont: FONT,
    labelSize: label ? 18 : 0,
    grid: { stroke: 'rgba(148,163,184,0.10)', width: 1 },
    ticks: { stroke: 'rgba(148,163,184,0.25)', width: 1, size: 4 },
    ...extra,
  }
}

/** Index-axis values 0..n-1, cached per length so charts can reuse them. */
const indexCache = new Map<number, Float64Array>()
export function indexAxis(n: number): Float64Array {
  let x = indexCache.get(n)
  if (!x) {
    x = new Float64Array(n)
    for (let i = 0; i < n; i++) x[i] = i
    indexCache.set(n, x)
  }
  return x
}
