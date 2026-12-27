/** The register trace table of Sheet 2 Q9: one row for each instruction, which the student may fill before the machine does. */
import { aluOut, disasm, type Cpu } from './basic';
import { hex as H } from './bits';
import { bin, hex, x } from './sheets/make';
import { working } from './working';
import type { Cell, Trap, Tx } from './sheets/types';

export const COLS = ['AC', 'PC', 'IR', 'DR', 'AR', 'E'] as const;
export type Col = (typeof COLS)[number];
export const BASIC: Col[] = ['AC', 'PC', 'IR'];
export interface TraceRow { at: number; name: string; v: Record<Col, string>; /** What the student had written, kept only where it differs. */ yours?: Partial<Record<Col, string>>; good?: Partial<Record<Col, boolean>> }
const show = (c: Cpu, k: Col) => (k === 'E' ? String(c.E) : H(c[k], k === 'PC' || k === 'AR' ? 3 : 4));
/** `a` is the state at the start of the instruction, `b` the state when SC is 0 again. */
export const rowOf = (a: Cpu, b: Cpu): TraceRow => ({ at: a.PC, name: a.R ? 'INT' : disasm(b.IR), v: Object.fromEntries(COLS.map((k) => [k, show(b, k)])) as Record<Col, string> });

/** An interrupt cycle is not an instruction: PC is saved in TR and in M[0], and the program goes on at address 1. */
const interruptCells = (b: Cpu): Record<Col, Cell> => {
  const same = x('The interrupt cycle does not change this register. Copy the row above.', 'لا تغيّر دورة المقاطعة هذا المسجل. انقل قيمة الصف السابق.');
  const no: Record<Col, Tx> = { AC: same, IR: same, DR: same, E: same, PC: x('This is the interrupt cycle. It ends with PC = 1.', 'هذه دورة المقاطعة. تنتهي و PC = 1.'), AR: x('The return address goes to word 0, so AR is 0.', 'يذهب عنوان العودة إلى الكلمة 0، لذلك AR = 0.') };
  return Object.fromEntries(COLS.map((k) => [k, (k === 'E' ? bin : hex)(k, k, show(b, k), no[k])])) as Record<Col, Cell>;
};
/** The cells of the next row, with the mistakes that students make in each column. */
export function rowCells(a: Cpu, b: Cpu): Record<Col, Cell> {
  const w = b.IR, op = (w >> 12) & 7, ind = !!(w >> 15) && op < 7, name = a.R ? 'INT' : disasm(w).split(' ')[0], f = w & 0xfff; const tr = (v: string, s: Tx): Trap => [v, s]; const mem = op < 7 && !a.R;
  if (a.R) return interruptCells(b);
  const jump = mem && (op === 4 || op === 5), reads = mem && (op <= 2 || op === 6), alu = name === 'ADD' || name === 'AND';
  const ac: Trap[] = []; if (b.AC !== a.AC) ac.push(tr(H(a.AC, 4), x(`That is the old AC. ${name} changes it.`, `هذه قيمة AC القديمة. تغيّرها ${name}.`)));
  if (alu) { ac.push(tr(H(b.DR, 4), x(`That is the operand. ${name} combines it with the old AC.`, `هذا هو المعامل. تجمعه ${name} مع AC القديم في عملية واحدة.`))); const o = aluOut({ AC: a.AC, DR: b.DR, E: a.E, INPR: 0 }, name === 'ADD' ? 'AND' : 'ADD').AC; ac.push(tr(H(o, 4), name === 'AND' ? x('You added. AND gives 1 only where both bits are 1.', 'لقد جمعت. تعطي AND القيمة 1 فقط حيث يكون البتان 1.') : x('You used AND. ADD is a normal addition with carries.', 'استخدمت AND. أما ADD فهي جمع عادي مع الحمل.')));
    if (name === 'ADD') { ac.push(tr((a.AC + b.DR).toString(16).toUpperCase(), x('AC has only 4 hex digits. The extra 1 goes to E.', 'في AC أربعة أرقام hex فقط. الواحد الزائد يذهب إلى E.'))); const { carry } = working('ADD', a.AC, b.DR); for (const d of [1, 2, 3]) if (carry[4 * d]) ac.push(tr(H((b.AC - 16 ** d) & 0xffff, 4), x(`A carry is missing. Hex digit ${d} from the right passes 1 to the next digit.`, `ينقص حمل واحد. رقم hex ذو الترتيب ${d} من اليمين ينقل 1 إلى الرقم التالي.`))); } }
  if (name === 'CIL') { ac.push(tr(H((a.AC << 1) & 0xffff, 4), x('The old E enters bit 0. You put 0 there.', 'يدخل E القديم إلى البت 0. وضعت هناك 0.'))); ac.push(tr(H(((a.AC << 1) & 0xffff) | (a.AC >> 15), 4), x('Bit 15 goes to E, not to bit 0. The old E enters bit 0.', 'يذهب البت 15 إلى E وليس إلى البت 0. يدخل E القديم إلى البت 0.'))); }
  if (name === 'CMA') ac.push(tr(H(-a.AC & 0xffff, 4), x('You also added 1. CMA only inverts the bits.', 'أضفت 1 أيضًا. تعكس CMA البتات فقط.')));
  const pc: Trap[] = []; const next = (a.PC + 1) & 0xfff;
  if (jump) { pc.push(tr(H(next, 3), x(`${name} is a jump. PC does not go on to the next word.`, `${name} قفزة. لا ينتقل PC إلى الكلمة التالية.`))); if (op === 5) pc.push(tr(H((b.PC - 1) & 0xfff, 3), x('That word now holds the return address. The subroutine starts one word later.', 'هذه الكلمة تحمل الآن عنوان العودة. يبدأ البرنامج الفرعي بعدها بكلمة.'))); if (ind) pc.push(tr(H(f, 3), x('I = 1, so PC takes the address that is stored in that word.', 'I = 1، لذلك يأخذ PC العنوان المخزَّن في تلك الكلمة.'))); }
  else { if (b.PC !== next && !a.R) pc.push(tr(H(next, 3), x('The skip condition is true here, so PC jumps over one more word.', 'شرط التخطي صحيح هنا، لذلك يتجاوز PC كلمة أخرى.'))); if (mem) pc.push(tr(H(f, 3), x('That is the address of the operand. Only a jump puts it in PC.', 'هذا عنوان المعامل. القفزة وحدها تضعه في PC.'))); }
  pc.push(tr(H(a.PC, 3), x('PC counts up at T1 of every instruction, so it already points further.', 'يزيد PC عند T1 في كل تعليمة، لذلك يشير الآن إلى ما بعدها.')));
  const ir: Trap[] = [tr(H(a.PC, 4), x('That is where the instruction is. IR holds the word itself.', 'هذا مكان التعليمة. يحمل IR الكلمة نفسها.'))]; if (reads) ir.push(tr(H(b.DR, 4), x('That is the operand. It goes to DR, not to IR.', 'هذا هو المعامل. يذهب إلى DR وليس إلى IR.'))); if (ind) ir.push(tr(H(w & 0x7fff, 4), x('Bit 15 is missing. I = 1, so the first digit is 8 or more.', 'البت 15 ناقص. I = 1، إذن أول رقم 8 أو أكثر.')));
  const dr: Trap[] = reads ? [tr(H(a.DR, 4), x('DR takes a new word at T4: the operand.', 'يأخذ DR كلمة جديدة عند T4: المعامل.')), tr(H(b.AR, 4), x('That is the address. DR gets the word at that address.', 'هذا هو العنوان. يأخذ DR الكلمة الموجودة عند هذا العنوان.'))] : [];
  const ar: Trap[] = [tr(H(a.PC, 3), x('AR held PC only for the fetch. At T2 it took IR(0-11).', 'حمل AR قيمة PC للجلب فقط. عند T2 أخذ IR(0-11).'))]; if (ind) ar.push(tr(H(f, 3), x('I = 1, so at T3 AR takes the address that is stored there.', 'I = 1، لذلك يأخذ AR عند T3 العنوان المخزَّن هناك.')));
  return {
    AC: hex('AC', 'AC', show(b, 'AC'), b.AC === a.AC ? x(`${name} does not change AC. Copy the row above.`, `لا تغيّر ${name} قيمة AC. انقل قيمة الصف السابق.`) : x(`Look at what ${name} does to AC at its last pulse.`, `انظر إلى ما تفعله ${name} بالمسجل AC في آخر نبضة.`), ac),
    PC: hex('PC', 'PC', show(b, 'PC'), jump ? x('A jump puts the effective address in PC.', 'تضع القفزة العنوان الفعلي في PC.') : x('PC goes on by 1 at T1.', 'يزيد PC بواحد عند T1.'), pc),
    IR: hex('IR', 'IR', show(b, 'IR'), x('IR holds the word that was fetched. PC of the row above gives its address.', 'يحمل IR الكلمة التي جُلبت. يعطيك PC في الصف السابق عنوانها.'), ir),
    DR: hex('DR', 'DR', show(b, 'DR'), op === 6 && mem ? x('DR gets the operand at T4, and ISZ adds 1 to it at T5.', 'يأخذ DR المعامل عند T4، ثم تضيف ISZ إليه 1 عند T5.') : reads ? x('DR gets the operand at T4: the word at address AR.', 'يأخذ DR المعامل عند T4: الكلمة عند العنوان AR.') : x(`${name} does not load DR. Copy the row above.`, `لا تحمّل ${name} المسجل DR. انقل قيمة الصف السابق.`), dr),
    AR: hex('AR', 'AR', show(b, 'AR'), mem ? x('AR ends with the effective address.', 'ينتهي AR بالعنوان الفعلي.') : x('At T2 AR takes IR(0-11) in every instruction, also here.', 'يأخذ AR عند T2 القيمة IR(0-11) في كل تعليمة، وهنا أيضًا.'), ar),
    E: bin('E', 'E', show(b, 'E'), name === 'ADD' ? x('E takes the carry out of the addition.', 'يأخذ E الحمل الخارج من الجمع.') : b.E === a.E ? x(`${name} does not change E.`, `لا تغيّر ${name} قيمة E.`) : x(`${name} changes E.`, `تغيّر ${name} قيمة E.`)),
  };
}
