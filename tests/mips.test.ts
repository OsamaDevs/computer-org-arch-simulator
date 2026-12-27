import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { arith, decode, logic, REG, shift } from '../src/engine/mips/isa';
import { explain } from '../src/engine/mips/explain';
import { Session } from '../src/engine/mips/session';
import { PROGRAMS } from '../src/pages/mips/programs';
const none = new Set<number>();
const go = async (src: string) => { const s = new Session(src); expect(s.errors).toEqual([]); await s.run(none, () => {}); return s; };
const reg = (s: Session, n: string) => s.snap().r[REG.indexOf(n as never)];
const one = (line: string) => new Session(line).stmts[0].word;
describe('encoding (course answers)', () => {
  it.each([['add $t0,$s1,$s2', 0x02324020], ['sub $t1,$s1,$s2', 0x02324822], ['srl $t0,$s1,8', 0x00114202], ['addi $t0,$s7,4', 0x22e80004], ['lw $t0,52($s3)', 0x8e680034], ['sw $t0,52($s3)', 0xae680034]])('%s', (s, w) => { expect(one(s)).toBe(w); expect(decode(w).text.replace(/, /g, ',')).toBe(s); });
  it('jump target is imm26 << 2', () => { const s = new Session('main: j x\n' + 'nop\n'.repeat(14) + 'x: nop'); expect(decode(s.stmts[0].word).addr26).toBe(0x10000f); expect(decode(s.stmts[0].word, 0x400000).text).toBe('j 0x0040003c'); });
});
describe('logic and arithmetic against MARS', () => {
  it('course logic values', async () => { const s = await go('li $t1,0xabcd1234\nli $t2,0xffff0000\nand $s0,$t1,$t2\nor $s1,$t1,$t2\nxor $s2,$t1,$t2\nnor $s3,$t1,$t2'); expect(['$s0', '$s1', '$s2', '$s3'].map((r) => reg(s, r) >>> 0)).toEqual([0xabcd0000, 0xffff1234, 0x54321234, 0x0000edcb]); for (const [o, v] of [['and', 0xabcd0000], ['or', 0xffff1234], ['xor', 0x54321234], ['nor', 0xedcb]] as const) expect(logic(o, 0xabcd1234, 0xffff0000)).toBe(v); });
  it('overflow: add raises and keeps the destination, addu wraps', async () => {
    const s = new Session('li $t0,7\nli $t1,0x7fffffff\nli $t2,1\nadd $t0,$t1,$t2'); await s.run(none, () => {}); expect(s.error?.kind).toBe('overflow'); expect(s.error?.line).toBe(4); expect(reg(s, '$t0')).toBe(7);
    await s.back(); expect(s.error).toBeNull(); expect(s.next()?.line).toBe(4);
    const u = await go('li $t0,7\nli $t1,0x7fffffff\nli $t2,1\naddu $t0,$t1,$t2'); expect(reg(u, '$t0') >>> 0).toBe(0x80000000);
    expect(arith('add', 0x7fffffff, 1).value).toBeNull(); expect(arith('addu', 0x7fffffff, 1).value! >>> 0).toBe(0x80000000);
  });
  it('pure shift, logic and arith agree with MARS on random values', async () => {
    await fc.assert(fc.asyncProperty(fc.integer(), fc.integer(), fc.integer({ min: 0, max: 31 }), async (a, b, n) => {
      const s = await go(`li $t1,${a}\nli $t2,${b}\nand $s0,$t1,$t2\nxor $s1,$t1,$t2\nnor $s2,$t1,$t2\nsll $s3,$t1,${n}\nsrl $s4,$t1,${n}\nsra $s5,$t1,${n}\naddu $s6,$t1,$t2\nsubu $s7,$t1,$t2`);
      expect(s.snap().r.slice(16, 24).map((x) => x >>> 0)).toEqual([logic('and', a, b), logic('xor', a, b), logic('nor', a, b), shift('sll', a, n), shift('srl', a, n), shift('sra', a, n), arith('addu', a, b).value! >>> 0, arith('subu', a, b).value! >>> 0]);
    }), { numRuns: 60 });
  });
});
describe('course programs', () => {
  it('sumSquare(3, 5) = 14 and $sp is restored', async () => { const s = await go(PROGRAMS.nested.src); expect(reg(s, '$v0')).toBe(14); expect(reg(s, '$sp') >>> 0).toBe(0x7fffeffc); });
  it('forgetting to save $ra loses the return address', async () => { const s = new Session(PROGRAMS.nestedBad.src); for (let i = 0; i < 200 && !s.ended && !s.error; i++) await s.step(); expect(s.ended).toBe(false); });
  it('an address kept in $t1 is lost when the called function uses $t1', async () => { const words = (s: Session) => [0, 1, 2].map((i) => s.word(s.addr('A') + 4 * i)); const ok = await go(PROGRAMS.plus.src); expect(ok.error).toBeNull(); expect(words(ok)).toEqual([15, 25, 35]); const bad = new Session(PROGRAMS.plusBad.src); while (!bad.error) await bad.step(); expect(bad.error).toMatchObject({ kind: 'align' }); expect(bad.last?.stmt.source).toContain('sw'); expect(reg(bad, '$t1')).toBe(5); expect(words(bad)).toEqual([10, 20, 30]); });
  it('swap(v, 1)', async () => { const s = await go(PROGRAMS.swap.src); const v = s.addr('v'); expect([0, 1, 2, 3, 4].map((i) => s.word(v + 4 * i))).toEqual([10, 30, 20, 40, 50]); });
  it('every program assembles, ends, and every line mapping points to code', async () => { for (const [k, p] of Object.entries(PROGRAMS)) { if (k === 'nestedBad' || k === 'plusBad') continue; const s = await go(p.src); expect(s.error, k).toBeNull(); expect(s.ended, k).toBe(true); for (const st of s.stmts) if (p.flow) expect(p.flow.nodes.some((n) => n.id === p.map[st.line]?.f) || !p.map[st.line]?.f, k + st.line).toBe(true); } });
});
describe('sheet answers', () => {
  it.each([['s4q2', '$s4', 16], ['s4sum', '$s0', 150], ['s4count', '$s0', 4], ['s4leaf', '$v0', 10], ['s3q3', '$t4', 0xff003fc0 | 0], ['s3q2a', '$s0', 76], ['s3q2b', '$t0', 112], ['s3q5a', '$s0', 28]] as const)('%s: %s = %i', async (p, r, v) => { expect(reg(await go(PROGRAMS[p].src), r)).toBe(v); });
  it('Sheet 4 Q2 trace', async () => { const s = new Session(PROGRAMS.s4q2.src); const seen: number[][] = []; while (!s.ended) { await s.step(); if (s.last!.stmt.text.startsWith('slt')) seen.push(['$t1', '$t5', '$s4'].map((r) => reg(s, r))); } expect(seen).toEqual([[5, 1, 2], [6, 1, 4], [7, 1, 8], [8, 0, 16]]); });
  it('arrays', async () => { const w = async (p: string, l: string, n: number) => { const s = await go(PROGRAMS[p].src); return Array.from({ length: n }, (_, i) => s.word(s.addr(l) + 4 * i)); }; expect(await w('s4abs', 'A', 10)).toEqual([4, 7, 0, 2, 9, 1, 3, 8, 6, 5]); expect(await w('s4sq', 'B', 16)).toEqual(Array.from({ length: 16 }, (_, i) => i * i)); expect(await w('s4double', 'A', 5)).toEqual([2, 4, 6, 8, 10]); expect((await w('s3q5b', 'B', 5))[4]).toBe(34); expect((await w('s3q5c', 'A', 11))[10]).toBe(92); });
  it('Sheet 3 Q6 decoding', () => { expect(['00000001001010100100000000100000', '00000000000010110101000010000000', '10001110000010100000000000001000', '00110001010010010000000000001111'].map((b) => decode(parseInt(b, 2)).text)).toEqual(['add $t0, $t1, $t2', 'sll $t2, $t3, 2', 'lw $t2, 8($s0)', 'andi $t1, $t2, 0xf']); });
});
describe('session', () => {
  it('Back restores registers and memory', async () => {
    const s = new Session('.data\nA: .word 1,2\n.text\nmain: la $s0,A\nli $t0,99\nsw $t0,4($s0)\nlw $t1,4($s0)'); const a = s.addr('A'); const hist = [];
    while (!s.ended) { hist.push([s.snap(), s.word(a), s.word(a + 4)]); await s.step(); }
    expect(s.word(a + 4)).toBe(99);
    while (hist.length) { await s.back(); expect([s.snap(), s.word(a), s.word(a + 4)]).toEqual(hist.pop()); }
    expect(s.canBack).toBe(false);
  });
  it('a bad instruction reports its line and does not run', async () => { const s = new Session('main: li $t1,1\nad $t1,$t2'); expect(s.errors).toHaveLength(1); expect(s.errors[0]).toMatchObject({ line: 2, kind: 'op' }); expect(s.stmts).toHaveLength(0); });
  it('an endless loop can be stopped and used again', async () => { const s = new Session('main: addi $t0,$t0,1\nj main'); let n = 0; const why = await s.run(none, () => { if (++n === 3) s.halt(); }); expect(why).toBe('stopped'); const t = reg(s, '$t0'); await s.back(); await s.step(); await s.step(); expect(reg(s, '$t0')).toBeGreaterThanOrEqual(t); });
  it('breakpoints stop before the line', async () => { const s = new Session('li $t0,1\nli $t0,2\nli $t0,3'); expect(await s.run(new Set([3]), () => {})).toBe('break'); expect(reg(s, '$t0')).toBe(2); expect(await s.run(new Set([3]), () => {})).toBe('end'); expect(reg(s, '$t0')).toBe(3); });
  it('explains with live values', async () => {
    const s = new Session('.data\nA: .word 10,20,30\n.text\nmain: la $s1,A\nlw $t0,8($s1)'); await s.step(); await s.step(); await s.step(); const l = s.last!;
    expect(explain(l.stmt.word, l.before, l.after, s.labelAt)).toEqual({ k: 'x.load', v: { base: '0x10010000', sign: '+', off: 8, at: '0x10010008', t: '$t0', r: 30 } });
  });
  it('console output is removed by Back', async () => { const s = new Session('li $a0,5\nli $v0,1\nsyscall\nli $a0,6\nsyscall'); while (!s.ended) await s.step(); expect(s.console).toBe('56'); await s.back(); expect(s.console).toBe('5'); });
  it('pseudo-instructions expand as corrected', () => { const f = (l: string) => new Session(`${l}\nx: nop`).stmts.slice(0, 2).map((s) => s.text.replace(/, 0x.*/, '')); expect(f('bgt $t0,$t1,x')).toEqual(['slt $at, $t1, $t0', 'bne $at, $zero']); expect(f('bge $t0,$t1,x')).toEqual(['slt $at, $t0, $t1', 'beq $at, $zero']); expect(f('blt $t0,$t1,x')).toEqual(['slt $at, $t0, $t1', 'bne $at, $zero']); expect(f('ble $t0,$t1,x')).toEqual(['slt $at, $t1, $t0', 'beq $at, $zero']); });
});
