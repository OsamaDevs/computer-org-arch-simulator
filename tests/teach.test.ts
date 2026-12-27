/** Phase 4: what Chapters 6 and 7 tell a beginner is checked against MARS, not only against our own text. */
import { describe, expect, it } from 'vitest';
import { LESSON6 } from '../src/engine/lessons/ch6';
import { LESSON7 } from '../src/engine/lessons/ch7';
import type { Film } from '../src/engine/lessons/scene';
import { holds, OPS, opposite } from '../src/engine/mips/branch';
import { depth, record, REC0, TOP, words, type Rec } from '../src/engine/mips/frames';
import { LCOLS, passes, same, whyLoop } from '../src/engine/mips/loop';
import { REG } from '../src/engine/mips/isa';
import { Session } from '../src/engine/mips/session';
import { PROGRAMS, starterOf, whyOf } from '../src/pages/mips/programs';
import { ANSWERS } from '../src/pages/mips/Lesson';
import { SHEET3 } from '../src/engine/sheets/sheet3';
import { SHEET4 } from '../src/engine/sheets/sheet4';
import type { Work } from '../src/engine/sheets/types';
import { wants } from './answers';
const run = async (src: string) => { const s = new Session(src); expect(s.errors, src).toEqual([]); for (let i = 0; i < 3000 && !s.ended && !s.error; i++) await s.step(); expect(s.error ?? null, src).toBeNull(); return s; };
const reg = (s: Session, r: string) => s.snap().r[REG.indexOf(r as never)]; const hex = (v: number) => (v >>> 0).toString(16).toUpperCase().padStart(8, '0');
const code = (l: string) => l.replace(/#.*/, '').trim(); const bare = (l: string) => code(l).replace(/^\w+:\s*/, '');
const SEEDS = [0, 1, 2, 3, 4, 5]; const L = (f: Record<string, Film>, slug: string, i: number, n: number) => { const p = f[slug].parts[i].build(n); return { p, w: wants(p) as Record<string, string>, src: p.given?.code ?? '', task: p.task.map((q) => q[0]).join(' ') }; };
/** The start values that the question gives, as li lines. */
const given = (task: string) => [...task.matchAll(/\$(\w+) (?:=|starts at|at) (0x[0-9A-F]+|-?\d+)/g)].map(([, r, v]) => `li $${r}, ${v}`).join('\n') + '\n';

describe('every program explains itself', () => {
  it('each instruction and each data line has a comment', () => { for (const p of Object.values(PROGRAMS)) for (const l of p.src.split('\n')) if (bare(l)) expect(l, `${p.id}: ${l}`).toMatch(/# \S/); });
  it('each register of the picture has a C name or a job, and each C name has a register', () => { for (const p of Object.values(PROGRAMS)) { if (!p.regs[0]) continue; for (const [, r] of (p.vars ?? '').matchAll(/=(\$\w+)/g)) expect(REG, p.id).toContain(r); } });
  it('the full solution of every sheet and lesson program has a comment on each instruction', () => { const miss: string[] = []; const see = (id: string, w: Work) => { if (w.t === 'mips') for (const l of w.spec.model.split('\n')) if (bare(l) && !/^\./.test(bare(l)) && !/# \S/.test(l)) miss.push(`${id}: ${l}`); }; for (const q of [...SHEET3, ...SHEET4]) for (const p of q.parts) see(q.id + p.id, p.build(0).work); for (const f of [LESSON6, LESSON7]) for (const [k, l] of Object.entries(f)) for (const p of l.parts) see(k, p.build(1).work); expect(miss).toEqual([]); });
  it('no C name belongs to a program that does not exist: the comparisons have theirs', () => { for (const k of ['bblt', 'bble', 'bbgt', 'bbge', 'slt', 'slti']) expect(PROGRAMS[k].vars, k).toBeTruthy(); });
  it('a line that skips the body says why it tests the opposite', () => { for (const [id, l] of [['if', 'bne'], ['ifelse2', 'bne'], ['s4abs', 'bge'], ['s4count', 'bne']] as const) { const p = PROGRAMS[id]; expect(p.src.split('\n').some((s, i) => bare(s).startsWith(l) && whyOf(p, i + 1) === 'opp'), id).toBe(true); } });
  it('Sheet 4 Q4: the lines after jal doubleValue say that the address is computed again', () => { const p = PROGRAMS.s4double, l = p.src.split('\n'); const j = l.findIndex((s) => bare(s) === 'jal  doubleValue' || /jal\s+doubleValue/.test(s)); expect(whyOf(p, j + 2)).toBe('again'); });
});
describe('a sheet program in the lab menu', () => {
  it.each(Object.keys(ANSWERS))('%s: the starter assembles and holds no line of the answer', (id) => {
    const p = PROGRAMS[id], s = starterOf(p, 'T'); if (!s) { expect(['s4q2', 's3q3']).toContain(id); return; } expect(new Session(s).errors).toEqual([]); const have = s.split('\n').filter((l) => !l.startsWith('#')).map(bare);
    const mine = p.src.split('\n').filter((l, i) => bare(l) && !p.setup.includes(i + 1) && !/^\.|^\w+:\s*\./.test(code(l)) && !/^j\s+(end|done)$/.test(bare(l))).map(bare); expect(mine.length).toBeGreaterThan(1); for (const l of mine) expect(have, l).not.toContain(l); expect(s).toContain('Write your program here');
  });
});
describe('the opposite condition', () => {
  it('the branch skips the body exactly when the C condition is false', async () => { for (const o of OPS) for (const [a, b] of [[3, 4], [4, 4], [5, 4], [-2, 1], [0, -7]]) expect(reg(await run(`li $s0, ${a}\nli $s1, ${b}\n${opposite(o)} $s0, $s1, Skip\nli $t9, 1\nSkip: nop`), '$t9'), `${a} ${o} ${b}`).toBe(holds(o, a, b) ? 1 : 0); });
});
describe('loop trace table', () => {
  const seen = async (src: string) => { const s = new Session(src), out: string[][] = []; const now = () => ['$t1', '$s4'].map((r) => String(reg(s, r))); let row: string[] = []; while (!s.ended) { const [a, q] = now(); await s.step(); const t = s.last!.stmt.text; if (t.startsWith('slt')) row = [a, reg(s, '$t5') ? 'yes' : 'no', String(reg(s, '$t5')), '', '', q, '']; if (t.startsWith('beq')) row[3] = reg(s, '$t5') ? 'no' : 'yes'; if (t.startsWith('j ') || (t.startsWith('beq') && row[3] === 'yes')) { [row[4], row[6]] = now(); out.push(row); } } return out; };
  it.each(['trace', 's4q2'])('%s: every row is what MARS does', async (id) => { const p = PROGRAMS[id]; expect(passes(p.trace!).map((r) => LCOLS.map((c) => r[c]))).toEqual(await seen(p.src)); });
  it('the table of the sheet question is the same table', async () => { const w = wants(SHEET4.find((q) => q.id === 's4q2')!.parts[0].build(0)) as Record<string, unknown>; const rows = await seen(PROGRAMS.s4q2.src); expect(rows).toHaveLength(4); rows.forEach((r, i) => { const yn = (v: unknown) => (Array.isArray(v) ? v[0] : v); expect(['p', 'l', 'c', 'j', 'b', 'q', 's'].map((k) => yn(w[k + i]))).toEqual(r); }); });
  it('a wrong cell names the likely mistake', () => { const spec = { a: 2, b: 4, s: 3, sh: 2 }, r = passes(spec); expect(same('lt', '1', r[0])).toBe(true); expect(same('br', 'لا', r[0])).toBe(true); expect(whyLoop('s1', '5', r[0], spec)[0]).toContain('does not add 2'); expect(whyLoop('s1', '192', r[2], spec)[0]).toContain('sll did not run'); expect(whyLoop('t5', '7', r[0], spec)[0]).toContain('0 or 1'); });
});
describe('calls and the stack', () => {
  const film = async (id: string) => { const p = PROGRAMS[id], s = new Session(p.src), n = depth(p.src), out: Rec[] = []; let r = REC0; for (let i = 0; i < 400 && !s.ended && !s.error; i++) { const w = words(s, n); await s.step(); r = record(r, s, w); out.push(r); } return { s, out }; };
  it.each(['swap', 'stack', 'nested', 'plus', 's4sum', 's4leaf', 's4double'])('%s: every return goes to the line after its jal, and the frames are gone at the end', async (id) => {
    const { out } = await film(id); const calls = out.filter((r) => r.phase === 'call'); expect(calls.length).toBe(out.filter((r, i) => r.phase === 'ret' && r.calls.length < (out[i - 1]?.calls.length ?? 0)).length); for (const r of calls) expect(r.show!.ret).toBe(r.show!.site + 4); expect(out.every((r) => r.wrong === null)).toBe(true); expect(out[out.length - 1].frames).toEqual([]); expect(out[out.length - 1].calls).toEqual([]);
  });
  it('sumSquare: the frame has an owner, three named words, and the picture before is the picture after of the last line', async () => {
    const { out } = await film('nested'); const pics = out.map((r) => r.pic).filter((p, i, a) => p && p !== a[i - 1]); expect(pics[0]!.text).toBe('addi $sp, $sp, -12'); expect(pics[0]!.sp).toEqual([TOP, TOP - 12]); expect(pics[0]!.frames).toEqual([[], [{ of: 'sumSquare', lo: TOP - 12, hi: TOP - 4 }]]); expect(Object.values(pics[3]!.names[1]).sort()).toEqual(['$a0', '$a1', '$ra']); for (let i = 1; i < pics.length; i++) { expect(pics[i]!.words[0]).toEqual(pics[i - 1]!.words[1]); expect(pics[i]!.sp[0]).toBe(pics[i - 1]!.sp[1]); }
  });
  it('without the saved $ra the picture shows the wrong way back', async () => { const { out } = await film('nestedBad'); const bad = out.find((r) => r.wrong !== null)!; expect(bad.show!.to).toBe('sumSquare'); expect(bad.wrong).not.toBe(bad.show!.ret); });
});
describe('lesson answers against MARS', () => {
  it.each(SEEDS)('Chapter 6, variant %i', async (n) => {
    { const q = L(LESSON6, 'arithmetic', 0, n), s = await run(given(q.task) + q.src); expect(['$t0', '$t1', '$t2'].map((r) => String(reg(s, r)))).toEqual([q.w.t0, q.w.t1, q.w.t2]); }
    { const q = L(LESSON6, 'logic', 2, n), s = await run(given(q.task) + q.src); for (const k of ['s0', 's1', 's2']) if (q.w[k]) expect(hex(reg(s, '$' + k))).toBe(q.w[k]); }
    { const q = L(LESSON6, 'shifts', 1, n), s = await run(given(q.task) + q.src); expect([hex(reg(s, '$t1')), hex(reg(s, '$t2'))]).toEqual([q.w.a, q.w.b]); }
    { const q = L(LESSON6, 'shifts', 2, n); const l = q.src.split('\n'); for (let i = 0; i < l.length; i++) { const s = await run(given(q.task) + l.slice(0, i + 1).join('\n')); expect(hex(reg(s, /\$\w+/.exec(l[i])![0]))).toBe(q.w['r' + i]); } }
    { const q = L(LESSON6, 'encoder', 1, n); const l = q.src.split('\n')[0]; const w = new Session(l).stmts[0].word; expect([w >>> 26, (w >>> 21) & 31, (w >>> 16) & 31, (w >>> 11) & 31, (w >>> 6) & 31, w & 63].map(String)).toEqual(['op', 'rs', 'rt', 'rd', 'sh', 'fn'].map((k) => q.w[k])); }
    { const q = L(LESSON6, 'encoder', 2, n); expect(hex(new Session(q.src.split('\n')[0]).stmts[0].word)).toBe(q.w.hex); }
  });
  it.each(SEEDS)('Chapter 7, variant %i', async (n) => {
    { const q = L(LESSON7, 'decisions', 1, n), s = new Session(given(q.task) + q.src + ' nop'); let k = 0; while (!s.ended) { await s.step(); if (s.last!.stmt.line > 4 && s.last!.stmt.text !== 'nop') k++; } expect([String(reg(s, '$s0')), String(k)]).toEqual([q.w.f, q.w.n]); }
    { const q = L(LESSON7, 'loops', 0, n), N = +/n = (\d+)/.exec(q.task)![1]; const s = new Session(`.data\nA: .space 400\n.text\nla $s1, A\nli $s2, ${N}\n${q.src.replace(/Done:.*/, 'Done: nop')}`); expect(s.errors).toEqual([]); const c: Record<string, number> = {}; while (!s.ended) { await s.step(); const t = s.last!.stmt.source.replace(/^\s*\w+:/, '').trim().split(' ')[0]; if (s.last!.stmt.line > 5) c[t] = (c[t] ?? 0) + (s.last!.stmt.text.startsWith('slt') ? 0 : 1); } expect([String(c.li), String(c.bge), String(c.j)]).toEqual([q.w.a, q.w.b, q.w.d]); }
    { const q = L(LESSON7, 'stack', 1, n), sp = +/\$sp = (\d+)/.exec(q.task)![1]; const s = await run(given(q.task).replace(/li \$sp, \d+/, `li $sp, ${0x7fffe000}`) + q.src); const low = reg(s, '$sp') >>> 0; expect(sp - (0x7fffe000 - low)).toBeGreaterThan(0); const w = Object.entries(q.w).filter(([k]) => /^w\d/.test(k)).map(([, v]) => +v); expect([2, 1, 0].map((i) => s.word(low + 4 * i))).toEqual(w); expect(String(reg(s, '$s0'))).toBe(q.w.z); }
    { const q = L(LESSON7, 'compare', 2, n); const [, op, a, b] = /(b\w\w)\s+(\$\w+), (\$\w+)/.exec(q.src)!; for (const [u, v] of [[1, 2], [2, 2], [3, 2]]) { const f = async (l: string) => reg(await run(`li ${a}, ${u}\nli ${b}, ${v}\n${l}\nli $t9, 1\nExit: nop`), '$t9'); expect(await f(`${q.w.a}\n${q.w.b}`), `${op} ${u} ${v}`).toBe(await f(q.src)); } }
    { const q = L(LESSON7, 'functions', 1, n); const l = q.src.split('\n').filter((x) => /^0x/.test(x)); const at = (r: RegExp) => l.find((x) => r.test(x))!.slice(2, 10); expect([q.w.a, q.w.b, q.w.c]).toEqual([at(/move/), at(/twice:/), at(/move/)]); expect(hex(parseInt(at(/jal/), 16) + 4)).toBe(q.w.a); }
  });
  it('the numbers in the pictures are the numbers of a real run', async () => {
    const last = (f: Film) => f.film[f.film.length - 1]; const val = (f: Film, r: string) => last(f).regs!.find((q) => q.n === r)!.v; const lo = LESSON7.loops; const c = last(lo).code!.map((l) => l.l).join('\n'); const s = await run(`.data\nA: .word 10, 20, 30\n.text\nla $s1, A\nli $s2, 3\n${c.replace(/Done:.*/, 'Done: nop')}`); expect([reg(s, '$t0'), reg(s, '$t2'), reg(s, '$s0')].map(String)).toEqual([val(lo, '$t0'), val(lo, '$t2'), val(lo, '$s0')]);
  });
});
