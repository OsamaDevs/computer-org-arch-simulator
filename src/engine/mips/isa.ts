/** MIPS instruction fields. Encoding is done by MARS; this file only splits and names a finished 32-bit word. */
export const REG = ['$zero', '$at', '$v0', '$v1', '$a0', '$a1', '$a2', '$a3', '$t0', '$t1', '$t2', '$t3', '$t4', '$t5', '$t6', '$t7', '$s0', '$s1', '$s2', '$s3', '$s4', '$s5', '$s6', '$s7', '$t8', '$t9', '$k0', '$k1', '$gp', '$sp', '$fp', '$ra'] as const;
export const role = (n: number) => (n === 0 ? 'zero' : n === 1 ? 'at' : n < 4 ? 'v' : n < 8 ? 'a' : n < 16 || n === 24 || n === 25 ? 't' : n < 24 ? 's' : n < 28 ? 'k' : n === 28 ? 'gp' : n === 29 ? 'sp' : n === 30 ? 'fp' : 'ra') as Role;
export type Role = 'zero' | 'at' | 'v' | 'a' | 't' | 's' | 'k' | 'gp' | 'sp' | 'fp' | 'ra';
export const FUNCT: Record<number, string> = { 0: 'sll', 2: 'srl', 3: 'sra', 4: 'sllv', 6: 'srlv', 7: 'srav', 8: 'jr', 9: 'jalr', 12: 'syscall', 16: 'mfhi', 17: 'mthi', 18: 'mflo', 19: 'mtlo', 24: 'mult', 25: 'multu', 26: 'div', 27: 'divu', 32: 'add', 33: 'addu', 34: 'sub', 35: 'subu', 36: 'and', 37: 'or', 38: 'xor', 39: 'nor', 42: 'slt', 43: 'sltu' };
export const OP: Record<number, string> = { 2: 'j', 3: 'jal', 4: 'beq', 5: 'bne', 6: 'blez', 7: 'bgtz', 8: 'addi', 9: 'addiu', 10: 'slti', 11: 'sltiu', 12: 'andi', 13: 'ori', 14: 'xori', 15: 'lui', 32: 'lb', 33: 'lh', 35: 'lw', 36: 'lbu', 37: 'lhu', 40: 'sb', 41: 'sh', 43: 'sw' };
export interface F { n: 'op' | 'rs' | 'rt' | 'rd' | 'shamt' | 'funct' | 'immediate' | 'address'; w: number; v: number }
export interface Decoded { type: 'R' | 'I' | 'J'; name: string | null; f: F[]; rs: number; rt: number; rd: number; shamt: number; imm: number; uimm: number; addr26: number; /** Assembly text; branch targets need pc. */ text: string }
export const h32 = (v: number) => '0x' + (v >>> 0).toString(16).padStart(8, '0');
const s16 = (v: number) => (v << 16) >> 16;
const UNSIGNED = new Set(['andi', 'ori', 'xori']);
export const branchTarget = (pc: number, imm: number) => (pc + 4 + imm * 4) >>> 0;
export const jumpTarget = (pc: number, a: number) => ((((pc + 4) & 0xf0000000) >>> 0) | (a << 2)) >>> 0;

