/** Small helpers for fixed-width binary values. Bit 0 is always the least significant bit. */
export type Bit = 0 | 1;
export const mask = (n: number) => (n >= 32 ? 0xffffffff : 2 ** n - 1);
export const bit = (v: number, i: number): Bit => (Math.floor(v / 2 ** i) % 2 === 1 ? 1 : 0);
export const not = (b: Bit): Bit => (b ? 0 : 1);
export const flipBit = (v: number, i: number) => (bit(v, i) ? v - 2 ** i : v + 2 ** i);
export const bin = (v: number, n: number) => (v >>> 0).toString(2).padStart(n, '0').slice(-n);
export const hex = (v: number, digits: number) => (v >>> 0).toString(16).toUpperCase().padStart(digits, '0');
/** Bits from most significant to least significant. */
export const bitsMsb = (v: number, n: number): Bit[] => Array.from({ length: n }, (_, i) => bit(v, n - 1 - i));
export const fromBits = (msbFirst: readonly Bit[]) => msbFirst.reduce<number>((a, b) => a * 2 + b, 0);
/** Two's complement value of an n-bit pattern. */
export const signed = (v: number, n: number) => (bit(v, n - 1) ? v - 2 ** n : v);
export const group = (s: string, k = 4) => s.replace(new RegExp(`\\B(?=(.{${k}})+$)`, 'g'), ' ');
