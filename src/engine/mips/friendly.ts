/** Turns an assembler message into the mistake the student most likely made. Keys belong to the `mp.e.*` texts. */
import { REG } from './isa';
import type { AsmError } from './session';
export const OPS = 'add addu addi addiu sub subu subi mul mult div and andi or ori xor xori nor lui sll srl sra lw sw lb sb slt slti sltu beq bne beqz bnez blt ble bgt bge j jal jr li la move mfhi mflo nop'.split(' ');
export type Friendly = { line: number; k: 'near' | 'op1' | 'colon' | 'label' | 'case' | 'form' | 'type' | 'dollar' | 'bracket' | 'equals' | 'range' | 'odd' | 'other'; v: Record<string, string | number> };
/** Number of single-letter edits between two short words. */
function edits(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[a.length][b.length];
}
export function friendly(e: AsmError, src: string): Friendly {
  const n = e.line, w = /"([^"]+)"/.exec(e.msg)?.[1] ?? /element: (.+)$/m.exec(e.msg)?.[1] ?? ''; const line = (src.split('\n')[n - 1] ?? '').replace(/#.*/, '').trim(); const is = (k: Friendly['k'], v: Friendly['v'] = {}): Friendly => ({ line: n, k, v: { n, w, ...v } });
  if (e.kind === 'op') {
    if (line === w || line.endsWith(': ' + w)) return is('colon');
    const s = OPS.find((o) => edits(o, w.toLowerCase()) === 1); return s ? is('near', { s }) : is('op1');
  }
  if (e.kind === 'symbol') { const s = [...src.matchAll(/^\s*([A-Za-z_]\w*)\s*:/gm)].map((m) => m[1]).find((x) => x.toLowerCase() === w.toLowerCase() && x !== w); return s ? is('case', { s }) : is('label'); }
  if (e.kind === 'operands') {
    const x = /Expected: (.+)$/m.exec(e.msg)?.[1]; if (x) return is('form', { x: x.replace(/,(?=\S)/g, ', ') });
    return (REG as readonly string[]).includes('$' + w) ? is('dollar') : is('type');
  }
  if (e.kind === 'range') return is('range');
  if (e.kind === 'other') return /[[\]]/.test(w) ? is('bracket') : /=/.test(w) ? is('equals') : w ? is('odd') : is('other');
  return is('other');
}
/** One message per wrong line. */
export const friendlyAll = (errors: AsmError[], src: string) => errors.filter((e, i) => errors.findIndex((x) => x.line === e.line) === i).map((e) => ({ ...friendly(e, src), msg: e.msg, col: e.col }));
