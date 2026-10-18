# CLAUDE.md — FPGA & Embedded Fixed-Point LUT / ROM Studio

## Project Purpose
A 100% client-side, zero-signup web application for FPGA/RTL engineers, embedded DSP developers, and students to generate, visualize, analyze (SQNR/SFDR), and export fixed-point lookup tables (LUTs) and ROM initialization files (`.coe`, `.mif`, `.mem`, synthesizable Verilog/VHDL, and C headers).

## Tech Stack & Constraints
- **Framework:** Vue 3 (Composition API, `<script setup lang="ts">`) + Vite + TypeScript + Tailwind CSS.
- **Zero Backend Cost:** 100% browser-based execution. No server calls, no auth walls, no database. State persists locally via URL query parameters (for shareable configs) and `localStorage`.
- **Testing:** Vitest for deterministic unit testing of fixed-point quantization math, FFT metrics, and hardware file exporters.
- **Charts:** Lightweight HTML5 Canvas / uPlot / Chart.js for fast rendering of up to 65,536-point waveforms and FFT spectra.

## Architecture Rules
1. **Strict Separation of Engine & UI:**
   - `src/engine/` must be pure, framework-agnostic TypeScript with ZERO DOM or Vue imports.
   - All quantization math, `Qm.n` bit-packing, FFT/SQNR calculation, and file format generators live in `src/engine/` and must be unit-tested via Vitest before wiring up UI components.
2. **Modular Feature Registry:**
   - Each generator preset and SEO landing route (e.g., `/xilinx-coe-generator`, `/quartus-mif-generator`, `/verilog-rom-generator`, `/q-format-quantizer`) mounts the same core workbench with route-specific default parameters and SEO metadata.
3. **File Size Discipline:**
   - Keep individual source files under 250 lines to minimize token usage during future edits.
4. **Hardware Format Compliance:**
   - Strictly obey all syntax and fixed-point rules defined in `@docs/FORMAT_SPECS.md`.

## Commands
- `npm run dev` — Start local Vite dev server
- `npm run test:unit` — Run Vitest suite (always run single test files during iteration)
- `npm run typecheck` — Run `vue-tsc --noEmit`