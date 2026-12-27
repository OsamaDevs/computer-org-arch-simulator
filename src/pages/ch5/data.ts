import { hex, group, bin } from '../../engine/bits';
import { disasm } from '../../engine/basic';
export type Base = 'hex' | 'dec' | 'bin';
export const fmt = (v: number, bits: number, b: Base) => (b === 'hex' ? hex(v, Math.ceil(bits / 4)) : b === 'dec' ? String(v) : group(bin(v, bits)));
/** The instruction in words. When addresses are shown in decimal, its address is decimal too. */
export const mnemonic = (w: number, b: Base) => (b === 'dec' && ((w >> 12) & 7) < 7 ? disasm(w).replace(/[0-9A-F]{3}$/, (a) => String(parseInt(a, 16))) : disasm(w));
export interface Prog { id: string; src: string; pc: number; ac: number; e: 0 | 1; base?: Base; o?: { FGI?: 0 | 1; FGO?: 0 | 1; INPR?: number } }
/** The first example: the two operations of the lesson above, with small numbers. */
export const FIRST: Prog = { id: 'm.p0', src: '010: ADD 016\n011: AND 017\n012: HLT\n016: 0005\n017: 000A', pc: 0x10, ac: 7, e: 0 };
export const PROGS: Prog[] = [
  { id: 'm.p1', src: '3AF: ADD I 32E\n32E: 09AC\n9AC: 8B9F', pc: 0x3af, ac: 0x7ec3, e: 0 },
  { id: 'm.p2', src: '010: BSA 020\n011: HLT\n021: CIL\n022: CMA\n023: BUN I 020', pc: 0x10, ac: 0xa000, e: 1 },
  { id: 'm.p3', src: '010: CLA\n011: ADD 016\n012: BUN 014\n013: HLT\n014: AND 017\n015: BUN 013\n016: C1A5\n017: 93C6', pc: 0x10, ac: 0, e: 0 },
  { id: 'm.p5', src: '100: CLA\n101: ADD 106\n102: ISZ 107\n103: BUN 101\n104: STA 108\n105: HLT\n106: 0005\n107: FFFD', pc: 0x100, ac: 0, e: 0 },
];
/** Slide demo, decimal addresses: interrupted while executing 255; 256 is saved at 0; service routine at 1120. */
export const INTERRUPT: Prog = { id: 'm.p4', src: '001: BUN 460\n0FE: ION\n0FF: INC\n100: INC\n101: HLT\n460: STA 470\n461: INP\n462: STA 471\n463: LDA 470\n464: BUN I 000', pc: 254, ac: 0, e: 0, base: 'dec', o: { FGI: 1, FGO: 0, INPR: 65 } };
export const PRINT: Prog = { id: 'm.p6', src: '010: SKI\n011: BUN 010\n012: INP\n013: SKO\n014: BUN 013\n015: OUT\n016: BUN 010', pc: 0x10, ac: 0x1200, e: 0 };
