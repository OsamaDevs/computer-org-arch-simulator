import { branchTarget, decode, h32, jumpTarget, REG } from './isa';
export interface Snap { r: number[]; hi: number; lo: number; pc: number }
export interface Say { k: `x.${string}`; v: Record<string, string | number> }
const SYM: Record<string, string> = { add: '+', addu: '+', addi: '+', addiu: '+', sub: '−', subu: '−', mul: '×', and: 'and', andi: 'and', or: 'or', ori: 'or', xor: 'xor', xori: 'xor', nor: 'nor' };
/** One sentence for an instruction that has run, using the register values MARS held before and after it. */
export function explain(word: number, a: Snap, b: Snap, label: (addr: number) => string | null, mem?: number): Say {
  const d = decode(word, a.pc), n = d.name, R = (i: number) => a.r[i] | 0, N = REG; const S = N[d.rs], T = N[d.rt], D = N[d.rd];
  const place = (x: number) => label(x) ?? h32(x);
  if (word === 0 || !n) return { k: 'x.nop', v: {} };
  const hexy = /^(and|or|xor|nor)/.test(n);
  if (SYM[n]) {
    const I = d.type === 'I'; const dst = I ? d.rt : d.rd; const ptr = !hexy && (R(d.rs) | 0) >= 0x400000 || (!I && R(d.rt) >= 0x400000); const f = (x: number) => (hexy || (ptr && Math.abs(x) >= 0x400000) ? h32(x) : String(x | 0)); const y = I ? (hexy ? d.uimm : d.imm) : R(d.rt);
    if (I && d.rs === 0 && !hexy) return { k: 'x.li', v: { d: N[dst], r: b.r[dst] | 0 } };
    if (!I && n.startsWith('add') && (d.rt === 0 || d.rs === 0)) return { k: 'x.move', v: { d: N[dst], s: d.rt === 0 ? S : T, r: b.r[dst] >= 0x400000 ? h32(b.r[dst]) : b.r[dst] | 0 } };
    return { k: hexy ? 'x.logic' : 'x.math', v: { d: N[dst], s: S, t: I ? '' : T, a: f(R(d.rs)), op: SYM[n], b: f(y), r: f(b.r[dst]) } };
  }
  switch (n) {
    case 'sll': case 'srl': case 'sra': return { k: `x.${n}`, v: { d: D, t: T, n: d.shamt, a: R(d.rt), p: 2 ** d.shamt, r: b.r[d.rd] | 0, h: h32(b.r[d.rd]) } };
    case 'lui': return { k: 'x.lui', v: { d: T, i: '0x' + d.uimm.toString(16).padStart(4, '0'), r: h32(b.r[d.rt]) } };
    case 'slt': case 'sltu': case 'slti': case 'sltiu': { const dst = d.type === 'I' ? d.rt : d.rd; const y = d.type === 'I' ? d.imm : R(d.rt); const u = n.endsWith('u'); const q = (x: number) => (u ? x >>> 0 : x); return { k: b.r[dst] ? 'x.slt1' : 'x.slt0', v: { d: N[dst], a: q(R(d.rs)), b: q(y) } }; }
    case 'beq': case 'bne': case 'blez': case 'bgtz': { const to = branchTarget(a.pc, d.imm); const eq = R(d.rs) === R(d.rt); const y = n === 'beq' || n === 'bne' ? eq : b.pc === to; return { k: n === 'beq' || n === 'bne' ? (eq ? (n === 'beq' ? 'x.eqT' : 'x.eqN') : n === 'bne' ? 'x.neT' : 'x.neN') : y ? 'x.brT' : 'x.brN', v: { s: S, t: T, a: R(d.rs), b: R(d.rt), to: place(to), n } }; }
    case 'j': return { k: 'x.j', v: { to: place(jumpTarget(a.pc, d.addr26)) } };
    case 'jal': return { k: 'x.jal', v: { to: place(jumpTarget(a.pc, d.addr26)), ra: h32(b.r[31]) } };
    case 'jr': return { k: 'x.jr', v: { s: S, to: h32(R(d.rs)) } };
    case 'mult': return { k: 'x.mult', v: { a: R(d.rs), b: R(d.rt), hi: b.hi, lo: b.lo } };
    case 'div': return R(d.rt) === 0 ? { k: 'x.div0', v: {} } : { k: 'x.div', v: { a: R(d.rs), b: R(d.rt), hi: b.hi, lo: b.lo } };
    case 'mfhi': case 'mflo': return { k: `x.${n}`, v: { d: D, r: b.r[d.rd] | 0 } };
    case 'syscall': return { k: 'x.syscall', v: { v: R(2) } };
  }
  if (d.f[0].v >= 32) { const load = n.startsWith('l'); const at = (R(d.rs) + d.imm) >>> 0; return { k: load ? 'x.load' : 'x.store', v: { base: h32(R(d.rs)), sign: d.imm < 0 ? '−' : '+', off: Math.abs(d.imm), at: h32(at), t: T, r: load ? b.r[d.rt] | 0 : mem ?? (R(d.rt) | 0) } }; }
  return { k: 'x.other', v: { i: d.text } };
}
