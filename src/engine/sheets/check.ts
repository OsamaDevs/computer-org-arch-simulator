/** Judges an answer and names the likely mistake. Programs are judged in mipsCheck.ts, because they have to run. */
import { applyControls, BUS, grade, newCpu, type Controls, type Cpu, type Reg } from '../basic';
import { DESIGNS, exclusive } from '../control';
import { isScan, judgeRows, rowsOf } from '../method';
import { evalNet } from '../net';
import { judgeWires } from '../wiring';
import { evalAst, LogicError, parse, table, varsOf, type Ast } from '../logic';
import { REG } from '../mips/isa';
import type { Bit } from '../bits';
import { isCell, isTx, x } from './make';
import type { Answer, Cell, Goal, Grid, PoolItem, Report, Say, Tx, Work } from './types';

/* ---- cells ---- */
const tidy = (s: string) => s.replace(/[’′`]/g, "'").replace(/[−–]/g, '-').trim();
const regName = (r: string) => { const m = /^\$(\d{1,2})$/.exec(r); return m && +m[1] < 32 ? REG[+m[1]] : r === '$0' ? '$zero' : r; };
/** One spelling for an instruction of either computer: register numbers become names, numbers become decimal, "ADD 32E I" becomes "add i 32e". */
export function sameAsm(s: string): string {
  const t = tidy(s).toLowerCase().replace(/[(),]/g, ' ').split(/\s+/).filter(Boolean);
  if (t.some((w) => w.startsWith('$'))) return t.map((w, i) => (w.startsWith('$') ? regName(w) : i && /^-?(0x[\da-f]+|\d+)$/.test(w) ? String(Number(w.replace('-', '')) * (w.startsWith('-') ? -1 : 1)) : w)).join(' ');
  const at = t.lastIndexOf('i'); if (at > 0) { t.splice(at, 1); t.splice(1, 0, 'i'); } return t.map((w, i) => (i && /^[\da-f]{1,3}$/.test(w) ? w.padStart(3, '0') : w)).join(' ');
}
const BAD: Record<string, Tx> = {
  bin: x('Use only 0 and 1 in this box.', 'استخدم 0 و 1 فقط في هذه الخانة.'), hex: x('Use hex digits here: 0 to 9 and A to F.', 'استخدم هنا أرقام hex: من 0 إلى 9 ومن A إلى F.'), dec: x('Write a decimal number here.', 'اكتب هنا عددًا عشريًا.'),
};
const value = (c: Cell, s: string): string | null => {
  const v = tidy(s).replace(/\s+/g, ''); if (c.as === 'bin') { const b = v.replace(/^0b/i, ''); return /^[01]+$/.test(b) ? b : null; }
  if (c.as === 'hex') { const h = v.replace(/^0x/i, '').toUpperCase(); return /^[0-9A-F]+$/.test(h) ? h.replace(/^0+(?=.)/, '').padStart(c.size ?? 1, '0') : null; }
  if (c.as === 'dec') return /^[+-]?\d+$/.test(v) ? String(Number(v)) : null; if (c.as === 'asm') return sameAsm(s); return tidy(s);
};
const size = (a: Ast): number => (a.t === 'var' ? 1 : a.t === 'not' ? size(a.a) : a.t === 'const' ? 1 : a.a.reduce((n, z) => n + size(z), a.t === 'or' ? a.a.length - 1 : 0));
/** A simplified expression: the first cell with another value is named, and a right answer that is too long gets its own message. */
function judgeSop(c: Cell, s: string): Tx | null {
  const vars = c.vars!, bad = x(`Use only the letters ${vars.join(', ')}. Write + for OR and ' for NOT.`, `استخدم الحروف ${vars.join(', ')} فقط. اكتب + بمعنى OR و ' بمعنى NOT.`); let a: Ast; try { a = parse(tidy(s).replace(/^F\s*=/i, '')); } catch { return bad; } if (varsOf(a).some((v) => !vars.includes(v))) return bad;
  const w = parse(c.want), f = table(w, vars), g = table(a, vars), m = f.findIndex((v, i) => v !== g[i]);
  if (m >= 0) return x(`Cell ${m} must be ${f[m]}, but your expression gives ${g[m]} there.`, `يجب أن تكون الخلية ${m} مساوية ${f[m]}، لكن تعبيرك يعطي ${g[m]} هناك.`);
  return size(a) > size(w) ? x('The value is right in every cell, but it can be shorter. Look for a bigger group.', 'القيمة صحيحة في كل خلية، لكن يمكن أن يكون التعبير أقصر. ابحث عن مجموعة أكبر.') : null;
}
/** Null when the cell is right, otherwise what to say. */
export function judge(c: Cell, s: string): Tx | null {
  if (c.as === 'sop') return judgeSop(c, s);
  const v = value(c, s); if (v === null) return BAD[c.as]; const want = c.as === 'asm' ? sameAsm(c.want) : c.want; if (v === want) return null;
  if (c.as === 'term' && (c.also?.test(v) || v.toLowerCase() === c.want.toLowerCase())) return null;
  if (c.as === 'bin' && v.length !== want.length && parseInt(v, 2) === parseInt(want, 2)) return x(`The value is right. This field has ${want.length} bits, so write all ${want.length} of them.`, `القيمة صحيحة. لهذا الحقل ${want.length} بتات، فاكتبها كلها.`);
  const hit = c.traps?.find(([t]) => (c.as === 'asm' ? sameAsm(t) === v : t === v)); return hit ? hit[1] : c.no;
}
export const cellsOf = (g: Grid): Cell[] => g.rows.flat().filter(isCell);
function checkGrid(g: Grid, a: Answer): Report {
  const all = cellsOf(g), done = all.filter((c) => a[c.k]?.trim()); if (!done.length) return EMPTY;
  const cells: Record<string, boolean> = {}; const say: Say[] = [], told = new Set<string>(); for (const c of done) { const w = judge(c, a[c.k]); cells[c.k] = !w; if (w && say.length < 3 && !told.has(w[0])) { told.add(w[0]); const [e, r] = isTx(c.name) ? c.name : [c.name, c.name]; say.push(all.length > 1 ? [`${e}: ${w[0]}`, `${r}: ${w[1]}`] : w); } }
  const left = all.length - done.length; if (left && !say.length) say.push(left === 1 ? x('Right so far. One box is still empty.', 'صحيح حتى الآن. بقيت خانة واحدة فارغة.') : x(`Right so far. Empty boxes: ${left}.`, `صحيح حتى الآن. الخانات الفارغة: ${left}.`));
  return { ok: !left && !say.length, cells, say };
}
const EMPTY: Report = { ok: false, empty: true, say: [x('Fill in at least one box first.', 'املأ خانة واحدة على الأقل أولًا.')] };

/* ---- register transfer statements ---- */
export interface Op { d: string; s: string }
const squash = (s: string) => tidy(s).replace(/<-+|<=|:=|⟵|⇐/g, '←').replace(/\s+/g, '');
const parts = (s: string) => { const o: string[] = []; let d = 0, w = ''; for (const c of s) { if ('[('.includes(c)) d++; if ('])'.includes(c)) d--; if (c === ',' && !d) { o.push(w); w = ''; } else w += c; } o.push(w); return o.filter(Boolean); };
/** "a + b" and "b + a" are the same source. */
const src = (s: string) => { const u = s.toUpperCase().replace(/[∧&^·]/g, '∧'); for (const k of ['+', '∧']) if (u.includes(k)) return u.split(k).sort().join(k); return u; };
export function readOps(s: string): Op[] | null { const l = parts(squash(s)).map((p) => p.split('←')); return l.length && l.every((p) => p.length === 2 && p[0] && p[1]) ? l.map(([d, q]) => ({ d: d.toUpperCase(), s: src(q) })) : null; }
const ARROW = x('Write a transfer with an arrow, such as R2 ← R1. You may type <- for the arrow.', 'اكتب النقل بسهم، مثل R2 ← R1. يمكنك كتابة <- بدل السهم.');
/** Truth table of two single-letter variables. */
const truth = (a: Ast, vars: [string, string]) => [0, 1, 2, 3].map((m) => evalAst(a, { [vars[0]]: (m >> 1) as Bit, [vars[1]]: (m & 1) as Bit }));
/** Two statements for "if P then A else if Q then B". */
function checkCond(w: Extract<Work, { t: 'cond' }>, a: Answer): Report {
  const lines = [a.s1 ?? '', a.s2 ?? '']; if (!lines.some((l) => l.trim())) return EMPTY; const [P, Q] = w.vars; const cells: Record<string, boolean> = {}; const say: Say[] = [];
  const wants = w.ops.map((o, i) => ({ op: readOps(o)![0], row: i ? [0, 1, 0, 0] : [0, 0, 1, 1] }));
  lines.forEach((l, i) => {
    const k = `s${i + 1}`; if (!l.trim()) return; const q = squash(l), at = q.indexOf(':'); cells[k] = false; const bad = (t: Tx) => { say.push(t); };
    if (at < 0) return bad(x('Each statement needs its condition and a colon in front, such as P: R1 ← R2.', 'تحتاج كل عبارة إلى شرطها ثم نقطتين في أولها، مثل P: R1 ← R2.'));
    const ops = readOps(q.slice(at + 1)); if (!ops || ops.length !== 1) return bad(ARROW); const op = ops[0];
    if (wants.some((z) => z.op.d === op.s && z.op.s === op.d)) return bad(x(`The arrow points to the register that changes. ${op.s} must be on its left.`, `يشير السهم إلى المسجل الذي يتغير. يجب أن يكون ${op.s} على يساره.`));
    const z = wants.find((v) => v.op.d === op.d && v.op.s === op.s); if (!z) return bad(x(`${op.d} ← ${op.s} is not one of the two transfers in the question.`, `${op.d} ← ${op.s} ليس أحد النقلين في السؤال.`));
    let ast: Ast; try { ast = parse(q.slice(0, at).toUpperCase().replace(/[∧&]/g, '·')); } catch (e) { if (e instanceof LogicError) return bad(x(`The condition before the colon must be built from ${P} and ${Q}.`, `يجب أن يُبنى الشرط قبل النقطتين من ${P} و ${Q}.`)); throw e; }
    const got = truth(ast, w.vars), m = got.findIndex((v, j) => v !== z.row[j]); if (m < 0) { cells[k] = true; return; } const p = m >> 1, r = m & 1;
    if (z.row[1] && got[3] && got[1]) return bad(x(`With ${P} = 1 and ${Q} = 1 both statements run together. "Else" means ${P} is 0, so write ${P}'${Q}.`, `عندما ${P} = 1 و ${Q} = 1 تُنفَّذ العبارتان معًا. كلمة else تعني أن ${P} = 0، فاكتب ${P}'${Q}.`));
    bad(got[m] ? x(`With ${P} = ${p} and ${Q} = ${r} your condition is 1, but ${op.d} ← ${op.s} must not run then.`, `عندما ${P} = ${p} و ${Q} = ${r} يكون شرطك 1، لكن ${op.d} ← ${op.s} يجب ألا يُنفَّذ.`) : x(`With ${P} = ${p} and ${Q} = ${r} your condition is 0, but ${op.d} ← ${op.s} must run then.`, `عندما ${P} = ${p} و ${Q} = ${r} يكون شرطك 0، لكن ${op.d} ← ${op.s} يجب أن يُنفَّذ.`));
  });
  const good = Object.values(cells).filter(Boolean).length;
  if (!say.length && good < 2) say.push(x('This statement is right. Write the second one too.', 'هذه العبارة صحيحة. اكتب الثانية أيضًا.')); else if (good === 2 && squash(lines[0]) === squash(lines[1])) { cells.s2 = false; say.push(x('You wrote the same statement twice.', 'كتبت العبارة نفسها مرتين.')); }
  return { ok: !say.length, cells, say };
}
/** The register transfer that a set of control signals performs. */
export function transferText(c: Controls): string {
  const s = c.bus === 7 ? 'M[AR]' : BUS[c.bus]; const l = c.ld.map((r) => (r === 'AC' ? `AC ← ${({ ADD: 'AC + DR', AND: 'AC ∧ DR', DR: 'DR' } as Record<string, string>)[c.alu ?? 'DR']}` : `${r} ← ${s}`)); if (c.write) l.push(`M[AR] ← ${s}`); return l.join(', ');
}
function checkTransfer(want: Controls, a: Answer): Report {
  if (!a.s?.trim()) return EMPTY; const got = readOps(a.s.includes(':') ? a.s.slice(a.s.indexOf(':') + 1) : a.s); if (!got) return { ok: false, cells: { s: false }, say: [ARROW] };
  const need = readOps(transferText(want))!; const bus = want.bus === 7 ? 'M[AR]' : BUS[want.bus]; const code = want.bus.toString(2).padStart(3, '0'); const say: Say[] = [];
  for (const g of got) {
    const n = need.find((q) => q.d === g.d); if (n && n.s === g.s) continue;
    if (!n && need.some((q) => q.s === g.d)) say.push(x(`The arrow points to the place that changes. ${g.d} is only read here.`, `يشير السهم إلى المكان الذي يتغير. هنا تُقرأ ${g.d} فقط.`));
    else if (!n) say.push(g.d === 'M[AR]' ? x('Write is off, so memory does not change.', 'إشارة Write مطفأة، لذلك لا تتغير الذاكرة.') : x(`LD of ${g.d} is off, so ${g.d} keeps its value.`, `إشارة LD للمسجل ${g.d} مطفأة، لذلك يبقى ${g.d} كما هو.`));
    else if (g.d === 'AC') say.push(x(`AC loads from the adder and logic circuit. Its operation is ${want.alu}, so AC gets ${n.s}.`, `يُحمَّل AC من دائرة الجمع والمنطق. عمليتها ${want.alu}، لذلك يأخذ AC القيمة ${n.s}.`));
    else say.push(g.s === 'M[PC]' ? x('Memory takes its address only from AR. Write M[AR].', 'تأخذ الذاكرة عنوانها من AR فقط. اكتب M[AR].') : x(`Select code ${code} puts ${bus} on the bus, so the source is ${bus}.`, `رمز الاختيار ${code} يضع ${bus} على الناقل، فالمصدر هو ${bus}.`));
  }
  const miss = need.filter((q) => !got.some((g) => g.d === q.d)); if (!say.length && miss.length) say.push(miss[0].d === 'M[AR]' ? x('Write is also on. The same bus value goes into memory too.', 'إشارة Write مضاءة أيضًا. تدخل قيمة الناقل نفسها إلى الذاكرة كذلك.') : x(`LD of ${miss[0].d} is also on. One pulse can fill two places.`, `إشارة LD للمسجل ${miss[0].d} مضاءة أيضًا. تستطيع نبضة واحدة ملء مكانين.`));
  return { ok: !say.length, cells: { s: !say.length }, say: say.slice(0, 2) };
}
export const readSignals = (a: Answer): Controls => ({ bus: a.bus ? parseInt(a.bus, 2) : 0, ld: (a.ld ? a.ld.split(',') : []) as Reg[], read: a.mem === 'read', write: a.mem === 'write', alu: (a.alu || null) as Controls['alu'] });
function checkSignals(want: Controls, a: Answer): Report {
  if (!a.bus && !a.ld && !a.mem && !a.alu) return { ...EMPTY, say: [x('Choose at least one signal first.', 'اختر إشارة واحدة على الأقل أولًا.')] };
  const f = grade(want, readSignals(a)); return { ok: !f.length, say: f.slice(0, 3).map((q) => ({ k: `c5.train.f.${q}` })) };
}

/* ---- order of pulses ---- */
const START: Cpu[] = [newCpu({ PC: 0x030, AR: 0x120, DR: 0x0009, AC: 0x0005, IR: 0x2120, TR: 0x0014 }, { 0x030: 0x1111, 0x120: 0x00ab }), newCpu({ PC: 0x0a1, AR: 0x0b2, DR: 0x1236, AC: 0x0f0f, IR: 0x7001, TR: 0x3333 }, { 0x0a1: 0x5abc, 0x0b2: 0x0777 })];
const goalValue = (c: Cpu, op: Goal['op']) => (op === 'M[PC]' ? c.M[c.PC] : op === 'AC + TR' ? c.AC + c.TR : op === 'AC ∧ TR' ? c.AC & c.TR : op === 'DR + AC' ? c.DR + c.AC : c.DR & c.AC) & 0xffff;
export const runOrder = (seq: PoolItem[], c: Cpu) => seq.reduce((s, p) => (p.ctl ? applyControls(s, p.ctl) : s), c);
function checkOrder(w: Extract<Work, { t: 'order' }>, a: Answer): Report {
  const seq = (a.seq ? a.seq.split(',') : []).map((i) => w.pool[+i]).filter(Boolean); if (!seq.length) return { ...EMPTY, say: [x('Choose at least one pulse first.', 'اختر نبضة واحدة على الأقل أولًا.')] };
  const bad = seq.find((p) => p.bad); if (bad) return { ok: false, say: [bad.bad!] }; const { reg, what, keep, op } = w.goal;
  const c = START[0], n = runOrder(seq, c); const h = (v: number) => v.toString(16).toUpperCase().padStart(4, '0');
  if (START.every((s) => { const r = runOrder(seq, s); return r[reg] === goalValue(s, op) && keep.every((k) => r[k] === s[k]); })) return { ok: true, say: [] };
  if (n[reg] !== goalValue(c, op)) {
    const again = seq.length > 1 && START.every((s) => runOrder([...seq].reverse(), s)[reg] === goalValue(s, op));
    return { ok: false, say: [again ? x('These are the right pulses in the wrong order. Ask what each pulse needs before it can start.', 'هذه هي النبضات الصحيحة لكن بترتيب خاطئ. اسأل: ماذا تحتاج كل نبضة قبل أن تبدأ؟') : x(`Try it with numbers: ${reg} ends as ${h(n[reg])}. It should end as ${what} = ${h(goalValue(c, op))}.`, `جرّبها بالأرقام: ينتهي ${reg} بالقيمة ${h(n[reg])}. المطلوب ${what} = ${h(goalValue(c, op))}.`)] };
  }
  const lost = keep.find((k) => n[k] !== c[k])!; return { ok: false, say: [x(`${reg} is right, but ${lost} has changed. It must keep its old value, so one more pulse is needed.`, `${reg} صحيح، لكن ${lost} تغيّر. يجب أن يحتفظ بقيمته القديمة، لذلك تلزم نبضة أخرى.`)] };
}

/* ---- rows of the control table and the Boolean expression ---- */
export const wantRows = rowsOf;
/** Reads names such as RT1 or D7'IT3 by giving each signal a letter of its own. */
export function readSum(s: string, names: string[]): Ast | null {
  const t = tidy(s).toUpperCase().replace(/^\s*[A-Z]+\s*=/, '').replace(/[∧&]/g, '·').replace(/∨/g, '+'); const sorted = [...names].sort((a, b) => b.length - a.length); let o = '';
  for (let i = 0; i < t.length;) { const n = sorted.find((q) => t.startsWith(q.toUpperCase(), i)); if (n) { o += String.fromCharCode(97 + names.indexOf(n)); i += n.length; } else if (/[A-Z0-9]/.test(t[i])) return null; else o += t[i++]; }
  try { return parse(o); } catch { return null; }
}
function checkRows(w: Extract<Work, { t: 'rows' }>, a: Answer): Report {
  const got = (a.rows ? a.rows.split(',') : []).filter(Boolean).map(Number); if (!got.length && !a.eq?.trim()) return { ...EMPTY, say: [x('Tick at least one row first.', 'حدد صفًا واحدًا على الأقل أولًا.')] }; const d = DESIGNS.find((q) => q.id === w.id)!; const say: Say[] = [];
  const fault = isScan(w.id) ? judgeRows(w.id, got).say : null; if (fault) say.push(fault);
  const cells: Record<string, boolean> = { rows: !say.length }; if (say.length) return { ok: false, cells, say };
  if (!a.eq?.trim()) return { ok: false, cells, say: [x(`The rows are right. Now join their conditions with + and write ${w.out}.`, `الصفوف صحيحة. اربط الآن شروطها بعلامة + واكتب ${w.out}.`)] };
  const names = d.net.inputs, ast = readSum(a.eq, names); if (!ast) return { ok: false, cells: { ...cells, eq: false }, say: [x(`Use only these signals: ${names.join(', ')}. Write + for OR.`, `استخدم هذه الإشارات فقط: ${names.join(', ')}. اكتب + بمعنى OR.`)] };
  for (let m = 0; m < 2 ** names.length; m++) {
    const v = Object.fromEntries(names.map((n, i) => [n, ((m >> i) & 1) as Bit])); const on = names.filter((n) => v[n]); const groups = on.map(exclusive); if (new Set(groups).size < groups.length) continue; // two T signals are never 1 together
    const want = evalNet(d.net, v)[d.net.outs[0].from], is = evalAst(ast, Object.fromEntries(names.map((n, i) => [String.fromCharCode(97 + i), v[n]]))); if (want === is) continue;
    const list = on.length ? on.map((n) => `${n} = 1`).join(', ') : 'all = 0'; return { ok: false, cells: { ...cells, eq: false }, say: [want ? x(`Try ${list}: your ${w.out} is 0, but this row needs it to be 1.`, `جرّب ${list}: تعطي عبارتك ${w.out} = 0، لكن هذا الصف يحتاج إلى 1.`) : x(`Try ${list}: your ${w.out} is 1, but no row asks for it.`, `جرّب ${list}: تعطي عبارتك ${w.out} = 1، ولا يوجد صف يطلب ذلك.`)] };
  }
  return { ok: true, cells: { ...cells, eq: true }, say: [] };
}

/** All kinds except programs. Written and drawn answers are marked by the student: every line of the checklist ticked. */
export function check(w: Work, a: Answer): Report {
  switch (w.t) {
    case 'grid': return checkGrid(w.grid, a); case 'cond': return checkCond(w, a); case 'transfer': return checkTransfer(w.want, a); case 'signals': return checkSignals(w.want, a); case 'order': return checkOrder(w, a); case 'rows': return checkRows(w, a); case 'wire': return judgeWires(w.spec, a);
    case 'self': { const n = (a.ticks ? a.ticks.split(',') : []).filter(Boolean).length; return { ok: n === w.list.length, say: [] }; }
    case 'mips': throw new Error('programs are checked by running them');
  }
}
