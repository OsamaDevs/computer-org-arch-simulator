import type { Bit } from './bits';
import { bit } from './bits';
import type { Netlist, NetGate } from './net';
/** A product term: bits set in `care` are fixed to the matching bit of `val`. */
export interface Term { care: number; val: number }
export type Cell = 0 | 1 | 'x';
const pop = (n: number) => { let c = 0; for (; n; n &= n - 1) c++; return c; };
export const covers = (t: Term, m: number) => (m & t.care) === t.val;
export const termCells = (t: Term, n: number) => Array.from({ length: 2 ** n }, (_, m) => m).filter((m) => covers(t, m));
export const GRAY = [0, 1, 3, 2];
/** Map shape of the slides: 2 variables 2×2, 3 variables A by BC, 4 variables AB by CD, columns 00 01 11 10. */
export const shape = (n: number) => (n === 2 ? { rows: [0, 1], cols: [0, 1] } : n === 3 ? { rows: [0, 1], cols: GRAY } : { rows: GRAY, cols: GRAY });
export const cellAt = (n: number, r: number, c: number) => { const s = shape(n); return s.rows[r] * s.cols.length + s.cols[c]; };
/** The group formed by exactly these cells, or null when they do not form a valid rectangle of 1, 2, 4, 8 or 16. */
export function asGroup(cells: number[], n: number): Term | null {
  if (!cells.length) return null; const all = 2 ** n - 1; let and = all, or = 0; for (const c of cells) { and &= c; or |= c; }
  const t = { care: all & ~(and ^ or), val: and }; return 2 ** (n - pop(t.care)) === cells.length ? t : null;
}
export function primes(f: Cell[], n: number, target: Bit = 1): Term[] {
  const ok = (m: number) => f[m] === target || f[m] === 'x'; const all = 2 ** n - 1; const imp: Term[] = [];
  for (let care = 0; care <= all; care++) for (let val = 0; val <= all; val++) if ((val & ~care) === 0 && termCells({ care, val }, n).every(ok)) imp.push({ care, val });
  return imp.filter((a) => !imp.some((b) => b !== a && (b.care & a.care) === b.care && b.care !== a.care && (a.val & b.care) === b.val));
}
/** Every minimal cover: fewest terms, then fewest literals. */
export function minimalCovers(f: Cell[], n: number, target: Bit = 1): Term[][] {
  const need = f.flatMap((v, m) => (v === target ? [m] : [])); if (!need.length) return [[]];
  const p = primes(f, n, target).filter((t) => need.some((m) => covers(t, m))); let best = Infinity, lit = Infinity; let out: Term[][] = [];
  const go = (chosen: Term[], left: number[], from: number) => {
    if (!left.length) { const l = chosen.reduce((a, t) => a + pop(t.care), 0); if (chosen.length < best || (chosen.length === best && l < lit)) { best = chosen.length; lit = l; out = [chosen]; } else if (chosen.length === best && l === lit && !out.some((o) => o.every((t) => chosen.includes(t)))) out.push(chosen); return; }
    if (chosen.length >= best) return; void from;
    for (const t of p) if (covers(t, left[0])) go([...chosen, t], left.filter((m) => !covers(t, m)), 0);
  };
  go([], need, 0); return out.map((c) => [...c].sort((a, b) => pop(a.care) - pop(b.care) || a.val - b.val));
}
const lits = (t: Term, vars: string[]) => vars.flatMap((v, i) => { const b = vars.length - 1 - i; return bit(t.care, b) ? [[v, bit(t.val, b)] as [string, Bit]] : []; });
export const product = (t: Term, vars: string[]) => lits(t, vars).map(([v, b]) => v + (b ? '' : "'")).join('') || '1';
/** Complement of a group of 0s, as a sum factor. */
export const sum = (t: Term, vars: string[]) => { const l = lits(t, vars).map(([v, b]) => v + (b ? "'" : '')); return l.length > 1 ? `(${l.join(' + ')})` : l[0] ?? '0'; };
export const sopText = (c: Term[], vars: string[]) => (c.length ? c.map((t) => product(t, vars)).join(' + ') : '0');
export const posText = (c: Term[], vars: string[]) => (c.length ? c.map((t) => sum(t, vars)).join('') : '1');
export type Impl = 'and-or' | 'nand' | 'or-and' | 'nor';
/** Two-level circuit for a cover. SOP gives AND-OR or NAND-NAND; POS gives OR-AND or NOR-NOR. */
export function implement(c: Term[], vars: string[], kind: Impl): Netlist {
  const sop = kind === 'and-or' || kind === 'nand', same = kind === 'nand' || kind === 'nor'; const first: NetGate['t'] = kind === 'and-or' ? 'AND' : kind === 'nand' ? 'NAND' : kind === 'or-and' ? 'OR' : 'NOR'; const last: NetGate['t'] = kind === 'and-or' ? 'OR' : kind === 'nand' ? 'NAND' : kind === 'or-and' ? 'AND' : 'NOR';
  const constant = !c.length || c.some((t) => !t.care); if (constant) { const v = c.length ? (sop ? '1' : '0') : sop ? '0' : '1'; return { inputs: [...vars, v], gates: [{ id: 'g', t: 'BUF', in: [v] }], outs: [{ name: 'F', from: 'g' }] }; }
  const name = (v: string, pos: boolean) => v + (pos ? '' : "'"); const gates: NetGate[] = []; const refs: string[] = [];
  c.forEach((t, i) => { const l = lits(t, vars).map(([v, b]) => [v, sop ? !!b : !b] as const);
    if (l.length === 1) refs.push(name(l[0][0], same && c.length > 1 ? !l[0][1] : l[0][1])); else { const id = 'p' + i; gates.push({ id, t: c.length === 1 && same ? first : first, in: l.map(([v, p]) => name(v, p)) }); refs.push(id); } });
  if (refs.length === 1) { const g = refs[0]; if (!gates.length) gates.push({ id: 'g', t: 'BUF', in: [g] }); else if (same) gates.push({ id: 'g', t: first, in: [g, g] }); return { inputs: vars, gates, outs: [{ name: 'F', from: gates[gates.length - 1].id }] }; }
  gates.push({ id: 'g', t: last, in: refs, alt: same }); return { inputs: vars, gates, outs: [{ name: 'F', from: 'g' }] };
}
/** The cells of a larger legal group around this one, or null when it cannot grow. */
export const growTo = (g: Term, f: Cell[], n: number, target: Bit): number[] | null => { const p = primes(f, n, target).find((q) => (q.care & g.care) === q.care && q.care !== g.care && (g.val & q.care) === q.val); return p ? termCells(p, n) : null; };
