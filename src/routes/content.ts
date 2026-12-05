// Long-form copy for each SEO route: rendered below the workbench (RouteArticle.vue) and baked into
// each route's static HTML by build/seoPages.ts so crawlers see it without running JS.
// Plain text only (no markup); keep claims accurate to what the tool actually does.

export interface ArticleSection {
  heading: string
  paragraphs: string[]
}

export const ROUTE_CONTENT: Readonly<Record<string, readonly ArticleSection[]>> = {
  home: [
    {
      heading: 'What this tool does',
      paragraphs: [
        'FPGA LUT Studio generates fixed-point lookup tables and ROM initialization files. Pick a waveform, a custom formula or your own CSV samples, choose the table depth, word width and Qm.n format, and the tool quantizes every sample with the rounding and overflow behaviour you select.',
        'It then shows what quantization did: the ideal and quantized waveforms, the error in LSBs, the FFT spectrum, and the SQNR, ENOB and SFDR figures. Every address can be inspected as a real value, an integer, hex and binary. All processing runs in your browser; your formulas, samples and tables are never uploaded.',
      ],
    },
    {
      heading: 'Why a full-scale sine overflows in Q1.15',
      paragraphs: [
        'Scaling a sine by 2^15 for a 16-bit signed Q1.15 table maps the +1.0 peak to 32768, which does not fit: the largest code is 32767. Left unchecked it wraps to −32768 and puts a spike at the top of the waveform.',
        'The Symmetric peak scaling mode maps full scale to 2^(B−1)−1 so the table never overflows. Exact 2ⁿ keeps the bit-exact Qm.n scale and lets you choose whether the peak saturates or wraps, and the clipped addresses are flagged either way.',
      ],
    },
    {
      heading: 'Which file format do you need?',
      paragraphs: [
        'Use .coe for the Xilinx Vivado Block Memory Generator, .mif for Intel Quartus ROM and RAM IP, and .mem with $readmemh or $readmemb for simulators and inferred memories. The Verilog ROM output is a self-contained module that works with any synthesis tool, and the C header suits microcontrollers and DSP firmware.',
      ],
    },
  ],
  'xilinx-coe': [
    {
      heading: 'Loading a .coe file in Vivado',
      paragraphs: [
        'In the Block Memory Generator IP, choose a Single Port ROM, set the port width to your word width B and the depth to your table depth N, then open the Other Options tab, tick Load Init File and browse to the downloaded .coe. The Distributed Memory Generator accepts the same file as its coefficients file.',
        'Block RAM reads are synchronous, so expect at least one clock of read latency, plus one more for each optional output register you enable in the IP.',
      ],
    },
    {
      heading: 'Radix and negative values',
      paragraphs: [
        'With radix 16 or 2, each word is the raw bit pattern: negative values are written in two’s complement, masked to exactly B bits and zero-padded, so −1 in a 12-bit table is FFF. With radix 10 the tool writes the unsigned value of that same bit pattern.',
        'The file follows the format Vivado expects: a memory_initialization_radix line, a memory_initialization_vector line, a comma after every word and a semicolon after the last.',
      ],
    },
  ],
  'quartus-mif': [
    {
      heading: 'Using the .mif file in Quartus',
      paragraphs: [
        'In the IP Catalog, open ROM: 1-PORT under On Chip Memory, set the output width and number of words to match the table, and on the memory initialization page choose to use a file for the memory content data and browse to the .mif.',
        'For inferred memory, declare a register array in your HDL and attach the file with the ram_init_file synthesis attribute, so the same .mif initializes the ROM without the IP wizard.',
      ],
    },
    {
      heading: 'Choosing DATA_RADIX',
      paragraphs: [
        'HEX and BIN write the raw two’s-complement bit pattern of each word. DEC writes signed decimal values, which reads naturally for signed tables, and UNS writes the unsigned value of the bit pattern. The header always lists WIDTH, DEPTH, ADDRESS_RADIX and DATA_RADIX, followed by a CONTENT BEGIN … END; block with one address per line.',
      ],
    },
  ],
  'verilog-sine-lut': [
    {
      heading: 'Sine LUTs in a DDS or NCO',
      paragraphs: [
        'A direct digital synthesizer adds a frequency tuning word to an M-bit phase accumulator every clock and uses the top bits of the phase to address a sine table. The output frequency is f_clk × FTW / 2^M, so the table only needs one period.',
        'Two things limit spectral purity: the word width of the table, which sets the quantization noise floor (roughly 6 dB per bit), and the number of phase bits used as the address, where each extra address bit buys roughly 6 dB of SFDR against phase-truncation spurs. The SQNR and SFDR cards show the effect of your word width directly.',
      ],
    },
    {
      heading: 'Block RAM or LUT template?',
      paragraphs: [
        'The Sync BRAM template registers the output on the clock edge, which lets Vivado and Quartus infer block RAM; it adds one cycle of latency. The Comb. LUT template uses always @(*) and builds the ROM from logic, which suits small tables where block RAM would be wasted. Both use a case statement on the address, include a default branch, and declare the output signed for signed formats.',
      ],
    },
  ],
  'q-format-calculator': [
    {
      heading: 'What Qm.n means',
      paragraphs: [
        'A signed Qm.n number has m integer bits, including the sign bit, and n fraction bits, for a total width of m + n bits. Its real value is the stored integer divided by 2^n. Q4.12, for example, covers −8 to just under +8 in steps of 2^−12 ≈ 0.000244, so 7.5 is stored as 30720.',
        'Unsigned UQm.n formats drop the sign bit and cover 0 to just under 2^m.',
      ],
    },
    {
      heading: 'Rounding and overflow choices',
      paragraphs: [
        'Truncate floors toward −∞, the same as dropping LSBs in hardware, and adds a small negative bias. Round half-up is the familiar floor(x + 0.5). Convergent (round half-even) sends ties to the even code and is unbiased, which is why DSP pipelines prefer it. Round toward zero truncates the magnitude.',
        'When a value does not fit, saturate clamps it to the largest or smallest code, while wrap keeps only the low B bits, as two’s-complement hardware does. The memory inspector marks every address that overflowed.',
      ],
    },
  ],
}

export function contentFor(routeName: string): readonly ArticleSection[] {
  return ROUTE_CONTENT[routeName] ?? []
}
