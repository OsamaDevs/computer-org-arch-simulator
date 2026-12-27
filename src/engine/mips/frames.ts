/** What a program did to the stack and to the call chain, one record per instruction. The engine is only read, never changed. */
import { decode, jumpTarget, REG } from './isa';
import type { Session } from './session';

export const TOP = 0x7fffeffc;
export interface Call { /** Address of the jal. */ site: number; /** Function that ran the jal, and the called function. */ from: string; to: string; ret: number }
export interface Frame { of: string; lo: number; hi: number }
export interface Pic { sp: [number, number]; words: [number[], number[]]; names: [Record<number, string>, Record<number, string>]; frames: [Frame[], Frame[]]; hit: number; text: string }
export interface Rec { calls: Call[]; /** The pair to draw: the call that just ended, or the newest open one. */ show: Call | null; phase: 'idle' | 'call' | 'in' | 'ret'; /** Where jr $ra really went, when that is not after the jal. */ wrong: number | null; pic: Pic | null; names: Record<number, string>; frames: Frame[] }
export const REC0: Rec = { calls: [], show: null, phase: 'idle', wrong: null, pic: null, names: {}, frames: [] };
/** Deepest number of words the program puts on the stack, from its addi $sp lines. */
export const depth = (src: string) => [...src.matchAll(/addi\s+\$sp,\s*\$sp,\s*-(\d+)/g)].reduce((a, m) => a + +m[1] / 4, 0);
export const words = (s: Pick<Session, 'word'>, n: number) => Array.from({ length: n + 2 }, (_, i) => s.word(TOP - 4 * i));
/** Functions of the program, by the address they start at. */
export function functions(s: Pick<Session, 'stmts' | 'labelAt'>): { at: number; name: string }[] {
  const t = new Set(s.stmts.filter((x) => x.word >>> 26 === 3).map((x) => jumpTarget(x.addr, decode(x.word).addr26)));
  return [{ at: s.stmts[0]?.addr ?? 0, name: 'main' }, ...[...t].sort((a, b) => a - b).map((at) => ({ at, name: s.labelAt(at) ?? '?' }))];
}
export const inside = (s: Pick<Session, 'stmts' | 'labelAt'>, a: number) => functions(s).filter((f) => f.at <= a).pop()?.name ?? 'main';
/** The record after the instruction `s.last`. `before` holds the stack words from before it. */
export function record(p: Rec, s: Session, before: number[]): Rec {
  const l = s.last; if (!l) return p; const d = decode(l.stmt.word), a0 = l.stmt.addr, fn = inside(s, a0); let { calls, names, frames } = p; let show = p.show, phase: Rec['phase'] = calls.length ? 'in' : p.phase === 'idle' ? 'idle' : 'ret', wrong: number | null = null;
  if (d.name === 'jal') { const to = jumpTarget(a0, d.addr26); const c: Call = { site: a0, from: fn, to: s.labelAt(to) ?? '?', ret: a0 + 4 }; calls = [...calls, c]; show = c; phase = 'call'; }
  else if (d.name === 'jr' && calls.length) { const c = calls[calls.length - 1]; const got = l.after.pc >>> 0; wrong = got === c.ret ? null : got; show = c; phase = 'ret'; calls = calls.slice(0, -1); }
  else if (calls.length) show = calls[calls.length - 1];
  const sp0 = l.before.r[29] >>> 0, sp1 = l.after.r[29] >>> 0; const mem = d.f[0].v === 35 || d.f[0].v === 43; const at = mem && d.rs === 29 ? (sp0 + d.imm) >>> 0 : 0; let pic = p.pic;
  if (sp0 !== sp1 || at) {
    const n0 = names, f0 = frames;
    if (d.name === 'sw') names = { ...names, [at]: REG[d.rt] };
    if (sp1 < sp0) frames = [...frames, { of: fn, lo: sp1, hi: sp0 - 4 }];
    else if (sp1 > sp0) { frames = frames.filter((f) => f.lo >= sp1); names = Object.fromEntries(Object.entries(names).filter(([a]) => +a >= sp1)); }
    pic = { sp: [sp0, sp1], words: [before, words(s, before.length - 2)], names: [n0, names], frames: [f0, frames], hit: at, text: l.stmt.source.replace(/#.*/, '').replace(/\s+/g, ' ').trim() };
  }
  return { calls, show, phase, wrong, pic, names, frames };
}
