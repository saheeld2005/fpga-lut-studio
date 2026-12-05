// `npm run test:hdl`: simulate every exported ROM with Icarus Verilog and, when Yosys is installed,
// synthesize it. Uses tools on PATH; on Windows it falls back to the same tools inside WSL.
// Exits non-zero on any mismatch, simulation error or synthesis failure.

import { execFileSync, spawnSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { HDL_CASES, writeFixtures } from './fixtures'

const OUT = join(import.meta.dirname ?? __dirname, 'out')

type Runner = (tool: string, args: string[]) => { ok: boolean; output: string }

function makeRunner(useWsl: boolean): Runner {
  return (tool, args) => {
    const [cmd, argv] = useWsl ? ['wsl', ['-e', tool, ...args]] : [tool, args]
    const r = spawnSync(cmd, argv, { cwd: OUT, encoding: 'utf8' })
    return { ok: r.status === 0, output: `${r.stdout ?? ''}${r.stderr ?? ''}`.replace(/\0/g, '') }
  }
}

function has(run: Runner, tool: string): boolean {
  try {
    return run(tool, ['-V']).ok
  } catch {
    return false
  }
}

function pickRunner(): Runner | null {
  const native = makeRunner(false)
  if (has(native, 'iverilog')) return native
  if (process.platform === 'win32') {
    try {
      execFileSync('wsl', ['-e', 'true'], { stdio: 'ignore' })
      const wsl = makeRunner(true)
      if (has(wsl, 'iverilog')) return wsl
    } catch {
      // no WSL
    }
  }
  return null
}

function main(): number {
  rmSync(OUT, { recursive: true, force: true })
  writeFixtures(OUT)

  const run = pickRunner()
  if (!run) {
    console.error('Icarus Verilog not found. Install it (Ubuntu/WSL: sudo apt install iverilog yosys) and retry.')
    return 2
  }
  const synth = has(run, 'yosys')
  let failures = 0

  for (const c of HDL_CASES) {
    const compile = run('iverilog', ['-g2005', '-Wall', '-o', `${c.name}.vvp`, `tb_${c.name}.v`, `${c.name}.v`])
    const sim = compile.ok ? run('vvp', ['-n', `${c.name}.vvp`]) : compile
    const passed = sim.ok && sim.output.includes(`PASS ${c.name}`)
    console.log(`${passed ? 'ok  ' : 'FAIL'} sim   ${c.name}`)
    if (!passed) {
      failures++
      console.log(sim.output.trim())
    }

    if (synth) {
      const y = run('yosys', ['-q', '-p', `read_verilog ${c.name}.v; synth -top ${c.name}; check -assert`])
      console.log(`${y.ok ? 'ok  ' : 'FAIL'} synth ${c.name}`)
      if (!y.ok) {
        failures++
        console.log(y.output.trim())
      }
    }
  }
  if (!synth) console.log('(yosys not installed: synthesis check skipped)')
  console.log(failures ? `\n${failures} HDL check(s) failed` : '\nAll HDL checks passed')
  return failures ? 1 : 0
}

process.exit(main())
