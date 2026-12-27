/** The basic computer of Chapter 5 (Mano), one clock pulse (= one timing signal) at a time. Pure: every pulse returns a new state. */
import { bit, hex } from './bits';

export interface Cpu {
  AR: number; PC: number; DR: number; AC: number; IR: number; TR: number; INPR: number; OUTR: number; SC: number;
  I: 0 | 1; S: 0 | 1; E: 0 | 1; R: 0 | 1; IEN: 0 | 1; FGI: 0 | 1; FGO: 0 | 1;
  /** Decoder output D0..D7, valid from T3 on. */
  D: number | null;
  M: Uint16Array;
  /** Printer: pulses left until it finishes and sets FGO, and the paper so far. */
  busy: number; paper: string;
}
export type Line = 'LD' | 'INR' | 'CLR';
export type Reg = 'AR' | 'PC' | 'DR' | 'AC' | 'IR' | 'TR' | 'OUTR';
export type Alu = 'AND' | 'ADD' | 'DR' | 'INPR' | 'COM' | 'SHR' | 'SHL';
export type Box = 'fetch0' | 'fetch1' | 'decode' | 'io' | 'reg' | 'ind' | 'dir' | 'mem' | 'int0' | 'int1' | 'int2';
export interface Pulse {
  T: number; D: number | null; ctl: string; micro: string[]; bus: number; busValue: number | null;
  lines: Partial<Record<Reg, Line>>; read: boolean; write: boolean; alu: Alu | null; box: Box; name: string; setR: boolean; skip?: boolean; end: boolean;
}
export const BUS = ['', 'AR', 'PC', 'DR', 'AC', 'IR', 'TR', 'M'] as const;
export const PRINT_PULSES = 8;

export const MRI = ['AND', 'ADD', 'LDA', 'STA', 'BUN', 'BSA', 'ISZ'] as const;
export const RRI: Record<string, number> = { CLA: 0x7800, CLE: 0x7400, CMA: 0x7200, CME: 0x7100, CIR: 0x7080, CIL: 0x7040, INC: 0x7020, SPA: 0x7010, SNA: 0x7008, SZA: 0x7004, SZE: 0x7002, HLT: 0x7001 };
export const IOI: Record<string, number> = { INP: 0xf800, OUT: 0xf400, SKI: 0xf200, SKO: 0xf100, ION: 0xf080, IOF: 0xf040 };

