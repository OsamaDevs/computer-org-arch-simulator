/** The small drawings of the guided examples of Chapters 6 and 7, as data. Each stop of a lesson has one scene. */
import type { Lbl, PartDef, Question } from '../sheets/types';
import type { Lesson } from './types';

export interface CodeLine { l: string; cm?: string; /** Runs now. */ on?: boolean; /** Not written yet: the place stays empty. */ off?: boolean }
export interface Reg { n: string; c?: Lbl; v: string; on?: boolean }
export interface Field { n: string; w: number; v: string; s?: string; on?: boolean }
/** `m`: marks under the bits, one letter for each: k kept, c cleared, s set, f flipped, n new, space nothing. */
export interface Bits { l: string; b: string; m?: string; d?: Lbl }
export interface MemRow { a: string; n?: string; v: string; on?: boolean }
export interface Stack { h: Lbl; sp: number; rows: { a: string; n?: string; v: Lbl; on?: boolean; fr?: boolean }[] }
export interface Call { er: string[]; ed: string[]; /** Index of the jal and of the jr $ra. */ jal: number; jr: number; go?: 'call' | 'ret'; on?: [0 | 1, number] }
export interface Scene { c?: string; layers?: { t: Lbl; s?: Lbl; on?: boolean }[]; code?: CodeLine[]; regs?: Reg[]; fields?: Field[]; bits?: Bits[]; mem?: { h?: Lbl; rows: MemRow[] }; grid?: { head?: Lbl[]; rows: Lbl[][]; on?: number[] }; stacks?: Stack[]; call?: Call; note?: Lbl }
export type Film = Lesson & { film: Scene[] };
/** Lines of code: everything after `upto` is not written yet, and line `at` runs now. */
export const lines = (src: [string, string?][], upto: number, at = upto): CodeLine[] => src.map(([l, cm], i) => ({ l, cm, on: i === at, off: i > upto }));
/** A question of a sheet with other numbers. Seed 0 is the paper's own question, so it is never used in a lesson. */
export const fresh = (list: Question[]) => (q: string, p: string, first = 7): PartDef => { const d = list.find((z) => z.id === q)!.parts.find((z) => z.id === p)!; const paper = JSON.stringify(d.build(0)); return { id: '3', more: true, build: (seed) => { let n = seed || first; while (JSON.stringify(d.build(n)) === paper) n += 100; return d.build(n); } }; };
