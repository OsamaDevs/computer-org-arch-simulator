import type { Bit } from './bits';
import { bit, mask } from './bits';
import { evalAst, parse } from './logic';
/** 4-bit ripple of full adders: carry[i] enters stage i. */
export function ripple(a: number, b: number, cin: Bit, n = 4) { const c: Bit[] = [cin], s: Bit[] = []; for (let i = 0; i < n; i++) { const x = bit(a, i), y = bit(b, i), z = c[i]; s.push((x ^ y ^ z) as Bit); c.push(((z & (x ^ y)) | (x & y)) as Bit); } return { c, s, S: s.reduce<number>((q, v, i) => q | (v << i), 0), out: c[n] }; }
/** Fig. 4-7: M = 0 adds, M = 1 subtracts through the XOR gates. */
export const addSub = (m: Bit, a: number, b: number) => { const y = m ? ~b & 15 : b; return { y, ...ripple(a, y, m) }; };
/** Fig. 4-8: a chain of half adders that adds 1. */
export function increment(b: number, n = 4) { const c: Bit[] = [1], s: Bit[] = []; for (let i = 0; i < n; i++) { s.push((bit(b, i) ^ c[i]) as Bit); c.push((bit(b, i) & c[i]) as Bit); } return { c, s, S: s.reduce<number>((q, v, i) => q | (v << i), 0), out: c[n] }; }
/** What each 4×1 MUX input is wired to. */
export type YSrc = 'B' | "B'" | '0' | '1';
export const FIG49: YSrc[] = ['B', "B'", '0', '1'];
/** Sheet 1, Q6: selects are S and Cin. */
export const SHEET6: YSrc[] = ['B', '0', '1', "B'"];
export const ALSU_Y: YSrc[] = ['0', 'B', "B'", '1'];
export const yOf = (s: YSrc, b: number) => (s === 'B' ? b : s === "B'" ? ~b & 15 : s === '0' ? 0 : 15);
/** D = A + Y + Cin. */
export const arithmetic = (map: YSrc[], sel: number, cin: Bit, a: number, b: number) => { const y = yOf(map[sel], b); return { y, ...ripple(a, y, cin) }; };
/** The 16 functions of Table 4-6; row k gives F for xy = 00, 01, 10, 11 as the bits of k. */
export const LOGIC16: [string, string, string][] = [['0', 'F ← 0', 'Clear'], ['xy', 'F ← A ∧ B', 'AND'], ["xy'", "F ← A ∧ B'", ''], ['x', 'F ← A', 'Transfer A'], ["x'y", "F ← A' ∧ B", ''], ['y', 'F ← B', 'Transfer B'], ['x ⊕ y', 'F ← A ⊕ B', 'Exclusive-OR'], ['x + y', 'F ← A ∨ B', 'OR'], ["(x + y)'", "F ← (A ∨ B)'", 'NOR'], ["(x ⊕ y)'", "F ← (A ⊕ B)'", 'Exclusive-NOR'], ["y'", "F ← B'", 'Complement B'], ["x + y'", "F ← A ∨ B'", ''], ["x'", "F ← A'", 'Complement A'], ["x' + y", "F ← A' ∨ B", ''], ["(xy)'", "F ← (A ∧ B)'", 'NAND'], ['1', 'F ← all 1’s', 'Set to all 1’s']];
export const logicBit = (k: number, x: Bit, y: Bit): Bit => bit(k, 3 - (x * 2 + y));
export const logicWord = (k: number, a: number, b: number, n = 4) => Array.from({ length: n }, (_, i) => logicBit(k, bit(a, i), bit(b, i))).reduce<number>((q, v, i) => q + v * 2 ** i, 0);
/** Fig. 4-10: 00 AND, 01 OR, 10 XOR, 11 complement. */
export const logicCircuit = (s: number, a: number, b: number, n = 4) => (s === 0 ? a & b : s === 1 ? a | b : s === 2 ? a ^ b : ~a) & mask(n);
export type Shift = 'shl' | 'shr' | 'cil' | 'cir' | 'ashl' | 'ashr';
export const SHIFTS: Shift[] = ['shl', 'shr', 'cil', 'cir', 'ashl', 'ashr'];
export function shiftOp(op: Shift, r: number, n = 8) {
  const left = op === 'shl' || op === 'cil' || op === 'ashl'; const msb = bit(r, n - 1), lsb = bit(r, 0); const out = left ? msb : lsb;
  const ins: Bit = op === 'cil' ? msb : op === 'cir' ? lsb : op === 'ashr' ? msb : 0;
  return { left, out, ins, lost: op !== 'cil' && op !== 'cir', v: left ? ((r << 1) & mask(n)) | ins : (r >> 1) | (ins << (n - 1)), V: (op === 'ashl' ? msb ^ bit(r, n - 2) : 0) as Bit };
}
/** Arithmetic logic shift unit, 4 bits; serial inputs of both shifts are 0. */
export function alsu(sel: number, cin: Bit, a: number, b: number) { const s = sel & 3, u = sel >> 2; const D = arithmetic(ALSU_Y, s, cin, a, b), E = logicCircuit(s, a, b), shr = a >> 1, shl = (a << 1) & 15; return { D, E, shr, shl, F: [D.S, E, shr, shl][u] }; }
export const ALSU_ROWS: { sel: string; cin: string; f: string; name: string }[] = [
  { sel: '0000', cin: '0', f: 'A', name: 'Transfer A' }, { sel: '0000', cin: '1', f: 'A + 1', name: 'Increment A' }, { sel: '0001', cin: '0', f: 'A + B', name: 'Addition' }, { sel: '0001', cin: '1', f: 'A + B + 1', name: 'Add with carry' }, { sel: '0010', cin: '0', f: "A + B'", name: 'Subtract with borrow' }, { sel: '0010', cin: '1', f: "A + B' + 1", name: 'Subtraction' }, { sel: '0011', cin: '0', f: 'A − 1', name: 'Decrement A' }, { sel: '0011', cin: '1', f: 'A', name: 'Transfer A' },
  { sel: '0100', cin: '×', f: 'A ∧ B', name: 'AND' }, { sel: '0101', cin: '×', f: 'A ∨ B', name: 'OR' }, { sel: '0110', cin: '×', f: 'A ⊕ B', name: 'XOR' }, { sel: '0111', cin: '×', f: "A'", name: 'Complement A' }, { sel: '10××', cin: '×', f: 'shr A', name: 'Shift right' }, { sel: '11××', cin: '×', f: 'shl A', name: 'Shift left' }];
