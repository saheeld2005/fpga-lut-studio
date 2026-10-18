# FPGA & Embedded Fixed-Point LUT / ROM Studio

Generate, analyze and export fixed-point lookup tables entirely in the browser. There is no backend, no sign-up and no uploads.

- **Waveforms:** sine, cosine, triangle, sawtooth, windowed-sinc FIR, sigmoid, tanh, a safe custom formula (`x(t) = …`), or CSV import.
- **Quantization:** signed two's complement or unsigned `Qm.n`, B = 2…32 bits. All 4 rounding modes, saturate or wrap, and symmetric / exact 2ⁿ / normalized scaling.
- **Analysis:** live SQNR, ENOB and SFDR, ideal vs quantized and error plots, an FFT spectrum in dBFS, RAM and RAMB18 estimates, and an address-by-address memory inspector.
- **Exports:** Xilinx `.coe`, Quartus `.mif`, `$readmemh/$readmemb` `.mem`, a synthesizable Verilog ROM (Block RAM or LUT), and a C header. Every format follows [`docs/FORMAT_SPECS.md`](docs/FORMAT_SPECS.md).
- **Sharing:** the whole configuration lives in the URL query. The last session is restored from `localStorage`.

## Commands

```bash
npm install
npm run dev          # Vite dev server
npm run test:unit    # Vitest (engine, codec, build plugin)
npm run typecheck    # vue-tsc for app + node configs
npm run build        # typecheck + production build into dist/
npm run preview      # serve dist/ locally
```

## Architecture

| Path | Role |
|---|---|
| `src/engine/` | Pure TypeScript with no Vue or DOM imports: expression evaluator, waveforms, quantizer, FFT and metrics, exporters, URL codec. `runPipeline(config)` is the single entry point. |
| `src/composables/` | `useLutStore` (reactive config with a debounced pipeline), `useUrlSync` (query string and localStorage), `useSeoMeta`. |
| `src/components/` | Workbench UI: controls, uPlot charts, KPI cards, export panel, virtualized memory inspector. |
| `src/routes/registry.ts` | SEO landing routes. Each one is the same workbench with its own preset, default export tab and metadata. |
| `build/seoPages.ts` | Build plugin that writes static HTML per route (title, description, canonical, OG tags, crawlable H1), plus `404.html`, `robots.txt` and `sitemap.xml`. |

State precedence on load: defaults ← `localStorage` (home page with a clean URL only) ← route preset ← URL query. A shared link never mixes with the visitor's saved state.

## Deploying

The output is a static site in `dist/`.

1. Set `VITE_SITE_URL` (see `.env.example`) so canonical URLs and `sitemap.xml` are emitted.
2. Host anywhere static:
   - **Netlify / Cloudflare Pages:** `public/_redirects` provides the SPA fallback.
   - **GitHub Pages:** `404.html` provides it. Each SEO route also has its own `route/index.html`.

CSV samples are not encoded in share links, because they can be up to 65,536 values. They persist only in the sender's own browser.
