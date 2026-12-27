/** One pulse of the basic computer in plain words: who talks, who listens, and why now. */
import { BUS, clock, disasm, newCpu, pulse, type Cpu, type Pulse } from './basic';
import { hex } from './bits';
import { x } from './sheets/make';
import type { Tx } from './sheets/types';

export type Who = 'PC' | 'AR' | 'IR' | 'DR' | 'AC' | 'M' | 'ALU' | '-';
export const WHO: Who[] = ['PC', 'AR', 'IR', 'DR', 'AC', 'M', 'ALU', '-'];
/** The part that gives its word in this pulse. When AC loads, the adder and logic circuit is the source, not the bus. */
export const talks = (p: Pulse): Who => (p.alu ? 'ALU' : p.bus ? (BUS[p.bus] as Who) : '-');
/** The part that takes the word. */
export const listens = (p: Pulse): Who => (p.write ? 'M' : ((Object.entries(p.lines).find(([, l]) => l === 'LD')?.[0] ?? '-') as Who));

export interface Job { id: string; word: number; mem: Record<number, number>; ac: number }
const AT = 0x010, D = 0x016;
/** Small instructions that use only PC, AR, IR, DR, AC and memory. */
export const JOBS: Job[] = [
  { id: 'ADD', word: 0x1016, mem: { [D]: 0x0005 }, ac: 0x0003 }, { id: 'ADDI', word: 0x9016, mem: { [D]: 0x0020, 0x020: 0x0007 }, ac: 0x0003 },
  { id: 'LDA', word: 0x2016, mem: { [D]: 0x0005 }, ac: 0x0003 }, { id: 'STA', word: 0x3016, mem: { [D]: 0x0005 }, ac: 0x0003 }, { id: 'BUN', word: 0x4016, mem: { [D]: 0x0005 }, ac: 0x0003 },
];
export const startOf = (j: Job): Cpu => newCpu({ PC: AT, AC: j.ac }, { [AT]: j.word, ...j.mem });
export const jobName = (j: Job) => disasm(j.word);
/** Every pulse of the instruction with the state before and after it. */
export function pulsesOf(j: Job): { a: Cpu; b: Cpu; p: Pulse }[] { const o: { a: Cpu; b: Cpu; p: Pulse }[] = []; let c = startOf(j); do { const p = pulse(c)!, b = clock(c); o.push({ a: c, b, p }); c = b; } while (c.SC); return o; }