export const alsuRow = (sel: number, cin: Bit) => (sel < 4 ? sel * 2 + cin : sel < 8 ? sel + 4 : sel < 12 ? 12 : 13);
/** Register transfer playground: 8-bit registers and an 8-word memory. */
export type RName = 'R1' | 'R2' | 'R3' | 'AR' | 'BR' | 'DR';
export interface RT { R1: number; R2: number; R3: number; AR: number; /** Only the statement of Sheet 1 Q4 uses it. */ BR?: number; DR: number; M: number[] }
export type Dst = RName | 'M[AR]';
export type Src = RName | 'M[AR]' | 'M[R3]' | 'R1 + R2' | 'AR + BR' | 'R1 ∨ R2' | 'R1 − R2';
export interface Stmt { cond: string; ops: { d: Dst; s: Src }[] }
export const read = (m: RT, s: Src): number => (s === 'M[AR]' ? m.M[m.AR & 7] : s === 'M[R3]' ? m.M[m.R3 & 7] : s === 'R1 + R2' ? (m.R1 + m.R2) & 255 : s === 'AR + BR' ? (m.AR + (m.BR ?? 0)) & 255 : s === 'R1 ∨ R2' ? m.R1 | m.R2 : s === 'R1 − R2' ? (m.R1 + (~m.R2 & 255) + 1) & 255 : m[s as RName] ?? 0);
/** T2 is one signal, not T times 2, so it gets a letter of its own for the parser. */
export const active = (cond: string, c: Record<string, Bit>) => evalAst(parse(cond.replace(/T2/g, 't')), { ...c, t: c.T2 ?? 0 }) === 1;
/** One clock edge: every source is read before any register changes. */
export function edge(m: RT, p: Stmt[], c: Record<string, Bit>): RT { const n: RT = { ...m, M: [...m.M] }; for (const st of p) if (active(st.cond, c)) for (const o of st.ops) { const v = read(m, o.s); if (o.d === 'M[AR]') n.M[m.AR & 7] = v; else n[o.d as RName] = v; } return n; }
export const stmtText = (s: Stmt) => `${s.cond}: ${s.ops.map((o) => `${o.d} ← ${o.s}`).join(', ')}`;