export const newCpu = (o: Partial<Omit<Cpu, 'M'>> = {}, mem: Record<number, number> = {}): Cpu => {
  const M = new Uint16Array(4096);
  for (const [a, v] of Object.entries(mem)) M[+a] = v;
  return { AR: 0, PC: 0, DR: 0, AC: 0, IR: 0, TR: 0, INPR: 0, OUTR: 0, SC: 0, I: 0, S: 1, E: 0, R: 0, IEN: 0, FGI: 0, FGO: 1, D: null, busy: 0, paper: '', ...o, M };
};
export function disasm(w: number): string {
  const op = (w >> 12) & 7, i = w >> 15, a = w & 0xfff;
  if (op < 7) return `${MRI[op]} ${i ? 'I ' : ''}${hex(a, 3)}`;
  const t = i ? IOI : RRI;
  return Object.keys(t).find((k) => t[k] === w) ?? '—';
}
/** What the control unit does in the current state, before the clock edge. Null when the computer is halted. */
export function pulse(c: Cpu): Pulse | null {
  if (!c.S) return null;
  const T = c.SC;
  const p: Pulse = { T, D: c.D, ctl: '', micro: [], bus: 0, busValue: null, lines: {}, read: false, write: false, alu: null, box: 'fetch0', name: '', setR: false, end: false };
  const use = (n: number) => { p.bus = n; p.busValue = n === 7 ? c.M[c.AR] : (c[BUS[n] as 'AR'] as number); if (n === 7) p.read = true; };
  const end = () => { p.micro.push('SC ← 0'); p.end = true; };
  if (c.R && T < 3) {
    p.D = null; p.ctl = `RT${T}`; p.name = 'INT'; p.box = (['int0', 'int1', 'int2'] as const)[T];
    if (T === 0) { use(2); p.lines = { AR: 'CLR', TR: 'LD' }; p.micro = ['AR ← 0', 'TR ← PC']; }
    else if (T === 1) { use(6); p.write = true; p.lines = { PC: 'CLR' }; p.micro = ['M[AR] ← TR', 'PC ← 0']; }
    else { p.lines = { PC: 'INR' }; p.micro = ['PC ← PC + 1', 'IEN ← 0', 'R ← 0']; end(); }
    return p;
  }
  if (T === 0) { use(2); p.lines = { AR: 'LD' }; p.ctl = "R'T0"; p.micro = ['AR ← PC']; p.D = null; return p; }
  if (T === 1) { use(7); p.lines = { IR: 'LD', PC: 'INR' }; p.ctl = "R'T1"; p.micro = ['IR ← M[AR]', 'PC ← PC + 1']; p.box = 'fetch1'; p.D = null; return p; }
  if (T === 2) { use(5); p.lines = { AR: 'LD' }; p.ctl = "R'T2"; p.micro = ['D0…D7 ← Decode IR(12-14)', 'AR ← IR(0-11)', 'I ← IR(15)']; p.box = 'decode'; p.D = null; return p; }
  p.name = disasm(c.IR).split(' ')[0];
  const D = c.D!;
  p.setR = !!(c.IEN && (c.FGI || c.FGO) && !c.R);
  if (D === 7) {
    p.box = c.I ? 'io' : 'reg';
    const B = Array.from({ length: 12 }, (_, i) => 11 - i).filter((i) => bit(c.IR, i) && (!c.I || i > 5));
    p.ctl = (c.I ? 'p' : 'r') + B.map((b) => 'B' + b).join('');
    for (const b of B) {
      if (!c.I) switch (b) {
        case 11: p.micro.push('AC ← 0'); p.lines.AC = 'CLR'; break;
        case 10: p.micro.push('E ← 0'); break;
        case 9: p.micro.push("AC ← AC'"); p.lines.AC = 'LD'; p.alu = 'COM'; break;
        case 8: p.micro.push("E ← E'"); break;
        case 7: p.micro.push('AC ← shr AC', 'AC(15) ← E', 'E ← AC(0)'); p.lines.AC = 'LD'; p.alu = 'SHR'; break;
        case 6: p.micro.push('AC ← shl AC', 'AC(0) ← E', 'E ← AC(15)'); p.lines.AC = 'LD'; p.alu = 'SHL'; break;
        case 5: p.micro.push('AC ← AC + 1'); p.lines.AC = 'INR'; break;
        case 4: p.micro.push('if (AC(15) = 0) then PC ← PC + 1'); p.skip = !bit(c.AC, 15); break;
        case 3: p.micro.push('if (AC(15) = 1) then PC ← PC + 1'); p.skip = !!bit(c.AC, 15); break;
        case 2: p.micro.push('if (AC = 0) then PC ← PC + 1'); p.skip = c.AC === 0; break;
        case 1: p.micro.push('if (E = 0) then PC ← PC + 1'); p.skip = !c.E; break;
        case 0: p.micro.push('S ← 0'); break;
      } else switch (b) {
        case 11: p.micro.push('AC(0-7) ← INPR', 'FGI ← 0'); p.lines.AC = 'LD'; p.alu = 'INPR'; break;
        case 10: use(4); p.micro.push('OUTR ← AC(0-7)', 'FGO ← 0'); p.lines.OUTR = 'LD'; break;
        case 9: p.micro.push('if (FGI = 1) then PC ← PC + 1'); p.skip = !!c.FGI; break;
        case 8: p.micro.push('if (FGO = 1) then PC ← PC + 1'); p.skip = !!c.FGO; break;
        case 7: p.micro.push('IEN ← 1'); break;
        case 6: p.micro.push('IEN ← 0'); break;
      }
    }
    if (p.skip) p.lines.PC = 'INR';
    end(); return p;
  }
  if (T === 3) {
    if (c.I) { use(7); p.ctl = "D7'IT3"; p.micro = ['AR ← M[AR]']; p.lines = { AR: 'LD' }; p.box = 'ind'; }
    else { p.ctl = "D7'I'T3"; p.box = 'dir'; }
    return p;
  }
  p.box = 'mem'; p.ctl = `D${D}T${T}`;
  const read = () => { use(7); p.lines = { DR: 'LD' }; p.micro = ['DR ← M[AR]']; };
  if (D <= 2) {
    if (T === 4) read();
    else {
      p.lines = { AC: 'LD' }; p.alu = (['AND', 'ADD', 'DR'] as const)[D];
      p.micro = [['AC ← AC ∧ DR'], ['AC ← AC + DR', 'E ← Cout'], ['AC ← DR']][D].slice(); end();
    }
  } else if (D === 3) { use(4); p.write = true; p.micro = ['M[AR] ← AC']; end(); }
  else if (D === 4) { use(1); p.lines = { PC: 'LD' }; p.micro = ['PC ← AR']; end(); }
  else if (D === 5) {
    if (T === 4) { use(2); p.write = true; p.lines = { AR: 'INR' }; p.micro = ['M[AR] ← PC', 'AR ← AR + 1']; }
    else { use(1); p.lines = { PC: 'LD' }; p.micro = ['PC ← AR']; end(); }
  } else if (T === 4) read();
  else if (T === 5) { p.lines = { DR: 'INR' }; p.micro = ['DR ← DR + 1']; }
  else { use(3); p.write = true; p.skip = c.DR === 0; if (p.skip) p.lines.PC = 'INR'; p.micro = ['M[AR] ← DR', 'if (DR = 0) then PC ← PC + 1']; end(); }
  return p;
}
/** Output of the adder and logic circuit, with the new E. */
export function aluOut(c: Pick<Cpu, 'AC' | 'DR' | 'E' | 'INPR'>, op: Alu): { AC: number; E: 0 | 1 } {
  switch (op) {
    case 'AND': return { AC: c.AC & c.DR, E: c.E };
    case 'ADD': { const s = c.AC + c.DR; return { AC: s & 0xffff, E: s > 0xffff ? 1 : 0 }; }
    case 'DR': return { AC: c.DR, E: c.E };
    case 'INPR': return { AC: (c.AC & 0xff00) | c.INPR, E: c.E };
    case 'COM': return { AC: ~c.AC & 0xffff, E: c.E };
    case 'SHR': return { AC: (c.AC >> 1) | (c.E << 15), E: bit(c.AC, 0) };
    case 'SHL': return { AC: ((c.AC << 1) & 0xffff) | c.E, E: bit(c.AC, 15) };
  }
}
/** Apply one clock pulse. Every right-hand side reads the old state. */
export function clock(c: Cpu): Cpu {
  const p = pulse(c);
  const n: Cpu = { ...c };
  if (p) {
    const v = p.busValue ?? 0;
    for (const [r, l] of Object.entries(p.lines) as [Reg, Line][]) {
      const m = r === 'AR' || r === 'PC' ? 0xfff : r === 'OUTR' ? 0xff : 0xffff;
      if (l === 'CLR') n[r] = 0; else if (l === 'INR') n[r] = (c[r] + 1) & m; else if (r !== 'AC') n[r] = v & m;
    }
    if (p.alu) { const o = aluOut(c, p.alu); n.AC = o.AC; n.E = o.E; }
    if (p.write) { n.M = c.M.slice(); n.M[c.AR] = v; }
    if (p.box === 'decode') { n.D = (c.IR >> 12) & 7; n.I = (c.IR >> 15) as 0 | 1; }
    for (const m of p.micro) switch (m) {
      case 'E ← 0': n.E = 0; break; case "E ← E'": n.E = c.E ? 0 : 1; break; case 'S ← 0': n.S = 0; break;
      case 'FGI ← 0': n.FGI = 0; break; case 'FGO ← 0': n.FGO = 0; n.busy = PRINT_PULSES; break;
      case 'IEN ← 1': n.IEN = 1; break; case 'IEN ← 0': n.IEN = 0; break; case 'R ← 0': n.R = 0; break;
    }
    if (p.setR) n.R = 1;
    n.SC = p.end ? 0 : c.SC + 1;
    if (p.end) n.D = null;
  }
  // The printer runs on its own: when it has finished the character it sets FGO.
  if (c.busy > 0 && n.busy === c.busy) { n.busy = c.busy - 1; if (n.busy === 0) { n.FGO = 1; n.paper = (c.paper + String.fromCharCode(c.OUTR)).slice(-200); } }
  return n;
}
/** Run until the current instruction (or interrupt cycle) ends. */
export function instruction(c: Cpu): Cpu {
  let n = c;
  do n = clock(n); while (n.S && n.SC !== 0);
  return n;
}
/** A key press fills INPR and sets FGI. While FGI is still 1 the old character has not been taken, so the key is refused. */
export const keyPress = (c: Cpu, code: number): Cpu => (c.FGI ? c : { ...c, INPR: code & 0xff, FGI: 1 });

