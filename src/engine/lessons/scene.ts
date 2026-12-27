/** The small drawings of the guided examples, as data. Each stop of a lesson has one scene. */
import type { Lbl, PartDef, Question } from '../sheets/types';
import type { Bit } from '../bits';
import type { Cell, Term } from '../kmap';
import type { Netlist } from '../net';
import type { Board, WireSpec } from '../wiring';
import type { Lesson } from './types';

export interface CodeLine { l: string; cm?: string; /** Runs now. */ on?: boolean; /** Not written yet: the place stays empty. */ off?: boolean }
export interface Reg { n: Lbl; c?: Lbl; v: string; on?: boolean }
export interface Field { n: string; w: number; v: string; s?: string; on?: boolean }
/** `m`: marks under the bits, one letter for each: k kept, c cleared, s set, f flipped, n new, space nothing. */
export interface Bits { l: Lbl; b: string; m?: string; d?: Lbl }
export interface MemRow { a: string; n?: string; v: string; on?: boolean }
export interface Stack { h: Lbl; sp: number; rows: { a: string; n?: string; v: Lbl; on?: boolean; fr?: boolean }[] }
export interface Call { er: string[]; ed: string[]; /** Index of the jal and of the jr $ra. */ jal: number; jr: number; go?: 'call' | 'ret'; on?: [0 | 1, number] }
/** Gates with the values on their wires. `ctl` names the inputs that select or enable. */
export interface NetPic { net: Netlist; v: Record<string, Bit>; ctl?: string[]; focus?: string[] }
/** A Karnaugh map. */
export interface MapPic { n: number; f: Cell[]; groups?: Term[]; sel?: number[] }
/** Registers, gates and wires. `lit` names the sources whose wires this stop is about. */
export interface WirePic { spec: WireSpec; b: Board; lit?: string[] }
/** `net`, `map` and `wire` are drawings; the other kinds are small tables. */
export interface Scene { net?: NetPic; map?: MapPic; wire?: WirePic; c?: string; layers?: { t: Lbl; s?: Lbl; on?: boolean }[]; code?: CodeLine[]; regs?: Reg[]; fields?: Field[]; bits?: Bits[]; mem?: { h?: Lbl; rows: MemRow[] }; grid?: { head?: Lbl[]; rows: Lbl[][]; on?: number[] }; stacks?: Stack[]; call?: Call; note?: Lbl }
export type Film = Lesson & { film: Scene[] };
/** Lines of code: everything after `upto` is not written yet, and line `at` runs now. */
export const lines = (src: [string, string?][], upto: number, at = upto): CodeLine[] => src.map(([l, cm], i) => ({ l, cm, on: i === at, off: i > upto }));
/** A question of a sheet with other numbers. Seed 0 is the paper's own question, so it is never used in a lesson. */
export const fresh = (list: Question[]) => (q: string, p: string, first = 7): PartDef => { const d = list.find((z) => z.id === q)!.parts.find((z) => z.id === p)!; const paper = JSON.stringify(d.build(0)); return { id: '3', more: true, build: (seed) => { let n = seed || first; while (JSON.stringify(d.build(n)) === paper) n += 100; return d.build(n); } }; };
