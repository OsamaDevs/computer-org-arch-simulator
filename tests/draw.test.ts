import { describe, expect, it } from 'vitest';
import type { Bit } from '../src/engine/bits';
import { convert, type Base } from '../src/engine/data';
import { asGroup, growTo, type Cell as MapCell } from '../src/engine/kmap';
import { complementOwn, convertOwn, edgeOwn, flopOwn, signedOwn, subtractOwn, type Own } from '../src/engine/own';
import type { RT, Stmt } from '../src/engine/rt';
import { nextQ, type FF } from '../src/engine/seq';
import { check, judge } from '../src/engine/sheets/check';
import { sop, x } from '../src/engine/sheets/make';
import { SHEET1 } from '../src/engine/sheets/sheet1';
import type { Work } from '../src/engine/sheets/types';
import { join, judgeWires, layout, model, NONE, setGates, togglePart, write, type Board, type WireSpec } from '../src/engine/wiring';
import { cells, en, wants } from './answers';

const spec = (q: string, seed = 0): WireSpec => { const w = SHEET1.find((z) => z.id === q)!.parts[0].build(seed).work; if (w.t !== 'wire') throw new Error(q); return w.spec; };
const Q1 = spec('s1q1'), Q4 = spec('s1q4'); const say = (s: WireSpec, b: Board) => en(judgeWires(s, { b: write(b) })); const ok = (s: WireSpec, b: Board) => judgeWires(s, { b: write(b) }).ok;
/** Draws wires by name, the way a student taps them. */
const draw = (s: WireSpec, b: Board, l: [string, string][]) => l.reduce((a, [f, t]) => { const j = join(s, a, f, t); expect(j.bad, `${f} to ${t}: ${j.say[0]}`).toBeFalsy(); return j.b; }, b);
const without = (b: Board, k: string): Board => ({ ...b, w: Object.fromEntries(Object.entries(b.w).filter(([q]) => q !== k)) });

