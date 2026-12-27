import { describe, expect, it } from 'vitest';
import { QUESTIONS, SHEETS, judgeAnswer } from '../src/engine/sheets';
import { cellsOf, judge, transferText, wantRows } from '../src/engine/sheets/check';
import { isTx } from '../src/engine/sheets/make';
import { DESIGNS, TABLE } from '../src/engine/control';
import { ROUTES } from '../src/registry';
import coverage from '../SHEET-COVERAGE.md?raw';
import type { Answer, Cell, Part, Report, Work } from '../src/engine/sheets/types';

const Q = (id: string) => QUESTIONS.find((q) => q.id === id)!; const P = (id: string, p = 'a', seed = 0): Part => Q(id).parts.find((d) => d.id === p)!.build(seed);
const cells = (p: Part): Cell[] => (p.work.t === 'grid' ? cellsOf(p.work.grid) : []); const wants = (p: Part) => Object.fromEntries(cells(p).map((c) => [c.k, c.as === 'pick' ? c.opts![+c.want] : c.want]));
const en = (r: Report) => r.say.map((s) => (Array.isArray(s) ? s[0] : (s as { k: string }).k)).join(' | ');
/** The answer of a student who does everything right. */
function perfect(w: Work): Answer {
  switch (w.t) {
    case 'grid': return Object.fromEntries(cellsOf(w.grid).map((c) => [c.k, c.want])); case 'cond': return { s1: `${w.vars[0]}: ${w.ops[0]}`, s2: `${w.vars[0]}'${w.vars[1]}: ${w.ops[1]}` }; case 'transfer': return { s: transferText(w.want) };
    case 'signals': return { bus: w.want.bus.toString(2).padStart(3, '0'), ld: w.want.ld.join(','), mem: w.want.read ? 'read' : w.want.write ? 'write' : '', alu: w.want.alu ?? '' };
    case 'order': { const g = w.goal, i = (t: string) => String(w.pool.findIndex((p) => p.text === t)); const o = g.op.includes('+') ? '+' : '∧'; return { seq: (g.op === 'M[PC]' ? ['AR ← PC', `${g.reg} ← M[AR]`] : g.reg === 'AC' ? ['DR ← TR', `AC ← AC ${o} DR`] : ['AC ← DR, DR ← AC', `AC ← AC ${o} DR`, 'AC ← DR, DR ← AC']).map(i).join(',') }; }
    case 'rows': return { rows: wantRows(w.id).join(','), eq: w.id === 'write' ? 'RT1 + (D3 + D5)T4 + D6T6' : "R'T1 + D7'IT3 + (D0 + D1 + D2 + D6)T4" }; case 'mips': return { src: w.spec.model }; case 'self': return { ticks: w.list.map((_, i) => i).join(',') };
  }
}
/** Every text pair anywhere inside a value. */
function* texts(v: unknown): Generator<readonly [string, string]> { if (isTx(v)) { if (v[0] === v[1]) return; if (/[؀-ۿ]/.test(v[1])) yield v as [string, string]; else if (v[0] !== v[1] && /[a-z]{3}/.test(v[0]) && !/^[$\w()←\[\], =+−-]*$/.test(v[0])) yield v as [string, string]; } else if (Array.isArray(v)) for (const q of v) yield* texts(q); else if (v && typeof v === 'object') for (const q of Object.values(v)) yield* texts(q); }

