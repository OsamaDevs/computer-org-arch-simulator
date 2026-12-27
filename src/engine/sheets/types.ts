/** The sheet questions as data: what is asked, what the student fills in, and how each answer is judged. No React here. */
import type { Controls } from '../basic';
import type { WireSpec } from '../wiring';
/** One text in both languages. */
export type Tx = readonly [en: string, ar: string];
/** Something to say: a text pair, or a key of the site dictionary with its values. */
export type Say = Tx | { k: string; v?: Record<string, string | number> };
/** A label is a text pair, or a plain string that is code in both languages. */
export type Lbl = Tx | string;
export type Trap = readonly [value: string, say: Tx];
export interface Cell {
  k: string; want: string; as: 'bin' | 'hex' | 'dec' | 'pick' | 'asm' | 'term' | 'sop';
  /** `sop` is a logic expression over these variables; every equal expression that is as short counts. */ vars?: string[];
  /** Digits (bin, hex) or a width in characters. */ size?: number;
  /** Choices of a `pick`; `want` is the index as text. */ opts?: Lbl[];
  /** Other spellings of a `term`. */ also?: RegExp;
  /** Wrong values that show a known mistake, and what to say about each. */ traps?: Trap[];
  /** What to check when the value is wrong in another way. */ no: Tx;
  name: Lbl;
}
export type Fig = { f: 'wire'; spec: WireSpec } | { f: 'map'; n: number; cells: (0 | 1 | 'x')[]; groups: { care: number; val: number }[] } | { f: 'mux'; y: string[] } | { f: 'gates'; id: string } | { f: 'stack'; cols: { h: Tx; sp: number; rows: string[] }[] };
export interface Grid { head?: Lbl[]; rows: (Lbl | Cell)[][]; /** This many rows form a trace table: a narrow screen shows them as columns. The rows after them stand below. */ turn?: number }
export type Step = Tx | { code: string } | { fig: Fig } | { grid: { head?: Lbl[]; rows: Lbl[][]; turn?: number } };
export interface PoolItem { text: string; ctl?: Controls; /** Why this can never be one pulse. */ bad?: Tx }
export interface Goal { reg: 'IR' | 'AC' | 'DR' | 'TR'; what: string; keep: ('AC' | 'DR' | 'PC' | 'TR')[]; op: 'M[PC]' | 'AC + TR' | 'AC ∧ TR' | 'DR + AC' | 'DR ∧ AC' }
export type Regs = Record<string, number>;
export interface Got { regs: Regs; mem: Record<string, number[]> }
export interface Case { regs?: Regs; mem?: Record<string, number[]>; want: { regs?: Regs; mem?: Record<string, number[]> } }
/** A known wrong idea: `is` is true when the result of a case is what that idea gives. It is named only when all cases agree. */
export interface Spot { say: Tx; is: (c: Case, g: Got) => boolean }
export interface MipsSpec {
  /** Name in C and register, shown above the editor. */ map: [string, string][];
  starter: string; model: string;
  /** `lines`: only the statements. `fn`: a function (and main) that is also called directly with other inputs. */
  shape: 'lines' | 'fn'; cases: Case[];
  /** Register that holds the start of each array. */ bases?: Record<string, string>;
  /** `lw`/`sw` with the index in place of the byte offset. */ index?: { i: number; base: string }[];
  spots?: Spot[];
  fn?: { name: string; /** What the student's own main must leave behind; absent when only the function is asked for. */ main?: Case['want']; /** Functions that `name` calls. */ calls?: string[]; /** Say so when the stack is not used. */ stack?: boolean };
}
export type Work =
  | { t: 'grid'; grid: Grid }
  | { t: 'cond'; ops: [string, string]; vars: [string, string] }
  | { t: 'transfer'; want: Controls }
  | { t: 'signals'; want: Controls }
  | { t: 'order'; pool: PoolItem[]; goal: Goal }
  | { t: 'rows'; id: string; out: string }
  | { t: 'mips'; spec: MipsSpec }
  | { t: 'wire'; spec: WireSpec }
  | { t: 'self'; how: 'write' | 'draw'; list: Tx[] };
export interface Part {
  task: Tx[]; given?: { code?: string; grid?: { head?: Lbl[]; rows: Lbl[][] } };
  work: Work; hint: Tx; first: Tx; steps: Step[]; /** Where the paper or its solution differs. */ notes?: Tx[];
}
export interface PartDef { id: string; /** Seed 0 is the paper's own question; any other seed gives new numbers. */ build: (seed: number) => Part; more: boolean }
export interface Question { id: string; sheet: 1 | 2 | 3 | 4; n: Lbl; title: Tx; learn: string[]; parts: PartDef[] }
/** Every answer is a flat record, so a draft can be stored as it is. */
export type Answer = Record<string, string>;
export interface Report { ok: boolean; empty?: boolean; cells?: Record<string, boolean>; say: Say[] }
