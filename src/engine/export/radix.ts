// Bit-exact radix formatting (FORMAT_SPECS §1 "Bit Encoding"). All masking uses BigInt so
// 32-bit words never pass through JavaScript's signed int32 bitwise operators.

/** Mask a (possibly negative) integer code to exactly `width` bits. */
export function toUnsigned(code: number, width: number): bigint {
  const q = BigInt(code)
  return q < 0n ? q + (1n << BigInt(width)) : q
}

export function hexDigits(width: number): number {
  return Math.ceil(width / 4)
}

/** Uppercase hex, zero-padded to ceil(width/4) digits. */
export function toHex(code: number, width: number): string {
  return toUnsigned(code, width).toString(16).toUpperCase().padStart(hexDigits(width), '0')
}

/** Binary, zero-padded to exactly `width` digits. */
export function toBin(code: number, width: number): string {
  return toUnsigned(code, width).toString(2).padStart(width, '0')
}

/** Unsigned decimal of the masked bit pattern. */
export function toUDec(code: number, width: number): string {
  return toUnsigned(code, width).toString(10)
}

/** Signed decimal (the code as-is). */
export function toSDec(code: number): string {
  return String(code)
}

/** Address bits needed for `depth` words (minimum 1). */
export function addrBits(depth: number): number {
  return Math.max(1, Math.ceil(Math.log2(depth)))
}

/** Hex address digits for `depth` words (minimum 1). */
export function addrHexDigits(depth: number): number {
  return Math.max(1, Math.ceil(addrBits(depth) / 4))
}

export function addrHex(addr: number, depth: number): string {
  return addr.toString(16).toUpperCase().padStart(addrHexDigits(depth), '0')
}
