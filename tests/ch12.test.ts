import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { bin, bit, type Bit } from '../src/engine/bits';
import { evalNet, gate, outputs, type GateType } from '../src/engine/net';
import { evalAst, gateCount, IDENTITIES, parse, rowVals, SIMPLIFY, table, toNet, varsOf } from '../src/engine/logic';
import { asGroup, covers, implement, minimalCovers, posText, sopText, type Cell, type Impl } from '../src/engine/kmap';
import { DEC24N, DEC38, dec38from24, ENC83, FIG125, fig125, FULL, HALF, MUX41, nextQ, regNext, shiftNext, uniNext, wordsText } from '../src/engine/seq';
const f3 = (on: number[], n: number, dc: number[] = []): Cell[] => Array.from({ length: 2 ** n }, (_, m) => (on.includes(m) ? 1 : dc.includes(m) ? 'x' : 0));
const vars = (n: number, s = 'ABCD') => [...s].slice(0, n);
describe('Chapter 1', () => {
  it('gates over all inputs', () => { const T: Record<string, Bit[]> = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], NAND: [1, 1, 1, 0], NOR: [1, 0, 0, 0], XOR: [0, 1, 1, 0], XNOR: [1, 0, 0, 1] }; for (const [t, w] of Object.entries(T)) expect([0, 1, 2, 3].map((i) => gate(t as GateType, [bit(i, 1), bit(i, 0)]))).toEqual(w); expect([gate('NOT', [0]), gate('NOT', [1]), gate('BUF', [0]), gate('BUF', [1])]).toEqual([1, 0, 0, 1]); });
  it("F = x + y'z", () => { const a = parse("F = x + y'z"); expect(table(a)).toEqual([0, 1, 0, 0, 1, 1, 1, 1]); expect(varsOf(a)).toEqual(['x', 'y', 'z']); });
  it('bad input gives a reason', () => { for (const [s, k] of [['', 'empty'], ['x +', 'missing'], ['(x + y', 'paren'], ['x)', 'paren'], ['x & y', 'char']] as const) expect(() => parse(s)).toThrow(k); });
  it('the drawn circuit always equals the expression', () => {
    const e: fc.Arbitrary<string> = fc.letrec<{ e: string }>((t) => ({ e: fc.oneof({ maxDepth: 4 }, fc.constantFrom('x', 'y', 'z', "w'"), fc.tuple(t('e'), t('e')).map(([a, b]) => `(${a} + ${b})`), fc.tuple(t('e'), t('e')).map(([a, b]) => `${a}(${b})`), t('e').map((a) => `(${a})'`)) })).e;
    fc.assert(fc.property(e, (s) => { const a = parse(s), v = varsOf(a), n = toNet(a); table(a, v).forEach((q, m) => expect(outputs(n, rowVals(v, m)).F).toBe(q)); }), { numRuns: 200 });
  });
  it('17 identities and the two simplifications hold', () => { expect(IDENTITIES).toHaveLength(17); for (const [l, r] of [...IDENTITIES, ...SIMPLIFY]) { const a = parse(l), b = parse(r), v = [...new Set([...varsOf(a), ...varsOf(b)])]; for (let m = 0; m < 2 ** v.length; m++) expect(evalAst(a, rowVals(v, m)), `${l} = ${r}`).toBe(evalAst(b, rowVals(v, m))); } for (const [l, r] of SIMPLIFY) expect(gateCount(toNet(parse(r))).total).toBeLessThan(gateCount(toNet(parse(l))).total); });
  it.each([[3, [3, 4, 6, 7], [], "BC + AC'"], [3, [0, 2, 4, 5, 6], [], "C' + AB'"], [4, [0, 1, 2, 6, 8, 9, 10], [], "B'D' + B'C' + A'CD'"], [4, [0, 1, 2, 5, 8, 9, 10], [], "B'D' + B'C' + A'C'D"], [3, [0, 2, 6], [1, 3, 5], "A' + BC'"]] as [number, number[], number[], string][])('slide map %i %j d%j', (n, on, dc, want) => { const set = (s: string) => s.split(' + ').sort(); expect(minimalCovers(f3(on, n, dc), n).map((c) => set(sopText(c, vars(n))))).toContainEqual(set(want)); });
  it('slide POS', () => { const c = minimalCovers(f3([0, 1, 2, 5, 8, 9, 10], 4), 4, 0); expect(c.map((x) => posText(x, vars(4)).match(/\([^)]*\)/g)!.sort())).toContainEqual(["(A' + B')", "(C' + D')", "(B' + D)"].sort()); });
  it('several minimal answers are all found', () => { expect(minimalCovers(f3([0, 1, 2, 5, 6, 7], 3), 3)).toHaveLength(2); });
  it('valid groups: wraparound and corners yes, diagonal and three cells no', () => { expect(asGroup([0, 2, 8, 10], 4)).toEqual({ care: 5, val: 0 }); expect(asGroup([4, 6], 3)).toBeTruthy(); expect(asGroup([0, 3], 2)).toBeNull(); expect(asGroup([0, 1, 3], 3)).toBeNull(); });
  it('K-map answers and all four circuits match the truth table', () => {
    fc.assert(fc.property(fc.integer({ min: 2, max: 4 }).chain((n) => fc.tuple(fc.constant(n), fc.array(fc.constantFrom<Cell>(0, 1, 'x'), { minLength: 2 ** n, maxLength: 2 ** n }))), ([n, f]) => {
      for (const t of [1, 0] as Bit[]) for (const c of minimalCovers(f, n, t).slice(0, 4)) { const val = (m: number) => (c.some((k) => covers(k, m)) ? t : 1 - t); f.forEach((v, m) => v !== 'x' && expect(val(m)).toBe(v));
        for (const k of (t ? ['and-or', 'nand'] : ['or-and', 'nor']) as Impl[]) { const net = implement(c, vars(n), k); if (k === 'nand' || k === 'nor') expect(net.gates.every((g) => g.t === k.toUpperCase() || g.t === 'BUF')).toBe(true); f.forEach((_, m) => expect(outputs(net, rowVals(vars(n), m)).F, k + sopText(c, vars(n))).toBe(val(m))); } }
    }), { numRuns: 150 });
  });
  it('adders', () => { for (let i = 0; i < 8; i++) { const v = rowVals(['x', 'y', 'z'], i), n = v.x + v.y + v.z, o = outputs(FULL, v); expect(o.C * 2 + o.S).toBe(n); if (i < 4) { const h = outputs(HALF, rowVals(['x', 'y'], i)); expect(h.C * 2 + h.S).toBe((i >> 1) + (i & 1)); } } });
  it('flip-flops', () => { for (const q of [0, 1] as Bit[]) { expect([nextQ('SR', 0, 0, q), nextQ('SR', 0, 1, q), nextQ('SR', 1, 0, q), nextQ('SR', 1, 1, q)]).toEqual([q, 0, 1, null]); expect([nextQ('JK', 0, 0, q), nextQ('JK', 0, 1, q), nextQ('JK', 1, 0, q), nextQ('JK', 1, 1, q)]).toEqual([q, 0, 1, 1 - q]); expect([nextQ('D', 0, 0, q), nextQ('D', 1, 0, q), nextQ('T', 0, 0, q), nextQ('T', 1, 0, q)]).toEqual([0, 1, q, 1 - q]); } });
  it('Fig. 1-25 circuit equals its equations', () => { for (let i = 0; i < 8; i++) { const v = rowVals(['A', 'B', 'x'], i), o = outputs(FIG125, v), e = fig125(v.A, v.B, v.x); expect([o.DA, o.DB, o.y]).toEqual([e.A, e.B, e.y]); } });
});
describe('Chapter 2', () => {
  it('decoders over all inputs', () => { for (let i = 0; i < 16; i++) { const E = bit(i, 3), a = i & 7, o = outputs(DEC38, { E, A2: bit(a, 2), A1: bit(a, 1), A0: bit(a, 0) }); for (let d = 0; d < 8; d++) expect(o['D' + d]).toBe(E && d === a ? 1 : 0); } for (let i = 0; i < 8; i++) { const E = bit(i, 2), a = i & 3, o = outputs(DEC24N, { E, A1: bit(a, 1), A0: bit(a, 0) }); for (let d = 0; d < 4; d++) expect(o['D' + d]).toBe(!E && d === a ? 0 : 1); } for (let a = 0; a < 8; a++) expect(dec38from24(a)).toEqual(Array.from({ length: 8 }, (_, i) => (i === a ? 1 : 0))); });
  it('encoder and MUX over all inputs', () => { for (let i = 0; i < 8; i++) { const o = outputs(ENC83, { ['D' + i]: 1 }); expect(`${o.A2}${o.A1}${o.A0}`).toBe(bin(i, 3)); } for (let i = 0; i < 64; i++) { const v = rowVals(MUX41.inputs, i); expect(evalNet(MUX41, v).y).toBe(v['I' + (v.S1 * 2 + v.S0)]); } });
  it('registers', () => { for (let q = 0; q < 16; q++) for (let d = 0; d < 16; d++) { expect(regNext(q, { load: 0, clear: 0, d, gated: 1 }, true)).toBe(q); expect(regNext(q, { load: 1, clear: 0, d, gated: 1 }, true)).toBe(d); expect(regNext(q, { load: 0, clear: 0, d, gated: 0 }, false)).toBe(q); expect(regNext(q, { load: 1, clear: 1, d, gated: 1 }, true)).toBe(0); for (const s of [0, 1] as Bit[]) { const b = bin(q, 4); expect(bin(uniNext(q, 1, s, 0, d, 0), 4)).toBe(s + b.slice(0, 3)); expect(bin(uniNext(q, 2, 0, s, d, 0), 4)).toBe(b.slice(1) + s); expect(shiftNext(q, s)).toEqual({ q: uniNext(q, 1, s, 0, d, 0), out: +b[3] }); } expect(uniNext(q, 0, 1, 1, d, 0)).toBe(q); expect(uniNext(q, 3, 0, 0, d, 0)).toBe(d); } expect(wordsText(16)).toBe('64K'); });
});
