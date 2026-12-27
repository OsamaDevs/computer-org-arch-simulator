/** Small builders shared by the four sheets. */
import type { Cell, Lbl, Part, PartDef, Trap, Tx } from './types';
export const x = (en: string, ar: string): Tx => [en, ar];
/** Repeatable random numbers: the same seed always gives the same question. */
export function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0; const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const int = (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)); const pick = <T,>(l: readonly T[]): T => l[int(0, l.length - 1)];
  const some = <T,>(l: readonly T[], n: number): T[] => { const r = [...l], o: T[] = []; while (o.length < n && r.length) o.push(r.splice(int(0, r.length - 1), 1)[0]); return o; };
  return { int, pick, some };
}
export type Rng = ReturnType<typeof rng>;
/** Puts all comments of a program in one column. */
export function align(code: string): string { const l = code.split('\n').map((s) => /^(.*?\S)\s+(#.*)$/.exec(s)); const w = Math.max(0, ...l.map((m) => (m ? m[1].length : 0))) + 2; return code.split('\n').map((s, i) => (l[i] ? l[i]![1].padEnd(w) + l[i]![2] : s)).join('\n'); }
const neat = (p: Part): Part => ({ ...p, steps: p.steps.map((s) => ('code' in s ? { code: align(s.code) } : s)), work: p.work.t === 'mips' ? { ...p.work, spec: { ...p.work.spec, model: align(p.work.spec.model) } } : p.work });
/** `paper` are the numbers of the sheet; `gen` makes new ones. */
export function part<P extends unknown[] | []>(id: string, paper: P, build: (p: P) => Part, gen?: (r: Rng) => P): PartDef;
export function part<P>(id: string, paper: P, build: (p: P) => Part, gen?: (r: Rng) => P): PartDef;
export function part<P>(id: string, paper: P, build: (p: P) => Part, gen?: (r: Rng) => P): PartDef { return { id, more: !!gen, build: (seed) => neat(build(seed && gen ? gen(rng(seed)) : paper)) }; }
const cell = (as: Cell['as']) => (k: string, name: Lbl, want: string, no: Tx, traps: Trap[] = [], o: Partial<Cell> = {}): Cell => ({ k, name, want, as, no, traps: traps.filter(([v]) => v !== want), ...o });
export const bin = (k: string, name: Lbl, want: string, no: Tx, traps?: Trap[]) => cell('bin')(k, name, want, no, traps, { size: want.length });
export const hex = (k: string, name: Lbl, want: string, no: Tx, traps?: Trap[]) => cell('hex')(k, name, want, no, traps, { size: want.length });
export const dec = (k: string, name: Lbl, want: number, no: Tx, traps: [number, Tx][] = []) => cell('dec')(k, name, String(want), no, traps.map(([v, s]) => [String(v), s] as const));
export const asm = (k: string, name: Lbl, want: string, no: Tx, traps?: Trap[]) => cell('asm')(k, name, want, no, traps, { size: Math.max(14, want.length + 2) });
export const term = (k: string, name: Lbl, want: string, also: RegExp, no: Tx) => cell('term')(k, name, want, no, [], { also, size: 8 });
export const sop = (k: string, name: Lbl, want: string, vars: string[], no: Tx) => cell('sop')(k, name, want, no, [], { vars, size: Math.max(12, want.length + 2) });
/** `opts[want]` is right; `why[i]` explains choice i. */
export const choose = (k: string, name: Lbl, opts: Lbl[], want: number, no: Tx, why: Partial<Record<number, Tx>> = {}) => cell('pick')(k, name, String(want), no, Object.entries(why) as unknown as Trap[], { opts });
export const isCell = (c: unknown): c is Cell => typeof c === 'object' && c !== null && !Array.isArray(c) && 'want' in c;
export const isTx = (s: unknown): s is Tx => Array.isArray(s) && s.length === 2 && typeof s[0] === 'string' && typeof s[1] === 'string';