export function decode(w: number, pc?: number): Decoded {
  w >>>= 0; const op = w >>> 26, rs = (w >>> 21) & 31, rt = (w >>> 16) & 31, rd = (w >>> 11) & 31, shamt = (w >>> 6) & 31, funct = w & 63, uimm = w & 0xffff, imm = s16(uimm), addr26 = w & 0x3ffffff;
  const type = op === 0 || op === 0x1c ? 'R' : op === 2 || op === 3 ? 'J' : 'I';
  const name = op === 0 ? FUNCT[funct] ?? null : op === 0x1c ? (funct === 2 ? 'mul' : null) : OP[op] ?? null;
  const f: F[] = type === 'R' ? [{ n: 'op', w: 6, v: op }, { n: 'rs', w: 5, v: rs }, { n: 'rt', w: 5, v: rt }, { n: 'rd', w: 5, v: rd }, { n: 'shamt', w: 5, v: shamt }, { n: 'funct', w: 6, v: funct }]
    : type === 'J' ? [{ n: 'op', w: 6, v: op }, { n: 'address', w: 26, v: addr26 }] : [{ n: 'op', w: 6, v: op }, { n: 'rs', w: 5, v: rs }, { n: 'rt', w: 5, v: rt }, { n: 'immediate', w: 16, v: uimm }];
  const S = REG[rs], T = REG[rt], D = REG[rd]; const at = (x: number) => (pc === undefined ? '' : h32(x));
  let text = name ?? '?';
  if (w === 0) text = 'nop';
  else if (name) switch (name) {
    case 'sll': case 'srl': case 'sra': text += ` ${D}, ${T}, ${shamt}`; break;
    case 'sllv': case 'srlv': case 'srav': text += ` ${D}, ${T}, ${S}`; break;
    case 'jr': case 'mthi': case 'mtlo': text += ` ${S}`; break;
    case 'jalr': text += ` ${D}, ${S}`; break;
    case 'syscall': break;
    case 'mfhi': case 'mflo': text += ` ${D}`; break;
    case 'mult': case 'multu': case 'div': case 'divu': text += ` ${S}, ${T}`; break;
    case 'beq': case 'bne': text += ` ${S}, ${T}, ${at(branchTarget(pc ?? 0, imm)) || imm}`; break;
    case 'blez': case 'bgtz': text += ` ${S}, ${at(branchTarget(pc ?? 0, imm)) || imm}`; break;
    case 'lui': text += ` ${T}, 0x${uimm.toString(16)}`; break;
    case 'j': case 'jal': text += ` ${h32(jumpTarget(pc ?? 0x400000, addr26))}`; break;
    default: text += type === 'R' ? ` ${D}, ${S}, ${T}` : op >= 32 ? ` ${T}, ${imm}(${S})` : ` ${T}, ${S}, ${UNSIGNED.has(name) ? '0x' + uimm.toString(16) : imm}`;
  }
  return { type, name, f, rs, rt, rd, shamt, imm, uimm, addr26, text };
}
/** Order in which the operands are written in assembly, as field names. */
export function writtenOrder(d: Decoded): F['n'][] {
  const n = d.name; if (!n) return [];
  if (['sll', 'srl', 'sra'].includes(n)) return ['rd', 'rt', 'shamt']; if (d.type === 'J') return ['address'];
  if (['jr'].includes(n)) return ['rs']; if (['mult', 'multu', 'div', 'divu'].includes(n)) return ['rs', 'rt']; if (['mfhi', 'mflo'].includes(n)) return ['rd'];
  if (d.type === 'R') return ['rd', 'rs', 'rt']; if (n === 'beq' || n === 'bne') return ['rs', 'rt', 'immediate']; if (n === 'lui') return ['rt', 'immediate'];
  return /^[ls][bhw]u?$/.test(n) ? ['rt', 'immediate', 'rs'] : ['rt', 'rs', 'immediate'];
}
/** 32-bit arithmetic as the course teaches it. Overflow leaves the destination unchanged (value null). */
export function arith(op: 'add' | 'addu' | 'sub' | 'subu' | 'addi' | 'addiu', a: number, b: number): { exact: number; value: number | null; overflow: boolean } {
  const exact = op.startsWith('sub') ? (a | 0) - (b | 0) : (a | 0) + (b | 0); const overflow = exact !== (exact | 0);
  return { exact, overflow, value: overflow && !op.endsWith('u') ? null : exact | 0 };
}
export const logic = (op: string, a: number, b: number) => (op.startsWith('and') ? a & b : op.startsWith('xor') ? a ^ b : op.startsWith('or') ? a | b : op === 'lui' ? b << 16 : ~(a | b)) >>> 0;
export const shift = (op: string, v: number, n: number) => (op === 'sll' ? v << n : op === 'srl' ? v >>> n : v >> n) >>> 0;
