import { describe, expect, it } from 'vitest';
import { applyControls, assemble, clock, disasm, fieldSizes, grade, IMPOSSIBLE, instruction, IOI, keyPress, newCpu, pulse, RRI, TASKS, type Cpu } from '../src/engine/basic';
import { DESIGNS, TABLE } from '../src/engine/control';
import { outputs } from '../src/engine/net';
import type { Bit } from '../src/engine/bits';

const run = (o: Partial<Omit<Cpu, 'M'>>, mem: Record<number, number>, n = 1) => { let c = newCpu(o, mem); for (let i = 0; i < n; i++) c = instruction(c); return c; };

describe('required answers', () => {
  it('ADD indirect at 3AF', () => {
    const c = run({ PC: 0x3af, AC: 0x7ec3 }, { 0x3af: 0x932e, 0x32e: 0x09ac, 0x9ac: 0x8b9f });
    expect(c).toMatchObject({ PC: 0x3b0, AR: 0x9ac, DR: 0x8b9f, AC: 0x0a62, IR: 0x932e, E: 1, I: 1, SC: 0 });
  });
  it('subroutine with BSA and BUN I', () => {
    const { words } = assemble('010: BSA 020\n011: HLT\n021: CIL\n022: CMA\n023: BUN 020 I');
    let c = newCpu({ PC: 0x10, AC: 0xa000, E: 1 }, words);
    c = instruction(c); expect(c.PC).toBe(0x21); expect(c.M[0x20]).toBe(0x11);
    c = instruction(c); expect(c.AC).toBe(0x4001); expect(c.E).toBe(1);
    c = instruction(c); expect(c.AC).toBe(0xbffe);
    c = instruction(c); expect(c.PC).toBe(0x11); expect(c.IR).toBe(0xc020);
  });
  it('program at 010', () => {
    const { words } = assemble('010: CLA\nADD 016\nBUN 014\nHLT\nAND 017\nBUN 013\nC1A5\n93C6');
    let c = newCpu({ PC: 0x10, AC: 0x1234 }, words); const ac: number[] = [];
    while (c.S) { c = instruction(c); ac.push(c.AC); }
    expect(ac).toEqual([0, 0xc1a5, 0xc1a5, 0x8184, 0x8184, 0x8184]); expect(c.PC).toBe(0x14); expect(c.IR).toBe(0x7001);
  });
});
describe('all 25 instructions', () => {
  const P = 0x100, X = 0x200;
  const mem = (w: number, v = 0) => ({ [P]: w, [X]: v });
  it('AND', () => expect(run({ PC: P, AC: 0xff0f }, mem(0x0200, 0x0ff3)).AC).toBe(0x0f03));
  it('ADD', () => { expect(run({ PC: P, AC: 0xffff }, mem(0x1200, 1))).toMatchObject({ AC: 0, E: 1 }); expect(run({ PC: P, AC: 1, E: 1 }, mem(0x1200, 1))).toMatchObject({ AC: 2, E: 0 }); });
  it('LDA', () => expect(run({ PC: P }, mem(0x2200, 0xabcd)).AC).toBe(0xabcd));
  it('STA', () => expect(run({ PC: P, AC: 0x55aa }, mem(0x3200)).M[X]).toBe(0x55aa));
  it('BUN', () => expect(run({ PC: P }, mem(0x4200)).PC).toBe(X));
  it('BSA', () => { const c = run({ PC: P }, mem(0x5200)); expect(c.PC).toBe(X + 1); expect(c.M[X]).toBe(P + 1); });
  it('ISZ not zero', () => { const c = run({ PC: P }, mem(0x6200, 5)); expect(c.M[X]).toBe(6); expect(c.PC).toBe(P + 1); });
  it('ISZ reaching zero skips', () => { const c = run({ PC: P }, mem(0x6200, 0xffff)); expect(c.M[X]).toBe(0); expect(c.PC).toBe(P + 2); });
  const r = (w: number, o: Partial<Cpu>) => { const { M: _, ...rest } = o as Cpu; return run({ ...rest, PC: P }, { [P]: w }); };
  it('CLA', () => expect(r(RRI.CLA, { AC: 7 }).AC).toBe(0));
  it('CLE', () => expect(r(RRI.CLE, { E: 1 }).E).toBe(0));
  it('CMA', () => expect(r(RRI.CMA, { AC: 0x00ff }).AC).toBe(0xff00));
  it('CME', () => { expect(r(RRI.CME, { E: 1 }).E).toBe(0); expect(r(RRI.CME, { E: 0 }).E).toBe(1); });
  it('CIR', () => expect(r(RRI.CIR, { AC: 0x0003, E: 1 })).toMatchObject({ AC: 0x8001, E: 1 }));
  it('CIL', () => expect(r(RRI.CIL, { AC: 0x8001, E: 0 })).toMatchObject({ AC: 0x0002, E: 1 }));
  it('INC', () => expect(r(RRI.INC, { AC: 0xffff }).AC).toBe(0));
  it('SPA', () => { expect(r(RRI.SPA, { AC: 1 }).PC).toBe(P + 2); expect(r(RRI.SPA, { AC: 0x8000 }).PC).toBe(P + 1); });
  it('SNA', () => { expect(r(RRI.SNA, { AC: 1 }).PC).toBe(P + 1); expect(r(RRI.SNA, { AC: 0x8000 }).PC).toBe(P + 2); });
  it('SZA', () => { expect(r(RRI.SZA, { AC: 0 }).PC).toBe(P + 2); expect(r(RRI.SZA, { AC: 1 }).PC).toBe(P + 1); });
  it('SZE', () => { expect(r(RRI.SZE, { E: 0 }).PC).toBe(P + 2); expect(r(RRI.SZE, { E: 1 }).PC).toBe(P + 1); });
  it('HLT', () => { const c = r(RRI.HLT, {}); expect(c.S).toBe(0); expect(clock(c)).toEqual(c); });
  it('INP keeps AC(8-15)', () => expect(r(IOI.INP, { AC: 0x1234, INPR: 0x41, FGI: 1 })).toMatchObject({ AC: 0x1241, FGI: 0 }));
  it('OUT', () => { let c = r(IOI.OUT, { AC: 0x1242 }); expect(c).toMatchObject({ OUTR: 0x42, FGO: 0 }); for (let i = 0; i < 8; i++) c = clock(c); expect(c.FGO).toBe(1); expect(c.paper).toBe('B'); });
  it('SKI', () => { expect(r(IOI.SKI, { FGI: 1 }).PC).toBe(P + 2); expect(r(IOI.SKI, {}).PC).toBe(P + 1); });
  it('SKO', () => { expect(r(IOI.SKO, { FGO: 1 }).PC).toBe(P + 2); expect(r(IOI.SKO, { FGO: 0 }).PC).toBe(P + 1); });
  it('ION', () => expect(r(IOI.ION, {}).IEN).toBe(1));
  it('IOF', () => expect(r(IOI.IOF, { IEN: 1, FGO: 0 }).IEN).toBe(0));
  it('indirect address', () => { const c = run({ PC: 35 }, { 35: 0x9000 | 300, 300: 1350, 1350: 77 }); expect(c.AR).toBe(1350); expect(c.AC).toBe(77); });
  it('covers exactly 25', () => expect(7 + Object.keys(RRI).length + Object.keys(IOI).length).toBe(25));
});
describe('interrupt', () => {
  it('slide demo: interrupted at 255, returns to 256', () => {
    let c = newCpu({ PC: 255, IEN: 1, FGI: 1, FGO: 0, INPR: 0x41 }, { 1: 0x4000 | 1120, 255: 0x7020, 1120: 0xf800, 1121: 0xc000 });
    c = instruction(c); expect(c.R).toBe(1); expect(c.PC).toBe(256); expect(c.AC).toBe(1);
    c = instruction(c); expect(c).toMatchObject({ PC: 1, IEN: 0, R: 0, SC: 0 }); expect(c.M[0]).toBe(256);
    c = instruction(c); expect(c.PC).toBe(1120);
    c = instruction(c); expect(c.AC).toBe(0x41); c = instruction(c); expect(c.PC).toBe(256);
  });
  it('a second key is refused until INP takes the first', () => { const c = keyPress(newCpu(), 65); expect(keyPress(c, 66).INPR).toBe(65); });
  it('ION takes effect only after its own instruction', () => { const c = run({ PC: 5, FGI: 1 }, { 5: IOI.ION }); expect(c.IEN).toBe(1); expect(c.R).toBe(0); });
});
describe('hardware rules', () => {
  it('AR and PC drive 12 bits, only one bus source per pulse, memory never reads and writes together', () => {
    for (let w = 0; w < 65536; w += 97) {
      let c = newCpu({ PC: 0xffe, AC: w, IEN: 1 }, { 0xffe: w });
      for (let i = 0; i < 8; i++) { const p = pulse(c)!; expect(p.bus).toBeLessThan(8); expect(p.read && p.write).toBe(false); expect(p.read).toBe(p.bus === 7); if (p.bus === 1 || p.bus === 2) expect(p.busValue!).toBeLessThan(4096); c = clock(c); if (!c.S) break; }
    }
  });
  it('disassembles what it assembles', () => { for (const s of ['AND 123', 'ISZ I FFF', 'CIR', 'OUT']) expect(disasm(assemble('0: ' + s).words[0])).toBe(s); });
  it('B10: ADD I 32E and ADD 32E I are the same word', () => { for (const s of ['ADD I 32E', 'ADD 32E I', 'add i 32e']) { const a = assemble('0: ' + s); expect(a.error).toBeFalsy(); expect(a.words[0]).toBe(0x932e); } expect(disasm(0x932e)).toBe('ADD I 32E'); });
  it('reports assembly errors by line', () => { expect(assemble('CLA\nFOO').error).toEqual({ line: 2, kind: 'unknown' }); expect(assemble('ADD').error?.kind).toBe('address'); });
});
describe('trainer and control logic', () => {
  it('each task is solved by its own answer', () => TASKS.forEach((t) => expect(grade(t.want, t.want)).toEqual([])));
  it('wrong select is reported', () => expect(grade(TASKS[0].want, { ...TASKS[0].want, bus: 3 })).toEqual(['bus']));
  it('impossible transfers reach the right result in steps', () => {
    const s = newCpu({ PC: 0x30, AC: 5, DR: 9, TR: 20 }, { 0x30: 0x1111 });
    const go = (i: number) => IMPOSSIBLE[i].seq.reduce((c, t) => applyControls(c, t.want), s);
    expect(go(0).IR).toBe(0x1111); expect(go(1).AC).toBe(25); expect(go(2)).toMatchObject({ DR: 14, AC: 5 });
  });
  it('control gates agree with the machine for every reachable state', () => {
    const net = (id: string) => DESIGNS.find((d) => d.id === id)!.net;
    for (const w of [0x0123, 0x1123, 0x2123, 0x3123, 0x4123, 0x5123, 0x6123, 0x9123, 0xe123, 0x7800, 0x7200, 0x7080, 0x7040, 0x7020, 0xf800, 0xf400, 0xf080, 0xf040]) for (const R of [0, 1] as const) {
      let c = newCpu({ PC: 5, R }, { 5: w, 0: w, 1: w });
      for (let i = 0; i < 9; i++) {
        const p = pulse(c); if (!p) break; const v: Record<string, Bit> = { R: c.R, I: c.I };
        for (let t = 0; t < 7; t++) v['T' + t] = +(c.SC === t) as Bit; for (let d = 0; d < 8; d++) v['D' + d] = +(c.D === d) as Bit;
        v.r = +(c.D === 7 && !c.I && c.SC === 3) as Bit; v.p = +(c.D === 7 && !!c.I && c.SC === 3) as Bit; for (let b = 0; b < 12; b++) v['B' + b] = ((c.IR >> b) & 1) as Bit;
        const ar = outputs(net('ar'), v); expect([ar.LD, ar.CLR, ar.INR]).toEqual(['LD', 'CLR', 'INR'].map((l) => +(p.lines.AR === l)));
        expect(outputs(net('read'), v).READ).toBe(+p.read); expect(outputs(net('write'), v).WRITE).toBe(+p.write);
        expect(outputs(net('x1'), v).x1).toBe(+(p.bus === 1));
        const ac = outputs(net('ac'), v); expect([ac.LD, ac.INR, ac.CLR]).toEqual(['LD', 'INR', 'CLR'].map((l) => +(p.lines.AC === l)));
        c = clock(c);
      }
    }
  });
  it('scanning the table finds the right statements', () => {
    const f = (id: string) => TABLE.filter((s) => DESIGNS.find((d) => d.id === id)!.find.test(s.micro)).map((s) => s.ctl);
    expect(f('ar')).toEqual(["R'T0", "R'T2", "D7'IT3", 'RT0', 'D5T4']); expect(f('read')).toEqual(["R'T1", "D7'IT3", 'D0T4', 'D1T4', 'D2T4', 'D6T4']);
    expect(f('write')).toEqual(['RT1', 'D3T4', 'D5T4', 'D6T6']); expect(f('ien')).toEqual(['RT2', 'pB7', 'pB6']); expect(f('x1')).toEqual(['D4T4', 'D5T5']);
    expect(f('ac')).toEqual(['D0T5', 'D1T5', 'D2T5', 'rB11', 'rB9', 'rB7', 'rB6', 'rB5', 'pB11']);
  });
  it('field sizes', () => expect(fieldSizes({ ops: 128, words: 262144, regs: 64, indirect: true, wordBits: 32 })).toMatchObject({ op: 7, addr: 18, reg: 6, i: 1, spare: 0 }));
});
