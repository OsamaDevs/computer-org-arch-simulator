import type { Bit } from './bits';
import { bit, not } from './bits';
import type { Netlist } from './net';
export type FF = 'SR' | 'D' | 'JK' | 'T';
/** Q(t+1). SR = 11 is indeterminate, returned as null. */
export function nextQ(k: FF, a: Bit, b: Bit, q: Bit | null): Bit | null {
  if (k === 'D') return a; if (k === 'T') return q === null ? null : a ? not(q) : q;
  if (a && b) return k === 'SR' ? null : q === null ? null : not(q); return a ? 1 : b ? 0 : q;
}
/** Fig. 1-25. */
export const FIG125: Netlist = { inputs: ['A', 'B', 'x'], gates: [{ id: 'a1', t: 'AND', in: ['A', 'x'] }, { id: 'a2', t: 'AND', in: ['B', 'x'] }, { id: 'da', t: 'OR', in: ['a1', 'a2'] }, { id: 'db', t: 'AND', in: ["A'", 'x'] }, { id: 'y1', t: 'AND', in: ['A', "x'"] }, { id: 'y2', t: 'AND', in: ['B', "x'"] }, { id: 'y', t: 'OR', in: ['y1', 'y2'] }], outs: [{ name: 'DA', from: 'da' }, { name: 'DB', from: 'db' }, { name: 'y', from: 'y' }] };
export const fig125 = (A: Bit, B: Bit, x: Bit) => ({ A: (A & x) | (B & x), B: not(A) & x, y: (A & not(x)) | (B & not(x)) } as { A: Bit; B: Bit; y: Bit });
export const HALF: Netlist = { inputs: ['x', 'y'], gates: [{ id: 's', t: 'XOR', in: ['x', 'y'] }, { id: 'c', t: 'AND', in: ['x', 'y'] }], outs: [{ name: 'S', from: 's' }, { name: 'C', from: 'c' }] };
export const FULL: Netlist = { inputs: ['x', 'y', 'z'], gates: [{ id: 'p', t: 'XOR', in: ['x', 'y'] }, { id: 'g', t: 'AND', in: ['x', 'y'] }, { id: 's', t: 'XOR', in: ['p', 'z'] }, { id: 'a', t: 'AND', in: ['p', 'z'] }, { id: 'c', t: 'OR', in: ['a', 'g'] }], outs: [{ name: 'S', from: 's' }, { name: 'C', from: 'c' }] };
const inv = (v: string, b: Bit) => (b ? v : v + "'");
/** Fig. 2-1: active-high outputs, enabled when E = 1. */
export const DEC38: Netlist = { inputs: ['A2', 'A1', 'A0', 'E'], gates: Array.from({ length: 8 }, (_, i) => ({ id: 'd' + i, t: 'AND' as const, in: [inv('A2', bit(i, 2)), inv('A1', bit(i, 1)), inv('A0', bit(i, 0)), 'E'] })), outs: Array.from({ length: 8 }, (_, i) => ({ name: 'D' + i, from: 'd' + i })) };
/** Fig. 2-2: NAND gates, so outputs and enable are active low. */
export const DEC24N: Netlist = { inputs: ['A1', 'A0', 'E'], gates: Array.from({ length: 4 }, (_, i) => ({ id: 'd' + i, t: 'NAND' as const, in: [inv('A1', bit(i, 1)), inv('A0', bit(i, 0)), "E'"] })), outs: Array.from({ length: 4 }, (_, i) => ({ name: 'D' + i, from: 'd' + i })) };
/** One 2-to-4 block with active-high enable, the part used twice in Fig. 2-3. */
export const dec24 = (a: number, e: Bit): Bit[] => Array.from({ length: 4 }, (_, i) => (e && i === a ? 1 : 0));
export const dec38from24 = (a: number): Bit[] => [...dec24(a & 3, not(bit(a, 2))), ...dec24(a & 3, bit(a, 2))];
export const ENC83: Netlist = { inputs: ['D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0'], gates: [0, 1, 2].map((k) => ({ id: 'a' + k, t: 'OR' as const, in: Array.from({ length: 8 }, (_, i) => i).filter((i) => bit(i, k)).map((i) => 'D' + i) })), outs: [2, 1, 0].map((k) => ({ name: 'A' + k, from: 'a' + k })) };
export const MUX41: Netlist = { inputs: ['S1', 'S0', 'I0', 'I1', 'I2', 'I3'], gates: [...Array.from({ length: 4 }, (_, i) => ({ id: 'g' + i, t: 'AND' as const, in: ['I' + i, inv('S1', bit(i, 1)), inv('S0', bit(i, 0))] })), { id: 'y', t: 'OR', in: ['g0', 'g1', 'g2', 'g3'] }], outs: [{ name: 'Y', from: 'y' }] };
/** Registers are 4-bit numbers with A3 as the leftmost, most significant bit. */
export interface RegCtl { load: Bit; clear: Bit; d: number; gated: Bit }
/** Fig. 2-6 loads on every clock that reaches it; Fig. 2-7 always gets the clock and holds unless Load = 1. */
export const regNext = (q: number, c: RegCtl, parallel: boolean) => (c.clear ? 0 : parallel ? (c.load ? c.d : q) : c.gated ? c.d : q) & 15;
export const shiftNext = (q: number, si: Bit) => ({ q: (si << 3) | (q >> 1), out: (q & 1) as Bit });
export const uniNext = (q: number, s: number, siR: Bit, siL: Bit, d: number, clear: Bit) => (clear ? 0 : s === 0 ? q : s === 1 ? (siR << 3) | (q >> 1) : s === 2 ? ((q << 1) & 15) | siL : d & 15);
export const MEMWORDS = (k: number) => 2 ** k;
export const wordsText = (k: number) => (k >= 30 ? 2 ** (k - 30) + 'G' : k >= 20 ? 2 ** (k - 20) + 'M' : k >= 10 ? 2 ** (k - 10) + 'K' : String(2 ** k));
