import { describe, expect, it } from 'vitest';
import { LESSON1 } from '../src/engine/lessons/ch1';
import { LESSON2 } from '../src/engine/lessons/ch2';
import { LESSON3 } from '../src/engine/lessons/ch3';
import { LESSON4 } from '../src/engine/lessons/ch4';
import { LESSON5 } from '../src/engine/lessons/ch5';
import { LESSON6 } from '../src/engine/lessons/ch6';
import { LESSON7 } from '../src/engine/lessons/ch7';
import type { Film } from '../src/engine/lessons/scene';
import type { Lesson } from '../src/engine/lessons/types';
import { assemble, instruction, newCpu, type Cpu } from '../src/engine/basic';
import { JOBS, listenHint, listens, pulsesOf, talkHint, talks, WHO, why } from '../src/engine/slow';
import { COLS, rowCells, rowOf } from '../src/engine/trace';
import { working } from '../src/engine/working';
import { FACTOR, judgeRows, lineOf, rowsOf, SCAN, sums } from '../src/engine/method';
import { DESIGNS, exclusive, TABLE } from '../src/engine/control';
import { evalAst } from '../src/engine/logic';
import { outputs } from '../src/engine/net';
import type { Bit } from '../src/engine/bits';
import { judge, readSum } from '../src/engine/sheets/check';
import { judgeAnswer } from '../src/engine/sheets/judge';
import { QUESTIONS } from '../src/engine/sheets';
import { SIMS } from '../src/registry';
import { cells, en, perfect, texts } from './answers';

