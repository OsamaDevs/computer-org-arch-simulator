/** Control logic as a method: find the rows, copy the control functions, OR them, factor, draw. */
import { DESIGNS, TABLE } from './control';
import { x } from './sheets/make';
import type { Tx } from './sheets/types';

/** The designs that are found by scanning Table 5-6. The bus encoder is a different kind of circuit. */
export const SCAN = ['ar', 'read', 'write', 'ien', 'x1', 'ac'] as const;
export type ScanId = (typeof SCAN)[number];
export const isScan = (id: string): id is ScanId => (SCAN as readonly string[]).includes(id);
/** What to look for in a row, as code. */
export const MARK: Record<ScanId, string> = { ar: 'AR ←', read: '← M[AR]', write: 'M[AR] ←', ien: 'IEN ←', x1: 'PC ← AR', ac: 'AC ←' };
export const rowsOf = (id: string): number[] => { const d = DESIGNS.find((q) => q.id === id)!; return TABLE.map((r, i) => (d.find.test(r.micro) ? i : -1)).filter((i) => i >= 0); };
/** Which wire a row needs. A register has three: LD takes a word, INR adds 1, CLR makes it 0. */
export function lineOf(id: ScanId, row: number): string {
  const m = TABLE[row].micro; if (id === 'read') return 'READ'; if (id === 'write') return 'WRITE'; if (id === 'x1') return 'x1'; if (id === 'ien') return /IEN ← 1/.test(m) ? 'J' : 'K';
  const R = id === 'ar' ? 'AR' : 'AC'; return new RegExp(`(^|, )${R} ← 0`).test(m) ? `CLR(${R})` : new RegExp(`(^|, )${R} ← ${R} \\+ 1`).test(m) ? `INR(${R})` : `LD(${R})`;
}
/** Step 3: one sum for each wire, with the control functions exactly as they stand in the table. */
export function sums(id: ScanId): { out: string; terms: string[] }[] {
  const o: { out: string; terms: string[] }[] = []; for (const i of rowsOf(id)) { const out = lineOf(id, i); const s = o.find((q) => q.out === out); if (s) s.terms.push(TABLE[i].ctl); else o.push({ out, terms: [TABLE[i].ctl] }); }
  const rank = (s: string) => ['LD', 'CLR', 'INR'].indexOf(s.slice(0, s.indexOf('('))); return id === 'ar' || id === 'ac' ? o.sort((a, b) => rank(a.out) - rank(b.out)) : o;
}
/** Judges the ticked rows and explains one mistake at a time. */
export function judgeRows(id: ScanId, got: number[]): { ok: boolean; say: Tx | null; extra?: number; missing: number } {
  const need = rowsOf(id), extra = got.find((i) => !need.includes(i)), missing = need.filter((i) => !got.includes(i)).length;
  if (extra !== undefined) return { ok: false, say: whyNot(id, extra), extra, missing };
  if (missing) return { ok: false, say: x(`Rows still missing: ${missing}. Look for ${MARK[id]} in every row, down to the last one.`, `الصفوف الناقصة: ${missing}. ابحث عن ${MARK[id]} في كل صف حتى آخر الجدول.`), missing };
  return { ok: true, say: null, missing: 0 };
}
function whyNot(id: ScanId, i: number): Tx {
  const { ctl, micro } = TABLE[i]; const wr = /M\[AR\] ←/.test(micro), rd = /← M\[AR\]/.test(micro);
  if (id === 'read') return wr ? x(`${ctl} writes to memory: M[AR] is on the left of the arrow. READ needs it on the right.`, `${ctl} يكتب في الذاكرة: M[AR] على يسار السهم. تحتاج READ إليها على يمينه.`) : x(`${ctl} does not use memory at all.`, `${ctl} لا يستخدم الذاكرة إطلاقًا.`);
  if (id === 'write') return rd ? x(`${ctl} reads memory: M[AR] is on the right of the arrow. WRITE needs it on the left.`, `${ctl} يقرأ من الذاكرة: M[AR] على يمين السهم. تحتاج WRITE إليها على يساره.`) : x(`${ctl} does not use memory at all.`, `${ctl} لا يستخدم الذاكرة إطلاقًا.`);
  if (id === 'x1') return /PC ←/.test(micro) ? x(`${ctl} changes PC, but the new value does not come from AR.`, `${ctl} يغيّر PC، لكن القيمة الجديدة لا تأتي من AR.`) : /\bAR\b/.test(micro) ? x(`${ctl} uses AR, but it does not send AR over the bus to PC.`, `${ctl} يستخدم AR، لكنه لا يرسله عبر الناقل إلى PC.`) : x(`${ctl} does not send AR to PC.`, `${ctl} لا يرسل AR إلى PC.`);
  const R = id === 'ar' ? 'AR' : id === 'ac' ? 'AC' : 'IEN'; const only = new RegExp(`\\b${R}\\b`).test(micro.replace(/M\[AR\]/g, id === 'ar' ? 'AR' : 'M'));
  return only ? x(`${ctl} only reads ${R}. A row counts when ${R} is on the left of the arrow.`, `${ctl} يقرأ ${R} فقط. يُحسب الصف عندما يكون ${R} على يسار السهم.`) : x(`${ctl} does not change ${R}.`, `${ctl} لا يغيّر ${R}.`);
}
/** Step 4: what can be taken out of a bracket, or why the terms stay apart. */
export const FACTOR: Record<ScanId, Tx> = {
  read: x('T4 stands in four terms. Take it out: (D0 + D1 + D2 + D6)T4. One AND gate now does the work of four.', 'توجد T4 في أربعة حدود. أخرجها من القوس: (D0 + D1 + D2 + D6)T4. تؤدي بوابة AND واحدة الآن عمل أربع بوابات.'),
  write: x('T4 stands in two terms. Take it out: (D3 + D5)T4. That saves one AND gate.', 'توجد T4 في حدين. أخرجها من القوس: (D3 + D5)T4. هذا يوفر بوابة AND واحدة.'),
  ar: x("R' stands in two terms and could go out of a bracket. The slides keep the terms apart, so we do the same.", "توجد R' في حدين ويمكن إخراجها من القوس. تترك الشرائح الحدود منفصلة، لذلك نفعل مثلها."),
  ac: x('T5 stands in three terms. The slides keep them apart, because each AND gate also picks the operation of the adder and logic circuit.', 'توجد T5 في ثلاثة حدود. تتركها الشرائح منفصلة، لأن كل بوابة AND تختار أيضًا عملية دائرة الجمع والمنطق.'),
  ien: x('The terms share no signal, so there is nothing to take out.', 'لا تشترك الحدود في أي إشارة، فلا يوجد ما نخرجه من القوس.'), x1: x('The terms share no signal, so there is nothing to take out.', 'لا تشترك الحدود في أي إشارة، فلا يوجد ما نخرجه من القوس.'),
};