describe('drawing tray', () => {
  it('asks for the two statements of Sheet 1', () => { expect(Q1.cond).toEqual([['y', 'T2']]); expect(Q1.ops).toEqual([{ d: 'R2', s: 'R1' }, { d: 'R1', s: 'R2' }]); expect(Q4.cond).toEqual([['x'], ['y', 'z']]); expect(Q4.ops).toEqual([{ d: 'AR', s: ['AR', 'BR'] }]); });
  it('accepts the drawing of Sheet 1 Q1 made wire by wire', () => {
    let b = setGates(togglePart(togglePart(NONE, 'R1'), 'R2'), 'A', 1);
    b = draw(Q1, b, [['y', 'A0'], ['T2', 'A0'], ['A0', 'R1.LD'], ['A0', 'R2.LD'], ['R1', 'R2.IN'], ['R2', 'R1.IN'], ['Clock', 'R1.CLK'], ['Clock', 'R2.CLK']]); expect(say(Q1, b)).toBe(''); expect(ok(Q1, b)).toBe(true);
  });
  it('accepts the drawing of Sheet 1 Q4 with the letters in any order', () => {
    let b = setGates(setGates(['AR', 'BR', '+'].reduce(togglePart, NONE), 'A', 1), 'O', 1);
    b = draw(Q4, b, [['z', 'A0'], ['y', 'A0'], ['A0', 'O0'], ['x', 'O0'], ['O0', 'AR.LD'], ['BR', '+.A'], ['AR', '+.B'], ['+', 'AR.IN'], ['Clock', 'AR.CLK']]); expect(say(Q4, b)).toBe(''); expect(ok(Q4, b)).toBe(true);
  });
  it('accepts its own solution for every set of numbers', () => { for (const q of ['s1q1', 's1q4']) for (let i = 0; i < 60; i++) { const s = spec(q, i); expect(say(s, model(s))).toBe(''); expect(ok(s, model(s))).toBe(true); } });
  it('names the likely mistake', () => {
    const g = model(Q1), h = model(Q4); const or = { ...g, n: { A: 0, O: 1 }, w: Object.fromEntries(Object.entries(g.w).map(([k, v]) => [k.replace('A0.', 'O0.'), v === 'A0' ? 'O0' : v])) };
    expect(say(Q1, or)).toMatch(/that is OR.*use AND/); expect(say(Q1, { ...g, w: { ...g.w, 'R1.LD': 'y', 'R2.LD': 'y' } })).toMatch(/Only y reaches LD/); expect(say(Q1, { ...g, w: { ...g.w, 'R1.IN': 'R1' } })).toMatch(/its own output/);
    expect(say(Q1, without(g, 'R1.CLK'))).toMatch(/no clock/); expect(say(Q1, without(g, 'R2.LD'))).toMatch(/LD of R2 has no wire/); expect(say(Q1, without(g, 'R2.IN'))).toMatch(/Nothing enters IN of R2/); expect(say(Q1, without(g, 'A0.b'))).toMatch(/empty input/);
    expect(say(Q4, { ...h, w: { ...h.w, 'AR.IN': 'BR' } })).toMatch(/needs the sum/); expect(say(Q4, { ...h, on: h.on.filter((p) => p !== '+'), w: Object.fromEntries(Object.entries(h.w).filter(([k, v]) => k[0] !== '+' && v !== '+')) })).toMatch(/needs an adder/); expect(say(Q4, { ...h, w: { ...h.w, 'BR.LD': 'O0' } })).toMatch(/BR is only read/); expect(say(Q4, { ...h, w: { ...h.w, 'AR.LD': 'A0' } })).toMatch(/LD must be|needs x/);
    if (Q1.extra) expect(say(Q1, togglePart(g, Q1.extra))).toMatch(/No third register is needed/); expect(say(Q1, setGates(g, 'A', 2))).toMatch(/One gate does nothing/); expect(say(Q1, NONE)).toMatch(/Put a part/);
  });
  it('says no to a wire that makes no sense, and leaves the drawing alone', () => {
    const b = setGates(togglePart(togglePart(NONE, 'R1'), 'R2'), 'A', 2); for (const [f, t] of [['Clock', 'A0'], ['R1', 'A0'], ['R1', 'R2.LD'], ['Clock', 'R1.LD'], ['y', 'R1.IN'], ['y', 'R1.CLK']]) { const j = join(Q1, b, f, t); expect(j.bad, `${f} ${t}`).toBe(true); expect(j.b).toBe(b); }
    const c = draw(Q1, b, [['A0', 'A1']]); expect(join(Q1, c, 'A1', 'A0').say[0]).toMatch(/feed itself/); const full = draw(Q1, b, [['y', 'A0'], ['T2', 'A0']]); expect(join(Q1, full, 'A1', 'A0').say[0]).toMatch(/Both inputs/);
  });
  it('the same wire again removes it, and a part takes its wires with it', () => { const b = model(Q1); expect(join(Q1, b, 'R1', 'R2.IN').b.w['R2.IN']).toBeUndefined(); const c = togglePart(b, 'R1'); expect(Object.entries(c.w).some(([k, v]) => k.startsWith('R1') || v === 'R1')).toBe(false); });
  it('never draws two different nets on one vertical line', () => {
    for (const q of ['s1q1', 's1q4']) for (let i = 0; i < 40; i++) { const s = spec(q, i); const seg: { src: string; x: number; a: number; b: number }[] = []; for (const w of layout(s, model(s)).wires) for (const { p } of w.paths) for (let j = 1; j < p.length; j++) if (p[j][0] === p[j - 1][0] && p[j][1] !== p[j - 1][1]) seg.push({ src: w.src, x: p[j][0], a: Math.min(p[j][1], p[j - 1][1]), b: Math.max(p[j][1], p[j - 1][1]) });
      for (const m of seg) for (const n of seg) if (m.src !== n.src && Math.abs(m.x - n.x) < 1) expect(m.a < n.b && n.a < m.b, `${q} ${i}: ${m.src} on ${n.src}`).toBe(false); }
  });
});

