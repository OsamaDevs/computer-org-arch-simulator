import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { Rich, useI18n, type Key } from '../i18n';

type Row = [sym: string, en: string, ar: string, ex: string, sayEn: string, sayAr: string, to: string];
/** One page. The order goes from the arrow to a whole statement of the basic computer. */
export const SYMBOLS: { h: Key; l: Row[] }[] = [
  { h: 'sy.g1', l: [
    ['←', 'Gets. The value on the right is copied into the left side.', 'يأخذ. تُنسخ القيمة من اليمين إلى الطرف الأيسر.', 'R2 ← R1', 'R2 gets R1. R1 does not change.', 'R2 يأخذ R1. لا يتغير R1.', '/ch4/rtl'],
    [',', 'At the same clock edge.', 'عند حافة الساعة نفسها.', 'R2 ← R1, R1 ← R2', 'Both happen together, so this is a swap.', 'يحدث النقلان معًا، فهذا تبديل.', '/ch4/rtl'],
    [':', 'Only if. The part before it is the condition.', 'بشرط. الجزء الذي قبلها هو الشرط.', 'P: R2 ← R1', 'If P is 1, R2 gets R1.', 'إذا كان P = 1 فإن R2 يأخذ R1.', '/ch4/rtl'],
    ['M[AR]', 'The memory word whose address is in AR.', 'كلمة الذاكرة التي عنوانها في AR.', 'DR ← M[AR]', 'DR gets the word at address AR. This is a read.', 'DR يأخذ الكلمة عند العنوان AR. هذه قراءة.', '/ch4/memory-transfer'],
    ['+', 'Before the colon it means OR. After the arrow it means add.', 'قبل النقطتين معناها OR. وبعد السهم معناها الجمع.', 'x + yz: AR ← AR + BR', 'If x is 1, or y and z are both 1, AR gets the sum.', 'إذا كان x = 1، أو كان y و z معًا 1، فإن AR يأخذ المجموع.', '/ch4/logic'],
    ['IR(0–11)', 'Only bits 0 to 11 of the register.', 'البتات من 0 إلى 11 فقط من المسجل.', 'AR ← IR(0–11)', 'AR gets the address part of the instruction.', 'AR يأخذ جزء العنوان من التعليمة.', '/ch4/registers'],
    ["R'T0", 'R is 0 and T0 is 1. Letters side by side mean AND.', 'R = 0 و T0 = 1. الحروف المتجاورة معناها AND.', "R'T0: AR ← PC", 'First pulse of a normal instruction: AR gets PC.', 'النبضة الأولى في تعليمة عادية: AR يأخذ PC.', '/ch5/slow-motion'],
    ["D7'IT3", 'D7 is 0, I is 1 and T3 is 1: an indirect address in the fourth pulse.', 'D7 = 0 و I = 1 و T3 = 1: عنوان غير مباشر في النبضة الرابعة.', "D7'IT3: AR ← M[AR]", 'AR gets the real address from memory.', 'AR يأخذ العنوان الحقيقي من الذاكرة.', '/ch5/machine'],
    ['shl, shr', 'Shift one place left or right. 0 enters.', 'إزاحة خانة واحدة يسارًا أو يمينًا. يدخل 0.', 'R ← shl R', 'R moves one place to the left.', 'تتحرك بتات R خانة واحدة إلى اليسار.', '/ch4/shifts'],
    ['cil, cir', 'Circular shift left or right. Nothing is lost.', 'إزاحة دائرية يسارًا أو يمينًا. لا يضيع شيء.', 'R ← cir R', 'The right bit goes round and enters on the left.', 'يدور البت الأيمن ويدخل من اليسار.', '/ch4/shifts'],
  ] },
  { h: 'sy.g2', l: [
    ["'", 'NOT. The bit is flipped.', 'NOT. يُعكس البت.', "P'", 'P is 0.', 'P = 0.', '/ch1/gates'],
    ['∧', 'AND, bit by bit.', 'AND بتًا بتًا.', 'AC ← AC ∧ DR', 'A bit is 1 only if both bits are 1.', 'يكون البت 1 فقط إذا كان البتان 1.', '/ch4/logic'],
    ['∨', 'OR, bit by bit. There are no carries.', 'OR بتًا بتًا. لا يوجد حمل.', 'R1 ← R1 ∨ R2', 'A bit is 1 if at least one bit is 1.', 'يكون البت 1 إذا كان أحد البتين على الأقل 1.', '/ch4/logic'],
    ['⊕', 'XOR, bit by bit: 1 when the bits are different.', 'XOR بتًا بتًا: 1 عندما يختلف البتان.', 'B ⊕ 1', 'XOR with 1 flips the bit.', 'XOR مع 1 يعكس البت.', '/ch4/adder'],
  ] },
  { h: 'sy.g3', l: [
    ['$t0', 'A register. Names start with $.', 'مسجل. تبدأ أسماء المسجلات بالرمز $.', 'add $t0, $s1, $s2', '$t0 gets $s1 plus $s2.', '$t0 يأخذ $s1 زائد $s2.', '/ch6/registers'],
    ['8($s1)', 'The word 8 bytes after the address in $s1.', 'الكلمة التي تبعد 8 بايتات عن العنوان في $s1.', 'lw $t0, 8($s1)', '$t0 gets element 2, because 2 × 4 = 8.', '$t0 يأخذ العنصر 2 لأن 2 × 4 = 8.', '/ch6/load-store'],
    ['0x', 'The number after it is hex.', 'العدد الذي بعدها مكتوب بنظام Hex.', '0x10', 'Sixteen, not ten.', 'ستة عشر وليس عشرة.', '/ch3/bases'],
    ['EXIT:', 'A label: the name of a line.', 'علامة: اسم لسطر.', 'beq $t0, $zero, EXIT', 'If $t0 is 0, jump to the line EXIT.', 'إذا كان $t0 = 0 فاقفز إلى السطر EXIT.', '/ch7/decisions'],
    ['#', 'A comment. The computer skips it.', 'تعليق. يتجاهله الحاسوب.', '# i = i + 1', 'A note for the reader.', 'ملاحظة للقارئ.', '/ch6/examples'],
  ] },
];
export default function Symbols() {
  const { t, lang } = useI18n(); const p = <T,>(e: T, a: T) => (lang === 'ar' ? a : e);
  return <div className="wrap symcard"><h1>{t('sy.title')}</h1><p className="what" style={{ marginTop: 10 }}>{t('sy.what')}</p>
    <figure className="onest"><figcaption>{t('sy.one')}</figcaption><p dir="ltr" className="mono"><b className="c1">D7'IT3</b><b>:</b> <b className="c2">AR</b> <b>←</b> <b className="c3">M[AR]</b></p><p><Rich s={t('sy.one.d')} terms={false} /></p></figure>
    <table className="syms"><thead><tr><th scope="col">{t('sy.sym')}</th><th scope="col">{t('sy.mean')}</th><th scope="col">{t('sy.ex')}</th></tr></thead>
      <tbody>{SYMBOLS.map((g) => <Fragment key={g.h}><tr className="symg"><th colSpan={3} scope="colgroup">{t(g.h)}</th></tr>{g.l.map(([s, en, ar, ex, se, sa, to]) => <tr key={s}><th scope="row"><Link to={to}><bdi dir="ltr">{s}</bdi></Link></th><td><Rich s={p(en, ar)} terms={false} /></td><td><code dir="ltr">{ex}</code><span><Rich s={p(se, sa)} terms={false} /></span></td></tr>)}</Fragment>)}</tbody></table>
    <p className="noprint"><button type="button" className="btn" onClick={() => print()}>{t('sy.print')}</button></p></div>;
}