describe('every part of every sheet', () => {
  it('has a lesson that exists, a unique id, and the numbering of the paper', () => {
    for (const q of QUESTIONS) { expect(q.learn.length, q.id).toBeGreaterThan(0); for (const l of q.learn) expect(ROUTES).toContain(l); } expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    const nums = (n: 1 | 2 | 3 | 4) => SHEETS[n].map((q) => (typeof q.n === 'string' ? q.n : q.n[0])); expect(nums(1)).toEqual(['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7']); expect(nums(2)).toEqual(['Q1', 'Q2', 'Q3', 'Q3 again', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10']); expect(nums(3)).toEqual(['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6']); expect(nums(4)).toEqual(['Q1', 'Q2', 'Q3', 'Q4', 'Q5']);
  });
  it('SHEET-COVERAGE.md names every lesson link of every sheet', () => { const doc = coverage.split(/^## /m); for (const n of [1, 2, 3, 4] as const) { const part = doc.find((s) => s.startsWith(`Sheet ${n} `))!; for (const q of SHEETS[n]) { expect(part, q.id).toContain(`| ${typeof q.n === 'string' ? q.n : q.n[0]} `); for (const l of q.learn) expect(part, `${q.id} ${l}`).toContain('`' + l + '`'); } } });
  it('accepts the usual ways to write a hex number, and nothing else', () => { const c = cells(P('s2q7', 'c')).find((q) => q.k === 'AR' || q.as === 'hex')!; for (const s of [c.want, c.want.toLowerCase(), '0x' + c.want, ` ${c.want} `]) expect(judge(c, s)).toBeNull(); const ac = cells(P('s2q7', 'c')).find((q) => q.want === '0A62')!; expect(judge(ac, 'A62')).toBeNull(); expect(judge(ac, 'A620')).not.toBeNull(); });
  it('is written in both languages, in short sentences and without empty values', () => {
    const long: string[] = [];
    for (const q of QUESTIONS) for (const d of q.parts) for (const seed of d.more ? [0, 1, 2, 3, 4, 5] : [0]) {
      const p = d.build(seed); for (const [e, a] of texts([q.title, p])) {
        const at = `${q.id}${d.id}#${seed}: ${e}`; expect(a, at).toMatch(/[؀-ۿ]/); expect(e + a, at).not.toMatch(/undefined|NaN|\[object|null/); expect(e, at).not.toMatch(/\b(simply|obviously|just|easy|easily)\b/i);
        if (seed < 2) for (const s of e.split(/(?<=[.?!:])\s+(?=[A-Z$"])/)) { const n = s.split(/\s+/).filter((w) => /[A-Za-z]{2}/.test(w)).length; if (n > 20) long.push(`${q.id}${d.id} (${n}): ${s}`); }
      } expect(JSON.stringify(p), q.id + d.id).not.toMatch(/undefined|NaN/);
    } expect([...new Set(long)]).toEqual([]);
  });
  it('accepts its own answer, for the paper and for generated numbers', async () => {
    for (const q of QUESTIONS) for (const d of q.parts) for (const seed of d.more ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [0]) { const w = d.build(seed).work, r = await judgeAnswer(w, perfect(w)); expect(r.ok, `${q.id}${d.id}#${seed}: ${en(r)}`).toBe(true); }
  }, 60000);
  it('gives new numbers in "a similar one"', () => { for (const q of QUESTIONS) for (const d of q.parts) if (d.more) { const s = [0, 1, 2, 3, 4].map((n) => JSON.stringify(d.build(n))); expect(new Set(s).size, q.id + d.id).toBeGreaterThan(1); expect(JSON.stringify(d.build(3))).toBe(JSON.stringify(d.build(3))); } });
  it('names the mistake for every known wrong value', () => {
    let n = 0; for (const q of QUESTIONS) for (const d of q.parts) for (const seed of d.more ? [0, 1, 2, 3] : [0]) for (const c of cells(d.build(seed))) { expect(judge(c, c.want), `${q.id}${d.id} ${c.k}`).toBeNull(); for (const [v, s] of c.traps ?? []) { n++; expect(v, `${q.id}${d.id}#${seed} ${c.k}`).not.toBe(c.want); expect(judge(c, v), `${q.id}${d.id}#${seed} ${c.k} ${v}`).toEqual(c.traps!.find(([t]) => judge(c, t) !== null && t === v)![1]); expect(s[0]).not.toBe('Wrong'); } }
    expect(n).toBeGreaterThan(150);
  });
  it('says nothing is filled in when the answer is empty, and never calls it wrong', async () => { for (const q of QUESTIONS) for (const d of q.parts) { const w = d.build(0).work; const r = await judgeAnswer(w, {}); expect(r.ok).toBe(false); if (w.t !== 'self') expect(r.empty, q.id + d.id).toBe(true); } });
});

describe('Sheet 1 answers', () => {
  it('Q2: two statements, the second with P\'', async () => { const w = P('s1q2').work; expect((await judgeAnswer(w, { s1: 'P: R1 ← R2', s2: "P'Q: R1 ← R3" })).ok).toBe(true); expect((await judgeAnswer(w, { s1: "QP': R1 <- R3", s2: 'P : R1 <- R2' })).ok).toBe(true);
    expect(en(await judgeAnswer(w, { s1: 'P: R1 ← R2', s2: 'Q: R1 ← R3' }))).toContain("write P'Q"); expect(en(await judgeAnswer(w, { s1: 'P: R2 ← R1', s2: "P'Q: R1 ← R3" }))).toContain('must be on its left'); expect(en(await judgeAnswer(w, { s1: 'P R1 ← R2' }))).toContain('colon'); expect(en(await judgeAnswer(w, { s1: 'P: R1 ← R3' }))).toMatch(/must not run then|must run then|"Else"/); });
  it('Q5: S and C4', () => { expect(wants(P('s1q5'))).toEqual({ s0: '1101', c0: '0', s1: '0001', c1: '1', s2: '0100', c2: '1', s3: '1011', c3: '0', s4: '1111', c4: '0' }); });
  it('Q6: MUX inputs', () => { expect(wants(P('s1q6'))).toEqual({ y0: 'B', y1: '0', y2: '1', y3: "B'" }); });
  it('Q7: four shifts', () => { expect(Object.values(wants(P('s1q7')))).toEqual(['10111010', '01011101', '00101110', '01011100']); });
});
describe('Sheet 2 answers', () => {
  it('Q1: field sizes, bit numbers, data and address inputs', () => { expect(wants(P('s2q1', 'a'))).toEqual({ i: '1', op: '7', reg: '6', ad: '18' }); expect(wants(P('s2q1', 'b'))).toEqual({ ih: '31', il: '31', oh: '30', ol: '24', rh: '23', rl: '18', ah: '17', al: '0' }); expect(wants(P('s2q1', 'c'))).toEqual({ d: '32', a: '18' }); });
  it('Q2: 2 and 3 references', () => { const w = wants(P('s2q2')); expect([w.cd, w.cn]).toEqual(['2', '3']); });
  it('Q3: signals to transfer', () => { expect('abcd'.split('').map((p) => transferText((P('s2q3', p).work as unknown as { want: never }).want))).toEqual(['IR ← M[AR]', 'PC ← TR', 'DR ← AC, M[AR] ← AC', 'AC ← AC + DR']); });
  it('Q3 again: transfer to signals', () => { expect('abcd'.split('').map((p) => (P('s2q3b', p).work as unknown as { want: object }).want)).toEqual([{ bus: 2, ld: ['AR'], read: false, write: false, alu: null }, { bus: 7, ld: ['IR'], read: true, write: false, alu: null }, { bus: 6, ld: [], read: false, write: true, alu: null }, expect.objectContaining({ bus: 4, alu: 'DR', read: false, write: false })]); expect([...(P('s2q3b', 'd').work as unknown as { want: { ld: string[] } }).want.ld].sort()).toEqual(['AC', 'DR']); });
  it('Q3: names the usual mistakes', async () => { const a = P('s2q3', 'a').work, c = P('s2q3', 'c').work, d = P('s2q3', 'd').work; expect(en(await judgeAnswer(a, { s: 'M[AR] ← IR' }))).toContain('The arrow points'); expect(en(await judgeAnswer(a, { s: 'IR ← M[PC]' }))).toContain('only from AR'); expect(en(await judgeAnswer(a, { s: 'IR ← AR' }))).toContain('111'); expect(en(await judgeAnswer(c, { s: 'DR ← AC' }))).toContain('Write is also on'); expect(en(await judgeAnswer(d, { s: 'AC ← DR' }))).toContain('adder'); expect((await judgeAnswer(d, { s: 'ac <- dr + ac' })).ok).toBe(true); });
  it('Q5: order of the pulses', async () => {
    const go = async (p: string, l: string[]) => { const w = P('s2q5', p).work as Extract<Work, { t: 'order' }>; return judgeAnswer(w, { seq: l.map((t) => { const i = w.pool.findIndex((q) => q.text === t); expect(i, t).toBeGreaterThanOrEqual(0); return i; }).join(',') }); }; const swap = 'AC ← DR, DR ← AC', add = 'AC ← AC + DR';
    expect((await go('a', ['AR ← PC', 'IR ← M[AR]'])).ok).toBe(true); expect((await go('b', ['DR ← TR', add])).ok).toBe(true); expect((await go('c', [swap, add, swap])).ok).toBe(true); expect((await go('c', [add, swap])).ok).toBe(false);
    expect(en(await go('a', ['IR ← M[AR]', 'AR ← PC']))).toContain('wrong order'); expect(en(await go('a', ['IR ← M[PC]']))).toContain('only from AR'); expect(en(await go('b', ['AC ← AC + TR']))).toContain('second input from DR'); expect(en(await go('c', ['DR ← DR + AC']))).toContain('only to AC'); expect(en(await go('c', [add, 'DR ← AC']))).toContain('AC has changed'); expect(en(await go('b', [add]))).toContain('It should end as');
  });
  it('Q6: three instructions', () => { expect('abc'.split('').map((p) => { const w = wants(P('s2q6', p)); return `${w.h} ${w.n}`; })).toEqual(['1024 ADD 024', 'B124 STA I 124', '7020 INC']); });
  it('Q7: trace of ADD I', () => { expect(wants(P('s2q7', 'a'))).toEqual({ i: '1', op: '001', a: '32E', n: 'ADD I 32E' }); expect(wants(P('s2q7', 'b'))).toMatchObject({ a: '0111111011000011', b: '1000101110011111', s: '0000101001100010', e: '1' }); expect(wants(P('s2q7', 'c'))).toEqual({ pc: '3B0', ar: '9AC', dr: '8B9F', ac: '0A62', ir: '932E', e: '1', i: '1', sc: '0000' }); });
  it('Q7: "ADD 32E I" is accepted too, and the opcode with bit 15 is explained', () => { const c = cells(P('s2q7', 'a')); expect(judge(c.find((q) => q.k === 'n')!, 'add 32e i')).toBeNull(); expect(judge(c.find((q) => q.k === 'op')!, '1001')![0]).toBe('Bit 15 is I. The opcode is only bits 14 to 12.'); });
  it('Q8: trace of a subroutine', () => { expect(wants(P('s2q8'))).toEqual({ p1: '021', m1: '011', a2: '4001', e2: '1', a3: 'BFFE', p4: '011', i4: 'C020' }); });
  it('Q9: order and AC', () => { const w = wants(P('s2q9')); expect([0, 1, 2, 3, 4, 5].map((i) => w['p' + i])).toEqual(['010', '011', '012', '014', '015', '013']); expect([0, 1, 2, 3, 4, 5].map((i) => w['a' + i])).toEqual(['0000', 'C1A5', 'C1A5', '8184', '8184', '8184']); expect([w.pc, w.ir]).toEqual(['014', '7001']); });
  it('Q10: rows and expression of WRITE', async () => {
    const w = P('s2q10').work; const rows = TABLE.map((r, i) => (/M\[AR\] ←/.test(r.micro) ? i : -1)).filter((i) => i >= 0); expect(wantRows('write')).toEqual(rows); const R = rows.join(','); const ok = async (eq: string) => (await judgeAnswer(w, { rows: R, eq })).ok;
    expect(await ok('WRITE = RT1 + (D3 + D5)T4 + D6T6')).toBe(true); expect(await ok('D3T4 + D5T4 + T6D6 + T1R')).toBe(true); expect(await ok('RT1 + D3T4 + D6T6')).toBe(false); expect(en(await judgeAnswer(w, { rows: R, eq: 'RT1 + D3T4 + D6T6' }))).toContain('D5 = 1'); expect(en(await judgeAnswer(w, { rows: rows.slice(1).join(',') }))).toContain('missing: 1'); const rd = TABLE.findIndex((r) => /← M\[AR\]/.test(r.micro)); expect(en(await judgeAnswer(w, { rows: `${R},${rd}` }))).toContain('reads memory'); expect(DESIGNS.length).toBeGreaterThan(3);
  });
});
describe('Sheet 3 answers', () => {
  it('Q3: the bits line by line', () => { expect(wants(P('s3q3'))).toEqual({ r0: 'AAFFFF00', r1: '0000FF00', r2: '00003FC0', r3: 'FF003FC0', b: '11111111000000000011111111000000' }); });
  it('Q4: six instructions and their machine code', () => { expect('abcdef'.split('').map((p) => [P('s3q4', p).given!.code!.replace(/\s+/g, ' '), wants(P('s3q4', p)).hex])).toEqual([['add $t1, $s2, $s5', '02554820'], ['or $s3, $t2, $s4', '01549825'], ['srl $s2, $s1, 14', '00119382'], ['lw $s3, 25($s0)', '8E130019'], ['sw $t2, 8($s3)', 'AE6A0008'], ['andi $t5, $t7, 19', '31ED0013']]); expect(P('s3q4', 'd').notes![0][0]).toContain('25 is not a multiple of 4'); expect(P('s3q4', 'e').notes).toBeUndefined(); });
  it('Q4: rd and rs exchanged', () => { const c = cells(P('s3q4', 'a')).find((q) => q.k === 'rs')!; expect(judge(c, '01001')![0]).toBe('In assembly you write rd first. In the machine word it is the fourth field.'); });
  it('Q6: four machine words', () => { expect('abcd'.split('').map((p) => String(wants(P('s3q6', p)).a).replace(/\s+/g, ' '))).toEqual(['add $t0, $t1, $t2', 'sll $t2, $t3, 2', 'lw $t2, 8($s0)', 'andi $t1, $t2, 15']); const c = cells(P('s3q6', 'c')).find((q) => q.k === 'a')!; expect(judge(c, 'LW $10,8($16)')).toBeNull(); expect(judge(c, 'sw $t2, 8($s0)')![0]).toContain('35'); });
});
describe('Sheet 4 answers', () => {
  it('Q2: 4 checks, 3 passes, 16', () => { const w = wants(P('s4q2')); expect(w).toMatchObject({ c0: '1', c1: '1', c2: '1', c3: '0', s0: '4', s1: '8', s2: '16', s3: '16', n: '3', f: '16' }); });
});

/** Programs are run, so every correct one passes and a known mistake is named. */
const run = async (id: string, p: string, src: string) => { const r = await judgeAnswer(P(id, p).work, { src }); return r.ok ? 'ok' : en(r); };
describe('MIPS answers are run', () => {
  it('Sheet 3 Q2: other correct programs', async () => { expect(await run('s3q2', 'a', 'sll $s0,$t1,5\nadd $s0,$s0,$s1\nadd $s0,$s0,$t0')).toBe('ok'); expect(await run('s3q2', 'a', 'li $t5, 32\nmul $t5,$t5,$t1\nadd $t6,$s1,$t0\nadd $s0,$t6,$t5')).toBe('ok'); });
  it('Sheet 3 Q2: mistakes', async () => {
    expect(await run('s3q2', 'a', 'sll $t2,$t1,32\nadd $s0,$s1,$t0\nadd $s0,$s0,$t2')).toMatch(/mp\.e\.|32 = 2\^5/); expect(await run('s3q2', 'a', 'sll $t2,$t1,4\nadd $s0,$s1,$t0\nadd $s0,$s0,$t2')).toContain('one place wrong'); expect(await run('s3q2', 'a', 'add $s0,$s1,$t0\nadd $s0,$s0,$t2')).toContain('reads $t2');
    expect(await run('s3q2', 'b', 'sub $t2,$s1,$t1\nsll $t0,$t2,4')).toContain('g − i'); expect(await run('s3q2', 'b', 'sll $t2,$t1,4\nsub $t0,$t2,$s1')).toContain('bracket first'); expect(await run('s3q2', 'b', 'sub $t0,$t1,$s1')).toContain('not multiplied by 16'); expect(await run('s3q2', 'a', 'ad $s0,$s1,$t0')).toBe('mp.e.near');
  });
  it('Sheet 3 Q5: the index is not the offset', async () => {
    expect(await run('s3q5', 'c', 'lw $t2, 6($t1)\nsll $t3,$t2,4\nsll $t4,$t2,1\nadd $t3,$t3,$t4\nsub $t3,$s1,$t3\nsw $t3,40($t0)')).toContain('You used the index. A word is 4 bytes, so the offset is 6 × 4 = 24.'); expect(await run('s3q5', 'c', 'lw $t2, 24($t1)\nli $t5,18\nmul $t3,$t2,$t5\nsub $t3,$s1,$t3\nsw $t3,40($t0)')).toBe('ok');
    expect(await run('s3q5', 'c', 'lw $t2, 24($t1)\nsll $t3,$t2,4\nsub $t3,$s1,$t3\nsw $t3,40($t0)')).toContain('multiplied by 16 only'); expect(await run('s3q5', 'b', 'lw $t2,64($t0)\nsub $t2,$s1,$t2')).toContain('stored in memory with sw'); expect(await run('s3q5', 'b', 'lw $t2,64($t0)\nsub $t2,$t2,$s1\nsw $t2,16($t1)')).toContain('A − g'); expect(await run('s3q5', 'a', 'lw $t2,40($t1)\nadd $s0,$s1,$s2\nadd $s0,$s0,$t2')).toContain('must be subtracted'); expect(await run('s3q5', 'a', 'la $t1, B\nlw $t2,40($t1)\nadd $s0,$s1,$s2\nsub $s0,$s0,$t2')).toBe('ok');
  });
  it('Sheet 4 Q1a: paths that run into each other', async () => {
    expect(await run('s4q1', 'a', 'beq $s0,$s1,L1\naddi $s1,$s1,-1\nj L2\nL1: addi $s0,$s0,1\nL2: add $s1,$s1,$s0')).toBe('ok'); expect(await run('s4q1', 'a', 'main:\nbne $s0,$s1,Else\naddi $s0,$s0,1\nElse: addi $s1,$s1,-1\nadd $s1,$s1,$s0')).toContain('runs into the else part'); expect(await run('s4q1', 'a', 'beq $s0,$s1,L1\naddi $s1,$s1,-1\nL1: addi $s0,$s0,1\nadd $s1,$s1,$s0')).toContain('runs into the "then" part'); expect(await run('s4q1', 'a', 'beq $s0,$s1,Else\naddi $s0,$s0,1\nj E\nElse: addi $s1,$s1,-1\nE: add $s1,$s1,$s0')).toContain('exchanged'); expect(await run('s4q1', 'a', 'bne $s0,$s1,Else\naddi $s0,$s0,1\nj E\nElse: addi $s1,$s1,-1\nadd $s1,$s1,$s0\nE:')).toContain('only after the else part');
  });
  it('Sheet 4 Q1b and Q1c: loops', async () => {
    const abs = (a: string) => `li $s1,10\nli $t0,0\nLoop: bge $t0,$s1,Done\n${a}addi $t0,$t0,1\nj Loop\nDone:`; const body = 'sll $t2,$t0,2\nadd $t2,$t2,$s0\nlw $t1,0($t2)\nbgez $t1,Skip\nsub $t1,$0,$t1\nsw $t1,0($t2)\nSkip: '; expect(await run('s4q1', 'b', abs(body))).toBe('ok'); expect(await run('s4q1', 'b', abs(body.replace('sw $t1,0($t2)\n', '')))).toContain('Store the new value back with sw'); expect(await run('s4q1', 'b', abs(body.replace('sll $t2,$t0,2\nadd $t2,$t2,$s0', 'add $t2,$t0,$s0')))).toContain('not a multiple of 4'); expect(await run('s4q1', 'b', abs(body).replace('li $s1,10', 'li $s1,9'))).toContain('last element'); expect(await run('s4q1', 'b', abs(body).replace('addi $t0,$t0,1\n', ''))).toContain('does not stop'); expect(await run('s4q1', 'b', abs(body).replace('li $s1,10', 'li $s1,11'))).toMatch(/one element too far/);
    const sq = (br: string, op = 'mul $t3,$t3,$t3') => `li $t0,0\nli $t1,15\nL: sll $t2,$t0,2\nadd $t4,$t2,$s0\nlw $t3,0($t4)\n${op}\nadd $t4,$t2,$s1\nsw $t3,0($t4)\naddi $t0,$t0,1\n${br}`; expect(await run('s4q1', 'c', sq('ble $t0,$t1,L'))).toBe('ok'); expect(await run('s4q1', 'c', sq('blt $t0,$t1,L'))).toContain('one pass too early'); expect(await run('s4q1', 'c', sq('ble $t0,$t1,L', 'add $t3,$t3,$t3'))).toContain('You doubled'); expect(await run('s4q1', 'c', sq('bgt $t0,$t1,L'))).toContain('Only B[0]');
  });
  it('Sheet 4 Q3: calls and results', async () => {
    const main = '.data\nA: .word 10,20,30,40,50\n.text\nmain: la $a0,A\nli $a1,5\njal sumArray\nmove $s0,$v0\nj end\n'; const f = 'sumArray: li $v0,0\nli $t0,0\nLoop: beq $t0,$a1,Out\nsll $t1,$t0,2\nadd $t1,$t1,$a0\nlw $t2,0($t1)\nadd $v0,$v0,$t2\naddi $t0,$t0,1\nj Loop\nOut: jr $ra\nend:'; expect(await run('s4q3', 'a', main + f)).toBe('ok'); expect(await run('s4q3', 'a', main.replace('j end\n', '') + f)).toContain('main runs on into sumArray'); expect(await run('s4q3', 'a', main + f.replace('jr $ra', 'nop'))).toContain('sumArray never returns'); expect(await run('s4q3', 'a', main.replace('move $s0,$v0\n', '') + f)).toContain('main still has to copy it to $s0'); expect(await run('s4q3', 'a', main + f.replace('add $v0,$v0,$t2', 'add $v0,$v0,$t0'))).toContain('added the indexes'); expect(await run('s4q3', 'a', main.replace('jal sumArray', 'jal SumArray') + f)).toBe('mp.e.case');
    expect(await run('s4q3', 'a', main + f.replace('sumArray: ', 'sumArray: li $s3,1\n'))).toContain('changes $s3 and does not restore it'); expect(await run('s4q3', 'a', f)).toContain('Write main: too'); expect(await run('s4q3', 'a', main.replace('.text', '.text\n.globl main') + f)).toBe('ok'); expect(await run('s4q3', 'a', main.replace('j end\n', 'li $v0,10\nsyscall\n') + f)).toBe('ok');
    const c = 'countOccurrences: li $v0,0\nli $t0,0\nLoop: bge $t0,$a1,Out\nsll $t1,$t0,2\nadd $t1,$t1,$a0\nlw $t2,0($t1)\nbne $t2,$a2,Skip\naddi $v0,$v0,1\nSkip: addi $t0,$t0,1\nj Loop\nOut: jr $ra'; expect(await run('s4q3', 'b', c)).toBe('ok'); expect(await run('s4q3', 'b', c.replace('bne', 'beq'))).toContain('counted the other elements'); expect(await run('s4q3', 'b', c.replace('bne $t2,$a2,Skip\n', ''))).toContain('counted every element');
  });
  it('Sheet 4 Q4: $ra must be saved', async () => {
    const m = (P('s4q4').work as Extract<Work, { t: 'mips' }>).spec.model; expect(await run('s4q4', 'a', m)).toBe('ok'); const a0 = m.replaceAll('$a2', '$a0'); expect(a0).not.toBe(m); expect(await run('s4q4', 'a', m.replace(/.*sw   \$ra.*\n/, '').replace(/.*lw   \$ra.*\n/, ''))).toContain('jal overwrites $ra'); expect(await run('s4q4', 'a', m.replace('addi $sp, $sp, 12 ', 'addi $sp, $sp, 8 '))).toContain('$sp does not end where it started'); expect(await run('s4q4', 'a', m.replace(/.*sw   \$v0.*\n/, ''))).toContain('A[0] should be 2'); expect(await run('s4q4', 'a', m.replace('doubleValue:', 'DoubleValue:'))).toBe('mp.e.case');
  });
  it('Sheet 4 Q5: leaf procedure', async () => {
    const m = (P('s4q5').work as Extract<Work, { t: 'mips' }>).spec.model; expect(await run('s4q5', 'a', m)).toBe('ok'); expect(await run('s4q5', 'a', m.replace(/.*lw   \$s1.*\n/, ''))).toContain('changes $s1 and does not restore it'); expect(await run('s4q5', 'a', m.replace('sub  $v0, $s1, $s2', 'add  $v0, $s1, $s2'))).toContain('Check the operation'); const t = 'main: li $a0,9\nli $a1,6\nli $a2,4\nli $a3,1\njal leaf\nmove $s0,$v0\nj end\nleaf: add $t0,$a0,$a1\nsub $t0,$t0,$a2\nadd $v0,$t0,$a3\njr $ra\nend:'; expect(await run('s4q5', 'a', t)).toContain('The bracket is lost'); const r = await judgeAnswer(P('s4q5').work, { src: t.replace('add $v0,$t0,$a3', 'sub $v0,$t0,$a3') }); expect(r.ok).toBe(true); expect(en(r)).toContain('hints at the stack');
  });
});
describe('Sheet 4 Q4 with another argument register', () => {
  it('accepts x in $a0, as long as both functions agree', async () => {
    const src = `.data\nA: .word 1, 2, 3, 4, 5\n.text\nmain:\n la $a0, A\n li $a1, 5\n jal doubleArray\n j end\ndoubleArray:\n addi $sp, $sp, -16\n sw $ra, 12($sp)\n sw $s0, 8($sp)\n sw $s1, 4($sp)\n sw $s2, 0($sp)\n move $s0, $a0\n move $s1, $a1\n li $s2, 0\nL:\n bge $s2, $s1, D\n lw $a0, 0($s0)\n jal doubleValue\n sw $v0, 0($s0)\n addi $s0, $s0, 4\n addi $s2, $s2, 1\n j L\nD:\n lw $s2, 0($sp)\n lw $s1, 4($sp)\n lw $s0, 8($sp)\n lw $ra, 12($sp)\n addi $sp, $sp, 16\n jr $ra\ndoubleValue:\n add $v0, $a0, $a0\n jr $ra\nend:`;
    expect(await judgeAnswer(P('s4q4').work, { src })).toMatchObject({ ok: true });
  });
});
