/** One group for each bug of the review that lives in plain logic. The page side is in e2e/bugs.spec.ts. */
import { describe, expect, it } from 'vitest';
import { clock, newCpu, pulse, type Box } from '../src/engine/basic';
import { flowPath, LINES, type Edge } from '../src/engine/flow';
import { wrongReturn } from '../src/engine/mips/calls';
import { friendlyAll } from '../src/engine/mips/friendly';
import { Session } from '../src/engine/mips/session';
import { PROGRAMS } from '../src/pages/mips/programs';

/** Runs one instruction and collects the lit lines after every pulse. */
const trip = (word: number, R: 0 | 1 = 0) => { let c = newCpu({ PC: 0x10, AC: 5, R }, { 0x10: word, 0x16: 0x0007 }); const out: { box: Box; lit: Edge[] }[] = []; do { const p = pulse(c)!; c = clock(c); out.push({ box: p.box, lit: flowPath(p, c.I) }); } while (c.SC); return out; };
const pts = (d: string) => { const n: [number, number][] = []; let x = 0, y = 0; for (const m of d.matchAll(/([MHV])(-?[\d.]+)(?: (-?[\d.]+))?/g)) { if (m[1] === 'M') [x, y] = [+m[2], +m[3]]; else if (m[1] === 'H') x = +m[2]; else y = +m[2]; n.push([x, y]); } return n; };
const segs = (d: string) => pts(d).slice(1).map((b, i) => [pts(d)[i], b] as const);
/** Length two straight lines have in common. */
const shared = (a: string, b: string) => Math.max(0, ...segs(a).flatMap(([p, q]) => segs(b).map(([r, s]) => { for (const k of [0, 1] as const) { const o = k ? 0 : 1; if (p[o] === q[o] && r[o] === s[o] && p[o] === r[o]) return Math.min(Math.max(p[k], q[k]), Math.max(r[k], s[k])) - Math.max(Math.min(p[k], q[k]), Math.min(r[k], s[k])); } return 0; })));

describe('B1: the flowchart lights only the path really taken', () => {
  const cases: [string, number, Edge[], Edge[]][] = [
    ['direct', 0x1016, ['D7=0', 'I=0 dir', 'dir-mem'], ['D7=1', 'I=1 ind', 'ind-mem', 'I=1 io', 'I=0 reg']],
    ['indirect', 0x9016, ['D7=0', 'I=1 ind', 'ind-mem'], ['D7=1', 'I=0 dir', 'dir-mem', 'I=1 io', 'I=0 reg']],
    ['register', 0x7800, ['D7=1', 'I=0 reg'], ['D7=0', 'I=1 io', 'I=1 ind', 'I=0 dir', 'ind-mem', 'dir-mem', 'mem-R']],
    ['I/O', 0xf400, ['D7=1', 'I=1 io'], ['D7=0', 'I=0 reg', 'I=1 ind', 'I=0 dir', 'ind-mem', 'dir-mem', 'mem-R']],
  ];
  it.each(cases)('%s', (_, w, on, off) => { const last = trip(w).at(-1)!.lit; for (const e of on) expect(last).toContain(e); for (const e of off) expect(last).not.toContain(e); });
  it('at most one line leaves each diamond, for every instruction and every pulse', () => {
    for (let op = 0; op < 16; op++) for (const R of [0, 1] as const) for (const { lit } of trip((op << 12) | (op % 8 === 7 ? 0x800 : 0x016), R)) for (const pair of [['R=0', 'R=1'], ['D7=1', 'D7=0'], ['I=1 io', 'I=0 reg'], ['I=1 ind', 'I=0 dir'], ['ind-mem', 'dir-mem']] as [Edge, Edge][]) expect(pair.filter((e) => lit.includes(e)).length).toBeLessThan(2);
  });
  it('the path grows by whole steps: a later pulse keeps the lines of the earlier one', () => { for (const w of [0x1016, 0x9016, 0x7800, 0xf400]) { const t = trip(w); for (let i = 1; i < t.length; i++) for (const e of t[i - 1].lit) expect(t[i].lit).toContain(e); } });
});
describe('B2: lines into and out of the D7 diamond', () => {
  it('the input enters from the top', () => { const p = pts(LINES['T2-D7']); expect(p.at(-1)).toEqual([170, 252]); expect(p.at(-2)![0]).toBe(170); expect(p.at(-2)![1]).toBeLessThan(252); });
  it('no branch shares a line with the input', () => { for (const e of ['D7=1', 'D7=0'] as Edge[]) expect(shared(LINES['T2-D7'], LINES[e])).toBeLessThanOrEqual(0); expect(shared('M84 219V244H148', 'M148 244H86V270')).toBeGreaterThan(0); });
});
describe('B3: the nested-call chart matches the code', () => {
  const words = (id: string) => PROGRAMS[id].flow!.nodes.map((n) => n.text).join(' | ');
  it('saved', () => { expect(PROGRAMS.nested.src).toMatch(/sw\s+\$ra/); expect(words('nested')).toContain('push $ra'); expect(words('nested')).toMatch(/pop .*\$ra/); });
  it('forgotten', () => { expect(PROGRAMS.nestedBad.src).not.toMatch(/sw\s+\$ra/); expect(words('nestedBad')).not.toMatch(/(push|pop)[^|]*\$ra/); expect(words('nestedBad')).toContain('push $a0, $a1'); });
});
describe('B4: the first wrong return is found', () => {
  const walk = async (id: string) => { const s = new Session(PROGRAMS[id].src); for (let i = 0; i < 200 && !s.ended; i++) { await s.step(); const w = wrongReturn(s, 'sumSquare'); if (w) return { i, w }; } return null; };
  it('without the save', async () => { const r = (await walk('nestedBad'))!; expect(r.w.want).toBe(0x0040000c); expect(r.w.got).not.toBe(0x0040000c); expect(r.i).toBeLessThan(24); });
  it('never with the save', async () => expect(await walk('nested')).toBeNull());
});
describe('B12: typing mistakes get their own sentence', () => {
  const say = (l: string) => { const src = `main:\n${l}\n`; const f = friendlyAll(new Session(src).errors, src); expect(f).toHaveLength(1); return f[0]; };
  it.each([
    ['addd $t0, $t1, $t2', 'near', { w: 'addd', s: 'add' }], ['Loop', 'colon', { w: 'Loop' }], ['frob $t0', 'op1', { w: 'frob' }], ['beq $t0, $t1, Foo', 'label', { w: 'Foo' }], ['add $t0, $t1', 'form', { w: 'add', x: 'add $t1, $t2, $t3' }],
    ['add t0, $t1, $t2', 'dollar', { w: 't0' }], ['addi $t0, $t1, $t2', 'type', { w: '$t2' }], ['lw $t0, 8[$s1]', 'bracket', {}], ['$t0 = 5', 'equals', {}], ['sll $t0, $t1, 40', 'range', {}],
  ] as const)('%s', (l, k, v) => { const f = say(l); expect(f.k).toBe(k); expect(f.line).toBe(2); expect(f.v).toMatchObject(v); });
  it('a label with other capital letters', () => { const src = 'main: jal doubleArray\nj end\nDoubleArray: jr $ra\nend: nop'; expect(friendlyAll(new Session(src).errors, src)[0]).toMatchObject({ k: 'case', v: { w: 'doubleArray', s: 'DoubleArray' } }); });
});