const grid = (o: Own): Work => ({ t: 'grid', grid: o.grid }); const part = (o: Own) => ({ work: grid(o) }) as Parameters<typeof wants>[0];
const solve = (o: Own) => wants(part(o)); const good = (o: Own) => check(grid(o), Object.fromEntries(cells(part(o)).map((c) => [c.k, c.want])));
describe('steps that the student fills in first', () => {
  it('converts 37 to binary by division', () => { const o = convertOwn('37', 10, 2)!; const v = solve(o); expect([0, 1, 2, 3, 4, 5].map((i) => v['q' + i])).toEqual(['18', '9', '4', '2', '1', '0']); expect(Object.values(v)).toContain('100101'); expect(good(o).ok).toBe(true); });
  it('every conversion accepts the right answers and has traps that differ from them', () => {
    let n = 0; for (const f of [2, 8, 10, 16] as Base[]) for (const t of [2, 8, 10, 16] as Base[]) for (let v = 1; v < 1500; v += 37) { const s = v.toString(f).toUpperCase(); const o = convertOwn(s, f, t); if (f === t) { expect(o).toBeNull(); continue; } if (!o) continue; n++; expect(good(o).ok, `${s} ${f} ${t}`).toBe(true); for (const c of cells(part(o))) for (const [w] of c.traps ?? []) expect(w, `${s} ${c.k}`).not.toBe(c.want); expect(Object.values(solve(o)).join(' ')).toContain(t === 2 && f !== 10 ? '' : t === 10 ? String(v) : f === 10 ? convert(s, f, t)! : ''); } expect(n).toBeGreaterThan(300);
  });
  it('complements and signed numbers', () => { expect(solve(complementOwn(0b1010100, 7))).toMatchObject({ o: '0101011', t: '0101100' }); const s = solve(signedOwn(-14)); expect(Object.values(s)).toEqual(['11110001', '11110010']); expect(Object.values(solve(signedOwn(14)))).toEqual(['00001110', '00001110']); for (let v = -127; v < 128; v++) expect(good(signedOwn(v)).ok, String(v)).toBe(true); });
  it('subtraction: 84 − 67 has an end carry, 67 − 84 has none', () => { const a = solve(subtractOwn(84, 67, 7)!), b = solve(subtractOwn(67, 84, 7)!); expect(Object.values(a)).toContain('0010001'); expect(a.c).toBe('0111101'); expect(b.c).toBe('0101100'); expect(Object.values(b)).toContain('1101111'); expect(subtractOwn(5, 0, 7)).toBeNull(); });
  it('a swap reads the old values', () => {
    const m = { R1: 5, R2: 9, R3: 0, AR: 1, M: [1, 2, 3, 4, 5, 6, 7, 8] } as unknown as RT; const p = [{ cond: 'P', ops: [{ d: 'R2', s: 'R1' }, { d: 'R1', s: 'R2' }] }] as Stmt[]; const o = edgeOwn(m, p, { P: 1 }); expect(solve(o)).toEqual({ n0: '5', n1: '9' });
    expect(en(check(grid(o), { n0: '5', n1: '5' }))).toMatch(/new value of the other register/); expect(solve(edgeOwn(m, p, { P: 0 }))).toEqual({ n0: '9', n1: '5' });
  });
  it('flip-flops', () => { for (const k of ['SR', 'D', 'JK', 'T'] as FF[]) for (const a of [0, 1] as Bit[]) for (const b of [0, 1] as Bit[]) for (const q of [0, 1] as Bit[]) { const o = flopOwn(k, a, b, q), w = nextQ(k, a, b, q); expect(solve(o).q, `${k} ${a}${b} ${q}`).toEqual(w === null ? expect.arrayContaining([expect.stringContaining('?')]) : String(w)); expect(good(o).ok).toBe(true); } });
});

describe('K-map groups and expressions', () => {
  const f = (n: number, on: number[]): MapCell[] => Array.from({ length: 2 ** n }, (_, m) => (on.includes(m) ? 1 : 0));
  it('says when a group can grow', () => { expect(growTo(asGroup([4, 5], 3)!, f(3, [4, 5, 6, 7]), 3, 1)?.sort()).toEqual([4, 5, 6, 7]); expect(growTo(asGroup([3, 7], 3)!, f(3, [3, 4, 6, 7]), 3, 1)).toBeNull(); expect(growTo(asGroup([0], 4)!, f(4, [0, 8]), 4, 1)?.sort()).toEqual([0, 8]); });
  it('takes any expression that is right and as short', () => {
    const c = sop('f', 'F', "BC + AC'", ['A', 'B', 'C'], x('no', 'لا')); for (const s of ["BC + AC'", "AC'+BC", "C'A + CB", "F = BC + AC'"]) expect(judge(c, s), s).toBeNull();
    expect(judge(c, "BC + AC' + AB")![0]).toMatch(/shorter/); expect(judge(c, "ABC + A'BC + AC'")![0]).toMatch(/shorter/); expect(judge(c, 'BC')![0]).toBe('Cell 4 must be 1, but your expression gives 0 there.'); expect(judge(c, 'BC + D')![0]).toMatch(/Use only the letters/); expect(judge(c, 'BC + (')![0]).toMatch(/Use only the letters/);
  });
});
