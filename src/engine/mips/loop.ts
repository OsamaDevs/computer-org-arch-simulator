/** The trace table of Sheet 4 Q2: while (a < b) { a = a + 1; s = s << sh; }. */
import type { Tx } from '../sheets/types';
export interface LoopSpec { a: number; b: number; s: number; sh: number }
export const LCOLS = ['a0', 'lt', 't5', 'br', 'a1', 's0', 's1'] as const;
export type LCol = (typeof LCOLS)[number];
export type LRow = Record<LCol, string>;
export const LHEAD: Record<LCol, Tx> = { a0: ['$t1 before', '$t1 قبل'], lt: ['$t1 < $t0', '$t1 < $t0'], t5: ['$t5', '$t5'], br: ['beq jumps?', 'هل تقفز beq؟'], a1: ['$t1 after', '$t1 بعد'], s0: ['$s4 before', '$s4 قبل'], s1: ['$s4 after', '$s4 بعد'] };
/** Every check of the condition is one row. The last row leaves the loop, so nothing changes in it. */
export function passes(p: LoopSpec): LRow[] {
  const out: LRow[] = []; let { a, s } = p;
  for (;;) { const go = a < p.b; const a1 = go ? a + 1 : a, s1 = go ? s * 2 ** p.sh : s; out.push({ a0: String(a), lt: go ? 'yes' : 'no', t5: go ? '1' : '0', br: go ? 'no' : 'yes', a1: String(a1), s0: String(s), s1: String(s1) }); if (!go) return out; a = a1; s = s1; }
}
const YES = /^(yes|y|true|taken|نعم)$/i, NO = /^(no|n|false|not taken|لا)$/i;
const norm = (c: LCol, v: string) => { const s = v.trim(); return c === 'lt' || c === 'br' ? (YES.test(s) || (c === 'lt' && s === '1') ? 'yes' : NO.test(s) || (c === 'lt' && s === '0') ? 'no' : s) : s.replace(/^\+?0+(?=\d)/, ''); };
export const same = (c: LCol, yours: string, r: LRow) => norm(c, yours) === r[c];
/** Why a cell is wrong. It names the likely mistake. */
export function whyLoop(c: LCol, yours: string, r: LRow, p: LoopSpec): Tx {
  const v = norm(c, yours), m = 2 ** p.sh;
  switch (c) {
    case 'a0': case 's0': { const reg = c === 'a0' ? '$t1' : '$s4'; return [`Copy ${reg} from the end of the pass before. It is ${r[c]}.`, `انقل ${reg} من نهاية الدورة السابقة. قيمته ${r[c]}.`]; }
    case 'lt': return [`Compare ${r.a0} with ${p.b}. ${r.a0} < ${p.b} is ${r.lt === 'yes' ? 'true' : 'false'}.`, `قارن ${r.a0} مع ${p.b}. العبارة ${r.a0} < ${p.b} ${r.lt === 'yes' ? 'صحيحة' : 'خاطئة'}.`];
    case 't5': return v === '0' || v === '1' ? [`slt writes 1 when the condition is true, and 0 when it is false. Here it is ${r.lt === 'yes' ? 'true' : 'false'}.`, `تكتب slt القيمة 1 إذا كان الشرط صحيحًا، و 0 إذا كان خاطئًا. هنا الشرط ${r.lt === 'yes' ? 'صحيح' : 'خاطئ'}.`] : ['$t5 holds the answer of slt, so it can only be 0 or 1.', 'يحمل $t5 جواب slt، لذلك قيمته 0 أو 1 فقط.'];
    case 'br': return [`beq jumps when $t5 equals 0. Here $t5 is ${r.t5}, so it ${r.br === 'yes' ? 'jumps out of the loop' : 'does not jump'}.`, `تقفز beq عندما يساوي $t5 صفرًا. هنا $t5 يساوي ${r.t5}، لذلك ${r.br === 'yes' ? 'تقفز خارج الحلقة' : 'لا تقفز'}.`];
    case 'a1': return r.br === 'yes' ? ['beq jumped to NEXT, so addi did not run. $t1 keeps its value.', 'قفزت beq إلى NEXT، لذلك لم تُنفَّذ addi. يحتفظ $t1 بقيمته.'] : [`addi adds 1 to $t1: ${r.a0} + 1 = ${r.a1}.`, `تضيف addi واحدًا إلى $t1: ${r.a0} + 1 = ${r.a1}.`];
    default: return r.br === 'yes' ? ['beq jumped to NEXT, so sll did not run. $s4 keeps its value.', 'قفزت beq إلى NEXT، لذلك لم تُنفَّذ sll. يحتفظ $s4 بقيمته.'] : +v === +r.s0 + p.sh && +v !== +r.s1 ? [`sll by ${p.sh} multiplies by ${m}. It does not add ${p.sh}: ${r.s0} × ${m} = ${r.s1}.`, `إزاحة sll بمقدار ${p.sh} تضرب في ${m} ولا تجمع ${p.sh}: ${r.s0} × ${m} = ${r.s1}.`] : [`sll by ${p.sh} multiplies by ${m}: ${r.s0} × ${m} = ${r.s1}.`, `إزاحة sll بمقدار ${p.sh} تضرب في ${m}: ${r.s0} × ${m} = ${r.s1}.`];
  }
}