const A = (v: number) => hex(v, 3), W = (v: number) => hex(v, 4);
/** Why this happens now, in one to three short sentences. */
export function why(a: Cpu, b: Cpu, p: Pulse): Tx[] {
  switch (p.box) {
    case 'fetch0': return [x(`PC knows where the next instruction is: ${A(a.PC)}.`, `يعرف PC مكان التعليمة التالية: ${A(a.PC)}.`), x('Memory listens only to AR for its address. So the address must be copied into AR first.', 'تأخذ الذاكرة عنوانها من AR فقط. لذلك يجب نسخ العنوان إلى AR أولًا.')];
    case 'fetch1': return [x(`AR points to the instruction, so memory can send it. IR keeps it: ${W(b.IR)}.`, `يشير AR إلى التعليمة، فتستطيع الذاكرة إرسالها. يحفظها IR: ${W(b.IR)}.`), x(`In the same pulse PC counts up to ${A(b.PC)}, so it already points to the next instruction.`, `في النبضة نفسها يزيد PC إلى ${A(b.PC)}، فيشير من الآن إلى التعليمة التالية.`)];
    case 'decode': return [x(`The last 12 bits of IR are an address: ${A(b.AR)}. Memory will need it, so AR takes it.`, `آخر 12 بت من IR عنوان: ${A(b.AR)}. ستحتاجه الذاكرة، لذلك يأخذه AR.`), x(`The control unit reads the opcode in the same pulse. Now it knows that this is ${disasm(a.IR).split(' ')[0]}.`, `تقرأ وحدة التحكم رمز العملية (opcode) في النبضة نفسها. الآن تعرف أن هذه ${disasm(a.IR).split(' ')[0]}.`)];
    case 'dir': return [x('This pulse exists only for indirect addressing.', 'توجد هذه النبضة للعنونة غير المباشرة فقط.'), x(`Here I = 0, so AR already holds the right address ${A(a.AR)}. Nothing happens.`, `هنا I = 0، إذن يحمل AR العنوان الصحيح ${A(a.AR)} من قبل. لا يحدث شيء.`)];
    case 'ind': return [x(`I = 1, so ${A(a.AR)} is not the place of the number. It is the place of another address.`, `I = 1، إذن ${A(a.AR)} ليس مكان العدد. هو مكان عنوان آخر.`), x(`Memory gives that address, and AR takes it: ${A(b.AR)}.`, `تعطي الذاكرة ذلك العنوان، فيأخذه AR: ${A(b.AR)}.`)];
    default: break;
  }
  if (p.alu === 'ADD') return [x('The adder already sees AC and DR, so the bus can stay quiet.', 'يرى الجامع كلًا من AC و DR من قبل، لذلك يبقى الناقل ساكنًا.'), x(`AC takes the sum: ${W(a.AC)} + ${W(a.DR)} = ${W(b.AC)}. The instruction is finished.`, `يأخذ AC المجموع: ${W(a.AC)} + ${W(a.DR)} = ${W(b.AC)}. انتهت التعليمة.`)];
  if (p.alu) return [x('AC never listens to the bus. It takes its word from the adder and logic circuit.', 'لا يستمع AC إلى الناقل أبدًا. يأخذ كلمته من دائرة الجمع والمنطق.'), x(`That circuit lets DR pass through, so AC = ${W(b.AC)}. The instruction is finished.`, `تمرر هذه الدائرة DR كما هو، فيصبح AC = ${W(b.AC)}. انتهت التعليمة.`)];
  if (p.read) return [x('Memory has no wire to the adder. So the number must go to DR first.', 'لا يوجد سلك من الذاكرة إلى الجامع. لذلك يجب أن يذهب العدد إلى DR أولًا.'), x(`AR holds ${A(a.AR)}, so memory sends the word ${W(b.DR)}.`, `يحمل AR العنوان ${A(a.AR)}، فترسل الذاكرة الكلمة ${W(b.DR)}.`)];
  if (p.write) return [x(`STA means store. The word to save is in AC, and AR holds the place: ${A(a.AR)}.`, `STA تعني خزّن. الكلمة المطلوب حفظها في AC، ويحمل AR المكان: ${A(a.AR)}.`), x(`Memory takes ${W(a.AC)}. No adder is needed, so one pulse is enough.`, `تأخذ الذاكرة ${W(a.AC)}. لا حاجة إلى الجامع، فتكفي نبضة واحدة.`)];
  return [x('BUN means: go to another place in the program.', 'BUN تعني: اذهب إلى مكان آخر في البرنامج.'), x(`The new place is in AR. PC takes it, so the next instruction comes from ${A(b.PC)}.`, `المكان الجديد في AR. يأخذه PC، فتأتي التعليمة التالية من ${A(b.PC)}.`)];
}
/** What to say about a wrong tap. Never only "wrong": it points to the wire or the reason that was missed. */
export function talkHint(p: Pulse, got: Who): Tx {
  if (got !== '-' && got === listens(p)) return x('This part takes the word in this pulse. Which part gives it?', 'هذا الجزء يأخذ الكلمة في هذه النبضة. أي جزء يعطيها؟');
  switch (p.box) {
    case 'fetch0': return x('We need the address of the next instruction. Which register holds it?', 'نحتاج إلى عنوان التعليمة التالية. أي مسجل يحمله؟');
    case 'fetch1': return got === 'AR' ? x('AR only tells memory which word we want. Who holds that word?', 'يخبر AR الذاكرة أي كلمة نريد فقط. من يحمل هذه الكلمة؟') : x('We need the instruction itself. It is still in the same place as the numbers.', 'نحتاج إلى التعليمة نفسها. ما زالت في المكان نفسه الذي توجد فيه الأعداد.');
    case 'decode': return x('We need the address part of the instruction. Which register holds the instruction now?', 'نحتاج إلى جزء العنوان من التعليمة. أي مسجل يحمل التعليمة الآن؟');
    case 'dir': return x('Look at bit I. It is 0, so AR is already right. Does any word have to move?', 'انظر إلى البت I. قيمته 0، إذن AR صحيح من قبل. هل يجب أن تتحرك أي كلمة؟');
    case 'ind': return x('I = 1, so the real address must be read. Where is it stored?', 'I = 1، إذن يجب قراءة العنوان الحقيقي. أين هو مخزَّن؟');
    default: break;
  }
  if (p.alu) return got === 'DR' ? x('Close. DR has no direct way into AC. Its word passes through one more part.', 'اقتربت. لا يوجد طريق مباشر من DR إلى AC. تمر كلمته عبر جزء آخر.') : x('AC gets its word from only one part, and that part is not the bus.', 'يأخذ AC كلمته من جزء واحد فقط، وهذا الجزء ليس الناقل.');
  if (p.read) return got === 'AR' ? x('AR only tells memory which word we want. Who holds that word?', 'يخبر AR الذاكرة أي كلمة نريد فقط. من يحمل هذه الكلمة؟') : x('We need the number now. Where is it stored?', 'نحتاج إلى العدد الآن. أين هو مخزَّن؟');
  if (p.write) return x('STA saves a result. Which register holds results?', 'تحفظ STA نتيجة. أي مسجل يحمل النتائج؟');
  return x('BUN needs the new address. T2 already put it in a register.', 'تحتاج BUN إلى العنوان الجديد. وضعته النبضة T2 في مسجل من قبل.');
}
export function listenHint(p: Pulse, got: Who): Tx {
  if (got !== '-' && got === talks(p)) return x('This part gives the word in this pulse. Which part takes it?', 'هذا الجزء يعطي الكلمة في هذه النبضة. أي جزء يأخذها؟');
  switch (p.box) {
    case 'fetch0': case 'decode': case 'ind': return got === 'M' ? x('Memory needs this address, but it looks only at one register. Which one?', 'تحتاج الذاكرة إلى هذا العنوان، لكنها تنظر إلى مسجل واحد فقط. أيها؟') : x('The word is an address. Which register tells memory the address?', 'هذه الكلمة عنوان. أي مسجل يخبر الذاكرة بالعنوان؟');
    case 'fetch1': return x('The word is an instruction. Which register keeps the instruction?', 'هذه الكلمة تعليمة. أي مسجل يحفظ التعليمة؟');
    case 'dir': return x('No word moves in this pulse, so no register needs to load.', 'لا تتحرك أي كلمة في هذه النبضة، فلا يحتاج أي مسجل إلى التحميل.');
    default: break;
  }
  if (p.alu) return x('The adder and logic circuit has one way out. Which register is there?', 'لدائرة الجمع والمنطق مخرج واحد. أي مسجل يوجد عنده؟');
  if (p.read) return got === 'AC' || got === 'ALU' ? x('Memory has no wire to the adder or to AC. Where does the number wait?', 'لا يوجد سلك من الذاكرة إلى الجامع أو إلى AC. أين ينتظر العدد؟') : x('The word is a number from memory. Which register keeps data?', 'هذه الكلمة عدد من الذاكرة. أي مسجل يحفظ البيانات؟');
  if (p.write) return x('STA means store. Where are words stored?', 'STA تعني خزّن. أين تُخزَّن الكلمات؟');
  return x('The program must continue at the new address. Which register decides the next instruction?', 'يجب أن يكمل البرنامج من العنوان الجديد. أي مسجل يحدد التعليمة التالية؟');
}
/** A control function read aloud: R'T0 gives "R = 0, T0 = 1". */
export function conds(ctl: string): string {
  if (ctl.includes('(')) return ''; const l = [...ctl.matchAll(/([A-Z]\d*|r|p)('?)/g)].map(([, n, q]) => (n === 'r' ? "D7I'T3 = 1" : n === 'p' ? 'D7IT3 = 1' : `${n} = ${q ? 0 : 1}`)); return l.join(', ');
}