export type AsmError = { line: number; kind: 'unknown' | 'address' | 'label' };
/** Program entry: "ADDR: MNEMONIC [I] [address]" (the I may also come last) or a hex word; addresses are hex, without an address the next word is used. */
export function assemble(src: string, start = 0): { words: Record<number, number>; error?: AsmError; first?: number } {
  const words: Record<number, number> = {}; let at = start; let first: number | undefined;
  const lines = src.split('\n');
  for (let i = 0; i < lines.length; i++) {
    let s = lines[i].replace(/[/#;].*$/, '').trim().toUpperCase();
    if (!s) continue;
    const m = /^([0-9A-F]{1,3})\s*:\s*(.*)$/.exec(s);
    if (m) { at = parseInt(m[1], 16); s = m[2].trim(); if (!s) continue; }
    else if (s.includes(':')) return { words, error: { line: i + 1, kind: 'label' } };
    let [op, a, ind] = s.split(/[\s,]+/); // "ADD I 32E" and "ADD 32E I" are the same instruction
    if (a === 'I') [a, ind] = [ind, a];
    let w: number;
    const k = (MRI as readonly string[]).indexOf(op);
    if (k >= 0) {
      if (!a || !/^[0-9A-F]{1,3}$/.test(a) || (ind && ind !== 'I')) return { words, error: { line: i + 1, kind: 'address' } };
      w = (ind ? 0x8000 : 0) | (k << 12) | parseInt(a, 16);
    } else if (op in RRI) w = RRI[op];
    else if (op in IOI) w = IOI[op];
    else if (/^[0-9A-F]{4}$/.test(op)) w = parseInt(op, 16);
    else return { words, error: { line: i + 1, kind: 'unknown' } };
    first ??= at; words[at & 0xfff] = w; at++;
  }
  return { words, first };
}

/* ---- Bus transfer trainer ---- */
export interface Controls { bus: number; ld: Reg[]; read: boolean; write: boolean; alu: Alu | null }
export interface Task { id: string; text: string; want: Controls }
const task = (id: string, text: string, bus: number, ld: Reg[], o: Partial<Controls> = {}): Task => ({ id, text, want: { bus, ld, read: false, write: false, alu: null, ...o } });
export const TASKS: Task[] = [
  task('a', 'AR ← PC', 2, ['AR']), task('b', 'IR ← M[AR]', 7, ['IR'], { read: true }), task('c', 'M[AR] ← TR', 6, [], { write: true }),
  task('d', 'AC ← DR, DR ← AC', 4, ['AC', 'DR'], { alu: 'DR' }), task('e', 'DR ← M[AR]', 7, ['DR'], { read: true }), task('f', 'PC ← AR', 1, ['PC']),
  task('g', 'AC ← AC + DR', 0, ['AC'], { alu: 'ADD' }), task('h', 'PC ← TR', 6, ['PC']), task('i', 'DR ← AC, M[AR] ← AC', 4, ['DR'], { write: true }),
];
export type Fault = 'bus' | 'read' | 'write' | 'ldMissing' | 'ldExtra' | 'alu';
/** Compare the student's control settings with what the transfer needs. A transfer that does not use the bus accepts any select code. */
export function grade(want: Controls, got: Controls): Fault[] {
  const f: Fault[] = [];
  if (want.bus && want.bus !== got.bus) f.push('bus');
  if (want.read !== got.read) f.push('read');
  if (want.write !== got.write) f.push('write');
  if (want.ld.some((r) => !got.ld.includes(r))) f.push('ldMissing');
  if (got.ld.some((r) => !want.ld.includes(r))) f.push('ldExtra');
  if (want.ld.includes('AC') && want.alu !== got.alu) f.push('alu');
  return f;
}
/** What the settings really do on one clock edge. */
export function applyControls(c: Cpu, k: Controls): Cpu {
  const src = BUS[k.bus]; const v = k.bus === 7 ? (k.read ? c.M[c.AR] : 0) : src ? c[src as Reg] : 0;
  const n = { ...c };
  for (const r of k.ld) { if (r === 'AC') { if (k.alu) n.AC = aluOut(c, k.alu).AC; } else n[r] = v & (r === 'AR' || r === 'PC' ? 0xfff : r === 'OUTR' ? 0xff : 0xffff); }
  if (k.write) { n.M = c.M.slice(); n.M[c.AR] = v; }
  return n;
}
/** Transfers that cannot happen in one pulse, with a correct sequence of single-pulse controls. */
export const IMPOSSIBLE: { id: string; text: string; seq: Task[] }[] = [
  { id: 'x', text: 'IR ← M[PC]', seq: [task('1', 'AR ← PC', 2, ['AR']), task('2', 'IR ← M[AR]', 7, ['IR'], { read: true })] },
  { id: 'y', text: 'AC ← AC + TR', seq: [task('1', 'DR ← TR', 6, ['DR']), task('2', 'AC ← AC + DR', 0, ['AC'], { alu: 'ADD' })] },
  { id: 'z', text: 'DR ← DR + AC', seq: [task('1', 'AC ← DR, DR ← AC', 4, ['AC', 'DR'], { alu: 'DR' }), task('2', 'AC ← AC + DR', 0, ['AC'], { alu: 'ADD' }), task('3', 'AC ← DR, DR ← AC', 4, ['AC', 'DR'], { alu: 'DR' })] },
];
/** Instruction word fields: opcode bits for n operations, address bits for a memory of `words`, register bits, and what is left. */
export function fieldSizes(o: { ops: number; words: number; regs: number; indirect: boolean; wordBits: number }) {
  const lg = (n: number) => (n <= 1 ? 0 : Math.ceil(Math.log2(n)));
  const f = { i: o.indirect ? 1 : 0, reg: lg(o.regs), addr: lg(o.words), op: lg(o.ops) };
  return { ...f, used: f.i + f.reg + f.addr + f.op, spare: o.wordBits - (f.i + f.reg + f.addr + f.op) };
}