const seeds = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
/** The rules of the brief for every text: both languages, one short idea per sentence, no "simply". */
function rules(at: string, v: unknown): string[] {
  const long: string[] = []; for (const [e, a] of texts(v)) {
    expect(a, `${at}: ${e}`).toMatch(/[؀-ۿ]/); expect(e + a, `${at}: ${e}`).not.toMatch(/undefined|NaN|\[object|null/); expect(e, at).not.toMatch(/\b(simply|obviously|just|easy|easily|trivial)\b/i);
    for (const s of e.split(/(?<=[.?!:])\s+(?=[A-Z$"])/)) { const n = s.split(/\s+/).filter((w) => /[A-Za-z]{2}/.test(w)).length; if (n > 20) long.push(`${at} (${n}): ${s}`); }
  } return long;
}

describe.each<[1 | 2 | 3 | 4 | 5 | 6 | 7, Record<string, Lesson>, number]>([[1, LESSON1, 150], [2, LESSON2, 150], [3, LESSON3, 150], [4, LESSON4, 150], [5, LESSON5, 150], [6, LESSON6, 150], [7, LESSON7, 150]])('Chapter %i lessons', (ch, book, least) => {
  const all = Object.entries(book);
  it('has one lesson for every page of the chapter, in the same order', () => expect(all.map(([k]) => k)).toEqual(SIMS[ch].map(([s]) => s)));
  it('has a short problem, 3 to 6 stops, one question to predict and three questions to check', () => {
    for (const [k, l] of all) { expect(l.problem.length, k).toBeLessThanOrEqual(3); if (k !== 'slow-motion') { expect(l.stops.length, k).toBeGreaterThanOrEqual(3); expect(l.stops.length, k).toBeLessThanOrEqual(6); } expect(l.parts.map((p) => p.id), k).toEqual(['1', '2', '3']); expect(l.guess.opts.length, k).toBeGreaterThan(1); expect(l.guess.want, k).toBeLessThan(l.guess.opts.length); expect(new Set(l.guess.opts.map((o) => JSON.stringify(o.l))).size, k).toBe(l.guess.opts.length); for (const s of l.sheets) expect(QUESTIONS.map((q) => q.id), k).toContain(s); }
  });
  it('is written in both languages and in short sentences', () => { const long: string[] = []; for (const [k, l] of all) { const { parts, again, ...text } = l; long.push(...rules(k, [text, again?.t])); for (const p of parts) for (const s of [0, 1, 2]) long.push(...rules(`${k} ${p.id}#${s}`, p.build(s))); } expect([...new Set(long)]).toEqual([]); });
  it('accepts its own answers, for the first question and for every similar one', async () => { for (const [k, l] of all) for (const p of l.parts) for (const s of p.more ? seeds : [0]) { const w = p.build(s).work, r = await judgeAnswer(w, perfect(w)); expect(r.ok, `${k} ${p.id}#${s}: ${en(r)}`).toBe(true); } });
  it('never shows the numbers of the paper itself', () => { for (const [k, l] of all) for (const id of l.sheets) for (const d of QUESTIONS.find((q) => q.id === id)!.parts) for (const p of l.parts) for (const s of p.more ? seeds : [0]) if (d.build(0).work.t === 'grid') expect(JSON.stringify(p.build(s)), `${k} ${p.id}#${s} = ${id}${d.id}`).not.toBe(JSON.stringify(d.build(0))); });
  it('names the mistake for every known wrong value', () => { let n = 0; for (const [k, l] of all) for (const p of l.parts) for (const s of p.more ? seeds : [0]) for (const c of cells(p.build(s))) for (const [v, t] of c.traps ?? []) { const at = `${k} ${p.id}#${s} ${c.k}: ${v}`; if (v === c.want) throw new Error(`trap equals the answer: ${at}`); n++; expect(judge(c, v), at).not.toBeNull(); expect(t[0], at).not.toBe('Wrong'); } expect(n).toBeGreaterThan(least); });
  it('links only to pages that exist', () => { const pages = Object.entries(SIMS).flatMap(([c, l]) => l.map(([z]) => `ch${c}/${z}`)); for (const [k, l] of all) { for (const p of l.again?.to ?? []) expect(pages, k).toContain(p); for (const q of l.sheets) expect(QUESTIONS.map((z) => z.id), k).toContain(q); } });
  it('has one scene for every stop', () => { if (ch !== 5) for (const [k, l] of all) expect((l as Film).film.length, k).toBe(l.stops.length); });
});

describe('one instruction in slow motion', () => {
  it('ADD 016 goes PC → AR, memory → IR, IR → AR, nothing, memory → DR, adder → AC', () => {
    const l = pulsesOf(JOBS[0]); expect(l.map(({ p }) => [talks(p), listens(p)])).toEqual([['PC', 'AR'], ['M', 'IR'], ['IR', 'AR'], ['-', '-'], ['M', 'DR'], ['ALU', 'AC']]); expect(l[5].b.AC).toBe(8); expect(l[5].b.SC).toBe(0); expect(l[1].b.PC).toBe(0x011);
  });
  it('indirect ADD, STA and BUN', () => { const t = (id: string) => pulsesOf(JOBS.find((j) => j.id === id)!).map(({ p }) => `${talks(p)}>${listens(p)}`); expect(t('ADDI')[3]).toBe('M>AR'); expect(t('STA')).toEqual(['PC>AR', 'M>IR', 'IR>AR', '->-', 'AC>M']); expect(t('BUN')[4]).toBe('AR>PC'); expect(t('LDA').slice(4)).toEqual(['M>DR', 'ALU>AC']); });
  it('gives a reason for every pulse and a hint for every wrong tap', () => { const long: string[] = []; for (const j of JOBS) for (const { a, b, p } of pulsesOf(j)) { const w = why(a, b, p); expect(w.length).toBeGreaterThan(0); long.push(...rules(`${j.id} T${p.T}`, w)); for (const g of WHO) { if (g !== talks(p)) { const h = talkHint(p, g); expect(h[0].length).toBeGreaterThan(20); long.push(...rules(`${j.id} T${p.T} ${g}`, h)); } if (g !== listens(p)) long.push(...rules(`${j.id} T${p.T} ${g}`, listenHint(p, g))); } } expect(long).toEqual([]); });
  it('no reason names a register that does not take part', () => { for (const j of JOBS) for (const { a, b, p } of pulsesOf(j)) { const t = why(a, b, p).map((s) => s[0]).join(' '); if (talks(p) !== '-' && talks(p) !== 'ALU' && talks(p) !== 'M') expect(t, `${j.id} T${p.T}`).toContain(talks(p)); if (listens(p) !== '-' && listens(p) !== 'M') expect(t, `${j.id} T${p.T}`).toContain(listens(p)); } });
});

describe('binary working', () => {
  it('7EC3 + 8B9F and C1A5 AND 93C6, the numbers of Sheet 2', () => { const a = working('ADD', 0x7ec3, 0x8b9f); expect(a.sum).toBe(0x0a62); expect(a.e).toBe(1); const b = working('AND', 0xc1a5, 0x93c6); expect(b.sum).toBe(0x8184); expect(b.e).toBeNull(); expect(b.carry.some(Boolean)).toBe(false); });
  it('every column is a + b + carry', () => { for (let n = 0; n < 400; n++) { const a = (n * 7919) & 0xffff, b = (n * 104729 + 31) & 0xffff, w = working('ADD', a, b); for (let i = 0; i < 16; i++) expect(((a >> i) & 1) + ((b >> i) & 1) + w.carry[i]).toBe(((w.sum >> i) & 1) + 2 * w.carry[i + 1]); expect(w.sum + (w.e! << 16)).toBe(a + b); } });
});

describe('register trace table', () => {
  const Q9 = '010: CLA\nADD 016\nBUN 014\nHLT\nAND 017\nBUN 013\nC1A5\n93C6';
  it('gives the rows of Sheet 2 Q9', () => { let c = newCpu({ PC: 0x10, AC: 0x1234 }, assemble(Q9).words); const rows: string[] = []; while (c.S) { const n = instruction(c), r = rowOf(c, n); rows.push(`${r.name} ${r.v.AC} ${r.v.PC} ${r.v.IR}`); c = n; } expect(rows).toEqual(['CLA 0000 011 7800', 'ADD 016 C1A5 012 1016', 'BUN 014 C1A5 014 4014', 'AND 017 8184 015 0017', 'BUN 013 8184 013 4013', 'HLT 8184 014 7001']); });
  it('accepts the machine\'s own row and names every known mistake, for all programs', () => {
    const progs: [Partial<Cpu>, Record<number, number>][] = [[{ PC: 0x10, AC: 0x1234 }, assemble(Q9).words], [{ PC: 0x3af, AC: 0x7ec3 }, { 0x3af: 0x932e, 0x32e: 0x09ac, 0x9ac: 0x8b9f }], [{ PC: 0x10, AC: 0xa000, E: 1 }, assemble('010: BSA 020\n011: HLT\n021: CIL\n022: CMA\n023: BUN 020 I').words], [{ PC: 0x100, AC: 5 }, assemble('100: ISZ 110\nHLT\nSTA 111\nLDA 111 I\nSZA\nINC\nHLT\n110: FFFF\n111: 0110').words]];
    let traps = 0; const long: string[] = []; for (const [o, m] of progs) { let c = newCpu(o, m); for (let k = 0; c.S && k < 20; k++) { const n = instruction(c), r = rowOf(c, n), cs = rowCells(c, n); for (const q of COLS) { const at = `${r.name} ${q}`; expect(judge(cs[q], r.v[q]), at).toBeNull(); long.push(...rules(at, cs[q])); for (const [v] of cs[q].traps ?? []) { expect(judge(cs[q], v), `${at} ${v}`).toEqual(v === r.v[q] ? null : cs[q].traps!.find(([t]) => t === v)![1]); traps++; } } c = n; } } expect(traps).toBeGreaterThan(50); expect([...new Set(long)]).toEqual([]);
  });
  it('explains the interrupt cycle', () => { const c = newCpu({ PC: 0x100, R: 1, IEN: 1 }, {}); const n = instruction(c); const r = rowOf(c, n); expect(r.name).toBe('INT'); expect(r.v.PC).toBe('001'); expect(judge(rowCells(c, n).PC, '100')![0]).toMatch(/PC = 1/); });
});

describe('control logic as a method', () => {
  it('the rows, ORed together, give the same signal as the finished circuit', () => {
    for (const id of SCAN) { const { net } = DESIGNS.find((q) => q.id === id)!, names = net.inputs; const all = sums(id); expect(all.length, id).toBe(net.outs.length);
      for (const { out, terms } of all) { const o = net.outs.find((q) => q.name === out.replace(/\(.*/, ''))!; expect(o, `${id} ${out}`).toBeTruthy(); const ast = readSum(terms.join(' + '), names)!; expect(ast, `${id}: ${terms}`).not.toBeNull();
        for (let m = 0; m < 2 ** names.length; m++) { const v = Object.fromEntries(names.map((n, i) => [n, ((m >> i) & 1) as Bit])); const on = names.filter((n) => v[n]).map(exclusive); if (new Set(on).size < on.length) continue; expect(evalAst(ast, Object.fromEntries(names.map((n, i) => [String.fromCharCode(97 + i), v[n]]))), `${id} ${out} ${names.filter((n) => v[n])}`).toBe(outputs(net, v)[o.name]); } } }
  });
  it('explains an extra row and a missing row', () => { const long: string[] = []; for (const id of SCAN) { const need = rowsOf(id); expect(judgeRows(id, need).ok).toBe(true); expect(judgeRows(id, need.slice(1)).say![0]).toMatch(/still missing: 1/); long.push(...rules(id, FACTOR[id])); TABLE.forEach((r, i) => { if (need.includes(i)) return; const j = judgeRows(id, [...need, i]); expect(j.ok).toBe(false); expect(j.say![0]).toContain(r.ctl); long.push(...rules(`${id} ${r.ctl}`, j.say)); }); } expect([...new Set(long)]).toEqual([]); });
  it('names the wire', () => { const w = (id: 'ar' | 'ac', c: string) => lineOf(id, TABLE.findIndex((r) => r.ctl === c)); expect(w('ar', 'D5T4')).toBe('INR(AR)'); expect(w('ar', 'RT0')).toBe('CLR(AR)'); expect(w('ac', 'rB5')).toBe('INR(AC)'); expect(w('ac', 'rB11')).toBe('CLR(AC)'); expect(w('ac', 'rB9')).toBe('LD(AC)'); });
});
