# FPGA & Embedded Fixed-Point LUT / ROM Studio

**Live:** https://fpga-lut-studio.netlify.app · **License:** Apache-2.0

A browser tool for FPGA/RTL engineers, embedded DSP developers and students. It generates fixed-point lookup tables, shows what quantization does to them (SQNR, ENOB, SFDR, error and spectrum), and exports ready-to-use ROM initialization files.

Everything runs on the client: there is no backend, no sign-up, no cookies, and your formulas, samples and tables are never uploaded. The page opens on a live **256 × 16-bit signed Q1.15 sine DDS LUT**, so the charts, metrics and `.coe` output work straight away.

---

## Contents

- [Features](#features)
- [Using the workbench](#using-the-workbench)
- [Fixed-point model](#fixed-point-model)
- [Signal-quality metrics](#signal-quality-metrics)
- [Export formats](#export-formats)
- [Share links & saved sessions](#share-links--saved-sessions)
- [SEO landing pages](#seo-landing-pages)
- [Architecture](#architecture)
- [Testing & verification](#testing--verification)
- [Development](#development)
- [Deployment](#deployment)
- [Limitations & roadmap](#limitations--roadmap)

---

## Features

| Area | What you get |
|---|---|
| **Waveforms** | Sine, cosine, triangle, sawtooth, Hamming-windowed sinc (FIR prototype), sigmoid, tanh, a custom formula `x(t)`, or CSV import of up to 65,536 samples |
| **Table geometry** | Depth N from 16 to 65,536 (powers of two; CSV sets its own length) and word width B from 2 to 32 bits |
| **Number formats** | Signed two's complement or unsigned `Qm.n`, pure-fractional and integer shortcuts, live range and LSB readout |
| **Quantization** | 4 rounding modes, saturate or wrap overflow, 3 scaling strategies (including the asymmetric-peak guard) |
| **Analysis** | SQNR, ENOB, SFDR, memory footprint and RAMB18 estimate, clipped-word count; ideal vs quantized, error (in LSB) and FFT plots |
| **Inspection** | Address-by-address memory table (ideal value, integer, hex, binary, error); click a row to mark it on the waveform |
| **Exports** | Xilinx `.coe`, Quartus `.mif`, Verilog `.mem`, synthesizable Verilog ROM, C/C++ header, each with live preview, copy and download |
| **Sharing** | The whole configuration is encoded in the URL, and the last session is restored from `localStorage` |
| **Accessibility** | WCAG 2.1 AA contrast, visible keyboard focus, labelled controls, landmarks, reduced-motion support |

## Using the workbench

The screen has three columns. Below 1024 px wide they become **Configure / Analyze / Export** tabs.

1. **Configure** (left) sets the waveform and its parameters, the table depth and width, the number format, and the rounding and overflow modes.
2. **Analyze** (centre) shows the KPI cards, the time-domain plot (ideal vs quantized, with the error underneath, cursor-synced; drag to zoom, double-click to reset) and the FFT spectrum in dBFS, with the fundamental and worst spur marked.
3. **Export** (right) has a tab per file format with its options, a live preview, **Copy** and **Download**, and below that the memory inspector with *Go to address* (`100`, `0x64` or `h64`).

Changes are recomputed after a 120 ms debounce. If you type an invalid formula, a caret marks the error position and the last valid table stays on screen and in the export.

### Custom formula syntax

`x(t)` is evaluated once per address with these variables:

| Name | Meaning |
|---|---|
| `k` | address, 0 … N−1 |
| `N` | table depth |
| `t` | `k / N`, in [0, 1) |
| `pi`, `e` | constants |

Operators are `+ - * / % ^`. `^` is right-associative, so `-2^2 = -4`. Functions: `sin cos tan asin acos atan atan2 sinh cosh tanh exp log log2 log10 sqrt abs floor ceil round sign pow min max sinc`, where `sinc(x) = sin(πx)/(πx)`.

Examples: `sin(2*pi*t) + 0.3*sin(6*pi*t)`, `sinc(16*(t - 0.5))`, `exp(-5*t)`.

The evaluator is a hand-written tokenizer and recursive-descent parser that compiles to closures. It never uses `eval` or `Function`, and it rejects unknown identifiers (including `constructor` and `__proto__`), so formulas arriving in shared URLs are safe to run.

## Fixed-point model

The rules come from [`docs/FORMAT_SPECS.md`](docs/FORMAT_SPECS.md).

- **Signed `Qm.n`** (m includes the sign bit, m + n = B): integer codes span [−2^(B−1), 2^(B−1)−1].
- **Unsigned `UQm.n`**: integer codes span [0, 2^B−1].

### Scaling

| Mode | Mapping | Use it when |
|---|---|---|
| **Symmetric peak** (default) | Full scale maps to 2^(B−1)−1 | A ±1.0 sine has to fit without overflowing at +1.0 |
| **Exact 2ⁿ** | `code = x · 2ⁿ` | You want bit-exact Qm.n. +1.0 in Q1.n overflows, and you choose whether it saturates or wraps |
| **Normalize** | Unsigned: [min, max] → [0, 2^B−1]. Signed: max\|x\| → 2^(B−1)−1 | You want the signal to use every code |

### Rounding & overflow

| Rounding | Rule |
|---|---|
| `round_half_even` | Convergent (banker's) rounding: unbiased, the DSP default |
| `round_half_up` | `floor(x + 0.5)` |
| `truncate` | Floor toward −∞, the same as dropping LSBs in hardware |
| `round_toward_zero` | Sign-magnitude truncation |

- **Saturate** clamps to [min, max] and flags each clipped address. Flagged addresses show as `CLIP` in the inspector and as red markers on the plot.
- **Wrap** is modulo-2^B two's-complement wraparound, computed with `BigInt`.

Scaling and rounding run in float64, which represents integers exactly up to 2^53, well beyond B ≤ 32. All bit masking and radix formatting uses `BigInt`, so 32-bit words never pass through JavaScript's signed int32 operators. NaN samples become 0; ±∞ saturates and is reported.

## Signal-quality metrics

| Metric | Definition |
|---|---|
| Error | `e[k] = x_quantized_real[k] − x_ideal[k]`, plotted in LSBs |
| SQNR | `10·log10( Σ x_ideal² / Σ e² )` dB |
| ENOB | `(SQNR − 1.76) / 6.02` bits |
| SFDR | The largest non-DC FFT bin minus the next-largest non-DC bin, in dBc |
| Spectrum | Radix-2 FFT of the quantized codes in dBFS (relative to a 2^(B−1) sine), rectangular window, zero-padded to a power of two |
| Memory | `N × B` bits, bytes, and the minimum number of Xilinx RAMB18 primitives over the 1/2/4/9/18/36-bit aspect ratios |

Sanity check: the default 16-bit sine measures 97.95 dB SQNR against the theoretical 98.08 dB.

## Export formats

Every file starts with a comment header giving the depth, width, format, waveform, scaling, rounding and overflow. Negative codes are masked to exactly B bits before formatting. Hex words have ⌈B/4⌉ digits and binary words have B digits, both zero-padded.

| Format | Options | Notes |
|---|---|---|
| **Xilinx `.coe`** | radix 16 / 10 / 2 | `memory_initialization_radix` / `_vector`; `,` after every word except the last, which takes `;` |
| **Quartus `.mif`** | data radix HEX / BIN / DEC (signed) / UNS | `WIDTH`, `DEPTH`, `ADDRESS_RADIX=HEX`, `CONTENT BEGIN … END;`, addresses padded to the address width |
| **Verilog `.mem`** | `$readmemh` / `$readmemb`; `@addr` markers: none, once, or per line | One word per line |
| **Verilog ROM `.v`** | **Sync BRAM** (`always @(posedge clk)` + `case`) or **Comb. LUT** (`always @(*)`), module name | `signed` output for signed formats, a `default` branch, the module name sanitized to a legal identifier |
| **C header `.h`** | array name, decimal/hex literals, values per line, `PROGMEM`, `aligned(4)` | `#pragma once`, `<stdint.h>`, the smallest `[u]int{8,16,32}_t`, `_DEPTH/_WIDTH/_FRAC_BITS` macros. INT32_MIN is written as `(-2147483647 - 1)`, uint32 values get a `u` suffix, and hex literals are masked to the C type width |

Example (`.coe`, default config):

```text
; Generated by FPGA LUT Studio
; Depth: 256, Width: 16-bit, Format: Signed Q1.15
; Waveform: sine, Scale: symmetric, Rounding: round_half_even, Overflow: saturate
memory_initialization_radix=16;
memory_initialization_vector=
0000,
0324,
0648,
...
```

## Share links & saved sessions

**Share link** copies a URL that reproduces the table byte-for-byte. Only settings that differ from the current page's defaults are encoded, so an untouched page keeps a clean URL.

| Key | Field | Key | Field |
|---|---|---|---|
| `w` | waveform (`sin cos tri saw sinc sig tanh fx csv`) | `cy` `a` `ph` `dc` `fc` `g` | cycles, amplitude, phase, DC offset, cutoff, gain |
| `n` / `b` / `f` | depth / width / fraction bits | `fx` | formula (base64url) |
| `s` | `s` signed, `u` unsigned | `x` | active export tab |
| `sc` | `sym` / `p2` / `fr` scaling | `xo` | export options that differ from the defaults (base64url JSON) |
| `r` / `o` | rounding (`he hu tr tz`) / overflow (`sat wrap`) | | |

- Decoding is strict: unknown keys, bad codes, malformed JSON and out-of-range values are dropped or clamped, and the decoder never throws.
- **Load order:** defaults → `localStorage` (home page only, and only when the URL carries no settings) → page preset → URL. A shared link therefore never mixes with the visitor's own saved state.
- Back/forward navigation within a page re-applies the URL state.
- CSV samples stay in the sender's browser and are not put in links, since they can be up to 65,536 values.

## SEO landing pages

Each page mounts the same workbench with its own preset, default export tab and metadata:

| Path | Preset | Opens on |
|---|---|---|
| `/` | 256 × 16 sine, Q1.15 | `.coe` |
| `/xilinx-coe-generator/` | 1024 × 16 sine | `.coe` |
| `/quartus-mif-generator/` | 256 × 12 sine, Q1.11 | `.mif` |
| `/verilog-sine-lut-generator/` | 1024 × 14 sine, Q1.13 | Verilog ROM |
| `/fixed-point-q-format-calculator/` | ramp `7.5·(2t−1)`, 64 × Q4.12, exact 2ⁿ | C header (Export tab first on mobile) |

`/verilog-rom-generator` and `/q-format-quantizer` redirect to the matching pages above.

At build time `build/seoPages.ts` writes a static `route/index.html` for each page so crawlers and link previews get the right content without running JavaScript. Each page contains:

- its own `<title>`, meta description and canonical URL, in the trailing-slash form (`/route/`) that static hosts serve
- Open Graph and Twitter tags, with a 1200×630 preview image (`public/og-image.png`) for LinkedIn, Slack and X
- a schema.org `WebApplication` JSON-LD block (free, developer tool)
- the page's H1, intro and an explanatory article: how to load the file in Vivado or Quartus, DDS basics, what Qm.n means. Vue replaces this static markup when it mounts, and the same article (from `src/routes/content.ts`) is shown below the workbench.

The plugin also writes a `noindex` `404.html`, a `_redirects` file with permanent (301) redirects for the alias slugs, `robots.txt` and `sitemap.xml`.

## Architecture

```text
src/
  engine/              pure TypeScript: no Vue, DOM or storage access (enforced by a test)
    expr/              tokenizer → parser (AST) → closure compiler
    waveforms/         presets, CSV parser, generateIdeal()
    quant/             Qm.n helpers, rounding modes, quantizer
    dsp/               radix-2 FFT, SQNR/ENOB/SFDR, RAMB18 estimate
    export/            radix helpers + coe/mif/mem/verilog/cheader + registry
    state/urlCodec.ts  config ⇄ URL query
    config.ts          defaults + normalizeConfig() (validates untrusted input)
    pipeline.ts        runPipeline(config) → ideal, quantized, error, spectrum, metrics
  composables/         useLutStore (reactive config, debounced pipeline), useUrlSync, useSeoMeta
  components/          controls/, charts/ (uPlot), analytics/, output/, layout/, ui/
  routes/registry.ts   SEO routes (also imported by the build plugin)
  router/, views/      vue-router, WorkbenchView (state resolution + sync)
build/seoPages.ts      per-route static HTML + JSON-LD, sitemap, robots, 404, alias redirects
tests/                 Vitest suites for the engine, codec and build plugin
docs/FORMAT_SPECS.md   the hardware-format contract
```

**Data flow:** a control edits the reactive `config` → after a 120 ms debounce `runPipeline()` runs → the `result` shallowRef updates → charts, KPIs and the inspector re-render → `exportText` is a computed value, rendered only for the active tab.

**Design decisions**

- **Engine and UI are strictly separate.** All the math and file formats are framework-agnostic and unit-tested before any UI uses them.
- **Exporters live in a registry.** Adding a format means one file and one registry entry, and the UI tab appears automatically.
- **Charts use uPlot.** A single canvas wrapper handles 65,536-point waveforms smoothly.
- **The memory inspector is windowed.** Only visible rows are rendered, so 64K-word tables stay smooth.
- **Code previews are capped at 2,000 lines.** Copy and Download always use the full file.
- **Every source file is under 250 lines** to keep future edits cheap; the largest is about 180.

## Testing & verification

- **Unit tests (Vitest, 9 suites):**
  - rounding tables for every mode
  - two's-complement edge cases: +1.0 overflow, wraparound at B = 8, the B = 2 and B = 32 extremes, ±∞/NaN
  - BigInt radix masking at 32 bits
  - FFT against a naive DFT
  - SQNR ≈ 6.02·B + 1.76 dB
  - golden files for every exporter, plus regex checks of each format rule
  - injection attempts against the expression parser
  - URL-codec round trips, including byte-identical exports from a shared link
  - route registry and build-plugin output
  - engine-purity and file-size checks
- **HDL simulation and synthesis (`npm run test:hdl`):**
  - exports four tables (16-bit signed BRAM, 12-bit unsigned LUT, 32-bit wraparound edge cases, 8-bit truncation with saturation) through the real Verilog and `.mem` exporters
  - simulates each with Icarus Verilog, checking at every address that the ROM module and the `$readmemh`-loaded `.mem` both match the engine's integer codes, which are written as plain decimals so they bypass all hex and masking code
  - synthesizes each ROM with Yosys
- **CI:** GitHub Actions runs typecheck, unit tests, a production build and the HDL simulation and synthesis on every push and pull request.
- **Type checking:** `vue-tsc` strict mode for both the app and the Node/build code.
- **Accessibility:** axe-core WCAG 2.1 AA + best-practice audit, with 0 violations on every page, the CSV panel and the formula-error state.
- **Performance:** about 84 KB gzipped JS. The first chart renders about 170 ms after navigation on a warm server. A 65,536-word recompute (pipeline, FFT, export and charts) is a single ~190 ms task.
- **Browser checks:** default load, live updates, the clipping and formula-error paths, share-link round trips, route presets, aliases, back/forward, and phone-width layouts with no horizontal scroll.

## Development

```bash
npm install
npm run dev          # Vite dev server on http://localhost:5173
npm run test:unit    # Vitest
npm run test:hdl     # simulate + synthesize exported ROMs (needs iverilog, optional yosys; uses WSL on Windows)
npm run typecheck    # vue-tsc (app + node configs)
npm run build        # typecheck + production build into dist/
npm run preview      # serve dist/ locally
```

Project conventions are in [`CLAUDE.md`](CLAUDE.md) and the format contract is in [`docs/FORMAT_SPECS.md`](docs/FORMAT_SPECS.md).

## Deployment

The site is hosted on **Netlify** (free plan) and redeploys on every push to `main`.

| Netlify setting | Value |
|---|---|
| Build command | `npm run build` |
| Publish directory | `dist` |
| `VITE_SITE_URL` | `https://fpga-lut-studio.netlify.app`: used for canonical URLs, `og:url` and `sitemap.xml` (see `.env.example`) |
| `NODE_VERSION` | `22` |
| `VITE_CF_ANALYTICS_TOKEN` | Cloudflare Web Analytics token: adds a cookieless beacon that counts anonymous page views only. Unset means no analytics script. |

`VITE_SITE_URL` and `VITE_CF_ANALYTICS_TOKEN` are committed in `.env.production` (both are public values that appear in the served HTML), so Netlify needs no extra configuration; a host environment variable with the same name overrides them. If you fork this repo, change or delete them there.

Every page has a real HTML file, so no SPA catch-all rule is needed. Unknown URLs get `404.html` with a genuine 404 status, and the app then sends the visitor to the home page. The generated `_redirects` only holds the alias 301s, which Netlify and Cloudflare Pages both understand. On other static hosts, recreate those two redirects in the host's own config.

## Limitations & roadmap

- VHDL ROM export (the exporter registry makes it a single new file).
- Moving the pipeline into a Web Worker for very large tables while typing.
- Loading the exports in Vivado and Quartus themselves (they are currently checked against the format spec, Icarus Verilog and Yosys).
- A quarter-wave sine table option (store 0–90° and rebuild the rest from symmetry).
- Depth is limited to powers of two except for CSV; the FFT zero-pads other lengths.

## License

[Apache License 2.0](LICENSE)
