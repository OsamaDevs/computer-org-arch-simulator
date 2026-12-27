/** Short builders for the lessons of Chapters 1 to 4. */
import { x, type Rng } from '../sheets/make';
import type { Cell, Lbl, Part, Step, Trap, Tx } from '../sheets/types';
import type { Bits, Scene } from './scene';
/** A question with a small table to fill in. */
export const Q = (task: Tx[], hint: Tx, first: Tx, steps: Step[], rows: (Lbl | Cell)[][], head?: Lbl[]): Part => ({ task, hint, first, steps, work: { t: 'grid', grid: { head, rows } } });
export const code = (p: Part, c: string): Part => ({ ...p, given: { code: c } });
/** Leaves out wrong values that are right this time, and doubles. */
export const wrong = (want: string, l: readonly (readonly [string, Tx])[]): Trap[] => l.filter(([v], i) => v !== want && l.findIndex((q) => q[0] === v) === i);
export const mix = <T,>(r: Rng, l: readonly T[]) => r.some(l, l.length);
export const S = (n: number) => [n >> 1, n & 1].join('');
export const bitsPic = (bits: Bits[], more: Partial<Scene> = {}): Scene => ({ bits, ...more });
export const NOW = x('now', 'الآن'), AFTER = x('after the clock', 'بعد الساعة'), OP = x('Operation', 'العملية'), RES = x('Result', 'الناتج');
