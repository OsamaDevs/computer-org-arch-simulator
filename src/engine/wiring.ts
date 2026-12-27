/** The drawing tray: a few parts, wires between them, and a check that names the mistake. Used for register transfer hardware. */
import type { Bit } from './bits';
import { x } from './sheets/make';
import type { Answer, Report, Tx } from './sheets/types';

export interface WireSpec {
  /** Control signals, in the order in which they are written. */ sig: string[];
  /** Control function as a sum of products: yT2 is [['y', 'T2']], x + yz is [['x'], ['y', 'z']]. */ cond: string[][];
  ops: { d: string; /** A register, or two registers to add. */ s: string | [string, string] }[];
  /** A register that is offered but not needed. */ extra?: string;
}
/** `n` counts gates, `on` lists the registers and the adder, `w` gives the source of every wired input. */
export interface Board { n: { A: number; O: number }; on: string[]; w: Record<string, string> }
export type Kind = 'control' | 'data' | 'clock';
export const ADD = '+', CLOCK = 'Clock', MAXG = 2;
export const NONE: Board = { n: { A: 0, O: 0 }, on: [], w: {} };
export const condText = (c: string[][]) => c.map((p) => p.join('')).join(' + ');
const srcText = (s: string | [string, string]) => (typeof s === 'string' ? s : s.join(' + '));
export const stmtOf = (s: WireSpec) => `${condText(s.cond)}: ${s.ops.map((o) => `${o.d} ← ${srcText(o.s)}`).join(', ')}`;
export const regsOf = (s: WireSpec) => { const l: string[] = []; for (const o of s.ops) for (const r of [...(typeof o.s === 'string' ? [o.s] : o.s), o.d]) if (!l.includes(r)) l.push(r); return l.sort((a, b) => (a < b ? -1 : 1)); };
export const needsAdder = (s: WireSpec) => s.ops.some((o) => typeof o.s !== 'string');
/** Blocks from top to bottom: the adder stands between the two registers that it adds. */
export const blocks = (s: WireSpec, b: Board) => { const r = [...regsOf(s), ...(s.extra ? [s.extra] : [])]; const all = needsAdder(s) ? [r[0], ADD, ...r.slice(1)] : r; return all.filter((k) => b.on.includes(k)); };
export const isGate = (k: string) => /^[AO]\d$/.test(k);
export const gates = (b: Board) => [...Array.from({ length: b.n.A }, (_, i) => 'A' + i), ...Array.from({ length: b.n.O }, (_, i) => 'O' + i)];
export const kindOf = (src: string, s: WireSpec): Kind => (src === CLOCK ? 'clock' : isGate(src) || s.sig.includes(src) ? 'control' : 'data');
const portKind = (sink: string): Kind => { const [p, q] = sink.split('.'); return q === 'CLK' ? 'clock' : isGate(p) || q === 'LD' ? 'control' : 'data'; };
export const read = (a: Answer): Board => { try { const b = JSON.parse(a.b ?? '') as Board; return b && b.n && Array.isArray(b.on) && b.w ? b : NONE; } catch { return NONE; } };
export const write = (b: Board) => JSON.stringify(b);

/* ---- changing the drawing ---- */
const cut = (b: Board, gone: (k: string) => boolean): Board => ({ ...b, w: Object.fromEntries(Object.entries(b.w).filter(([k, v]) => !gone(k.split('.')[0]) && !gone(v))) });
export const setGates = (b: Board, t: 'A' | 'O', n: number): Board => cut({ ...b, n: { ...b.n, [t]: n } }, (k) => k[0] === t && isGate(k) && +k[1] >= n);
export const togglePart = (b: Board, p: string): Board => (b.on.includes(p) ? cut({ ...b, on: b.on.filter((q) => q !== p) }, (k) => k === p) : { ...b, on: [...b.on, p] });
const feeds = (b: Board, from: string, to: string, seen = new Set<string>()): boolean => { if (from === to) return true; if (seen.has(from)) return false; seen.add(from); return Object.entries(b.w).some(([k, v]) => v === from && isGate(k.split('.')[0]) && feeds(b, k.split('.')[0], to, seen)); };
export interface Join { b: Board; say: Tx; bad?: boolean }
/** Draws one wire. `end` is an input such as "R1.LD", or a gate, which takes the wire at its free input. The same wire again removes it. */
export function join(s: WireSpec, b: Board, from: string, end: string): Join {
  const no = (say: Tx): Join => ({ b, say, bad: true }); const gate = isGate(end); const k = kindOf(from, s); const p = end.split('.')[0], port = end.split('.')[1];
  const twice = gate ? ['a', 'b'].map((q) => `${end}.${q}`).find((q) => b.w[q] === from) : b.w[end] === from ? end : undefined;
  if (twice) { const { [twice]: _, ...w } = b.w; return { b: { ...b, w }, say: x('Wire removed.', 'حُذف السلك.') }; }
  if (gate && k === 'clock') return no(x('The clock does not go through a gate here. It goes to the CLK input of a register.', 'لا تمر الساعة هنا عبر بوابة. تصل إلى المدخل CLK في المسجل.'));
  if (gate && k === 'data') return no(x('This gate works with one-bit control signals. The output of a register has many bits.', 'تعمل هذه البوابة مع إشارات تحكم من بت واحد. أما خرج المسجل ففيه بتات كثيرة.'));
  const want = gate ? 'control' : portKind(end);
  if (k !== want) return no(port === 'LD' ? (k === 'clock' ? x('LD says if the register may load. The clock says when. Connect the clock to CLK.', 'يحدد LD هل يُسمح للمسجل بالتحميل. وتحدد الساعة متى. صِل الساعة بالمدخل CLK.') : x('LD takes one control bit. The data of a register goes to IN.', 'يأخذ LD بت تحكم واحدًا. تذهب بيانات المسجل إلى IN.'))
    : port === 'CLK' ? x('Only the clock goes to CLK. A control signal goes to LD.', 'لا يصل إلى CLK إلا الساعة. تذهب إشارة التحكم إلى LD.')
    : p === ADD ? x('The adder adds the contents of two registers. A control signal does not enter it.', 'يجمع الجامع محتوى مسجلين. لا تدخل إليه إشارة تحكم.') : x('IN takes the data that is copied. The control signal goes to LD.', 'يأخذ IN البيانات التي تُنسخ. وتذهب إشارة التحكم إلى LD.'));
  if (gate) {
    if (feeds(b, end, from)) return no(x('A gate must not feed itself.', 'يجب ألا تغذي البوابة نفسها.'));
    const free = ['a', 'b'].map((q) => `${end}.${q}`).find((q) => !b.w[q]); if (!free) return no(x('Both inputs of this gate are used. Remove one wire first, or add a gate.', 'مدخلا هذه البوابة مشغولان. احذف سلكًا أولًا أو أضف بوابة.'));
    return { b: { ...b, w: { ...b.w, [free]: from } }, say: x('Wire drawn. Tap the next start.', 'رُسم السلك. المس بداية السلك التالي.') };
  }
  return { b: { ...b, w: { ...b.w, [end]: from } }, say: b.w[end] ? x('An input takes one wire, so the new wire replaced the old one.', 'يأخذ المدخل سلكًا واحدًا، لذلك حل السلك الجديد محل القديم.') : x('Wire drawn. Tap the next start.', 'رُسم السلك. المس بداية السلك التالي.') };
}

/* ---- what the gates make ---- */
/** The control function that reaches a point, as text; null when an input is still empty. */
export function madeBy(b: Board, src: string | undefined): string | null {
  if (!src) return null; if (!isGate(src)) return src; const [p, q] = ['a', 'b'].map((i) => madeBy(b, b.w[`${src}.${i}`])); if (!p || !q) return null;
  return src[0] === 'O' ? `${p} + ${q}` : [p, q].map((e) => (e.includes('+') ? `(${e})` : e)).join('');
}
const bitOf = (b: Board, src: string, v: Record<string, Bit>): Bit => (!isGate(src) ? v[src] ?? 0 : (() => { const l = ['a', 'b'].map((i) => bitOf(b, b.w[`${src}.${i}`], v)); return src[0] === 'O' ? (l[0] | l[1]) : (l[0] & l[1]); })()) as Bit;
const rows = (s: WireSpec) => Array.from({ length: 2 ** s.sig.length }, (_, m) => Object.fromEntries(s.sig.map((n, i) => [n, ((m >> (s.sig.length - 1 - i)) & 1) as Bit])));
const same = (s: WireSpec, b: Board, src: string) => rows(s).every((v) => bitOf(b, src, v) === (s.cond.some((p) => p.every((n) => v[n])) ? 1 : 0));
/** The parts that a wire end can reach, going forward. */
const used = (b: Board, g: string): boolean => Object.entries(b.w).some(([k, v]) => v === g && (isGate(k.split('.')[0]) ? used(b, k.split('.')[0]) : true));

/** Compares the drawing with the statement. The first faults come first: parts, then control, then data, then clock. */
export function judgeWires(s: WireSpec, a: Answer): Report {
  const b = read(a); if (!b.on.length && !b.n.A && !b.n.O) return { ok: false, empty: true, say: [x('Put a part on the board first.', 'ضع قطعة على اللوحة أولًا.')] };
  const say: Tx[] = []; const cond = condText(s.cond), all = regsOf(s); const more = b.on.find((k) => k === s.extra);
  const miss = all.filter((r) => !b.on.includes(r)); if (miss.length) say.push(x(`Still missing on the board: ${miss.join(' and ')}.`, `ما زال ينقص على اللوحة: ${miss.join(' و ')}.`));
  if (needsAdder(s) && !b.on.includes(ADD)) say.push(x('The + after the colon means add. So the drawing needs an adder.', 'علامة + بعد النقطتين تعني الجمع. لذلك يحتاج الرسم إلى جامع.'));
  if (more) say.push(x(`${more} is not in the statement. No third register is needed: both registers read the old values at the same clock edge.`, `${more} غير موجود في العبارة. لا نحتاج إلى مسجل ثالث: يقرأ المسجلان القيم القديمة عند حافة الساعة نفسها.`));
  const told = new Set<string>(); const tell = (key: string, t: Tx) => { if (!told.has(key)) { told.add(key); say.push(t); } };
  for (const { d, s: from } of s.ops) {
    if (!b.on.includes(d)) continue; const ld = b.w[`${d}.LD`], inn = b.w[`${d}.IN`]; const two = typeof from !== 'string';
    if (!ld) say.push(x(`LD of ${d} has no wire. Without LD = 1 the register keeps its old value.`, `لا يصل سلك إلى LD في ${d}. من دون LD = 1 يحتفظ المسجل بقيمته القديمة.`));
    else { const e = madeBy(b, ld); if (e === null) tell('open', x('A gate still has an empty input. Every gate here needs two signals.', 'ما زال لإحدى البوابات مدخل فارغ. تحتاج كل بوابة هنا إلى إشارتين.'));
      else if (!same(s, b, ld)) tell('cond' + e, condSay(s, e, cond, ld)); }
    if (!inn) say.push(two ? x(`Nothing enters IN of ${d}. The sum must come back to ${d}.`, `لا يدخل شيء إلى IN في ${d}. يجب أن يعود ناتج الجمع إلى ${d}.`) : x(`Nothing enters IN of ${d}. Look at the right side of its arrow.`, `لا يدخل شيء إلى IN في ${d}. انظر إلى ما على يمين سهمه.`));
    else if (two ? inn !== ADD : inn !== from) say.push(two ? x(`${d} would get a copy of ${inn}. The statement needs the sum, so the adder output goes to IN of ${d}.`, `سيأخذ ${d} نسخة من ${inn}. تحتاج العبارة إلى ناتج الجمع، لذلك يذهب خرج الجامع إلى IN في ${d}.`) : inn === d ? x(`${d} gets its own output, so nothing changes. The statement copies ${from} into ${d}.`, `يأخذ ${d} خرجه هو، فلا يتغير شيء. تنسخ العبارة ${from} إلى ${d}.`) : x(`IN of ${d} gets ${inn === ADD ? 'the sum' : inn}. The statement copies ${from} into ${d}.`, `يصل إلى IN في ${d}: ${inn === ADD ? 'ناتج الجمع' : inn}. تنسخ العبارة ${from} إلى ${d}.`));
    if (two && b.on.includes(ADD)) { const got = [b.w['+.A'], b.w['+.B']]; if (got.some((g) => !g)) tell('add', x('The adder still has an empty input.', 'ما زال للجامع مدخل فارغ.')); else if ([...got].sort().join() !== [...from].sort().join()) tell('add', x(`The adder makes ${got.map((g) => (g === ADD ? 'its own sum' : g)).join(' + ')}. The statement needs ${from.join(' + ')}.`, `يعطي الجامع ${got.map((g) => (g === ADD ? 'ناتجه هو' : g)).join(' + ')}. تحتاج العبارة إلى ${from.join(' + ')}.`)); }
    if (!b.w[`${d}.CLK`]) tell('clk', x(`${d} has no clock. A register loads only at a clock edge.`, `لا تصل الساعة إلى ${d}. لا يُحمَّل المسجل إلا عند حافة الساعة.`));
  }
  for (const r of all) if (!s.ops.some((o) => o.d === r) && (b.w[`${r}.LD`] || b.w[`${r}.IN`])) say.push(x(`${r} is only read here. Remove its wire at ${b.w[`${r}.LD`] ? 'LD' : 'IN'}, or it would change too.`, `يُقرأ ${r} هنا فقط. احذف سلكه عند ${b.w[`${r}.LD`] ? 'LD' : 'IN'}، وإلا تغيّر هو أيضًا.`));
  if (!say.length && gates(b).some((g) => !used(b, g))) say.push(x('One gate does nothing: its output goes nowhere. Remove it.', 'إحدى البوابات لا تفعل شيئًا: لا يصل خرجها إلى أي مكان. احذفها.'));
  if (say.length) return { ok: false, say: say.slice(0, 3) };
  const need = s.cond.filter((p) => p.length > 1).length; return { ok: true, say: b.n.A > need ? [x('It works. One AND gate is enough, because both LD inputs need the same signal.', 'الرسم يعمل. تكفي بوابة AND واحدة، لأن مدخلي LD يحتاجان إلى الإشارة نفسها.')] : [] };
}
/** The likely idea behind a wrong control signal. */
function condSay(s: WireSpec, e: string, cond: string, ld: string): Tx {
  const left = s.sig.filter((n) => n !== e);
  if (!isGate(ld)) return x(`Only ${e} reaches LD. The statement also needs ${left.join(' and ')}: LD must be ${cond}.`, `لا يصل إلى LD إلا ${e}. تحتاج العبارة أيضًا إلى ${left.join(' و ')}: يجب أن يكون LD = ${cond}.`);
  if (s.cond.length === 1) return e.includes('+') ? x(`Your gate makes ${e}: that is OR. ${cond} means that both are 1, so use AND.`, `تعطي بوابتك ${e}: هذه عملية OR. تعني ${cond} أن كليهما 1، فاستخدم AND.`) : x(`Your gate makes ${e}. The statement needs ${cond}.`, `تعطي بوابتك ${e}. تحتاج العبارة إلى ${cond}.`);
  return x(`Your gates make LD = ${e}. The statement needs ${cond}: letters side by side mean AND, and the + before the colon means OR.`, `تعطي بواباتك LD = ${e}. تحتاج العبارة إلى ${cond}: الحروف المتجاورة تعني AND، وعلامة + قبل النقطتين تعني OR.`);
}

/** A correct drawing, for the solution and for the guided example. */
export function model(s: WireSpec): Board {
  const w: Record<string, string> = {}; const n = { A: 0, O: 0 }; const terms = s.cond.map((p) => p.reduce((acc, q) => { const g = 'A' + n.A++; w[`${g}.a`] = acc; w[`${g}.b`] = q; return g; }));
  const ld = terms.reduce((acc, q) => { const g = 'O' + n.O++; w[`${g}.a`] = acc; w[`${g}.b`] = q; return g; });
  for (const o of s.ops) { w[`${o.d}.LD`] = ld; w[`${o.d}.CLK`] = CLOCK; if (typeof o.s === 'string') w[`${o.d}.IN`] = o.s; else { w['+.A'] = o.s[0]; w['+.B'] = o.s[1]; w[`${o.d}.IN`] = ADD; } }
  return { n, on: [...regsOf(s), ...(needsAdder(s) ? [ADD] : [])], w };
}

/* ---- where everything stands ---- */
type P = [number, number]; export const BX = 196, BW = 88; const RX = BX + BW, AX = 58, OX = 126, GATE = 40, ROW = 46, W0 = 324;
export interface Layout { w: number; h: number; sig: { n: string; y: number }[]; gate: { id: string; x: number; y: number }[]; block: { id: string; y: number; h: number }[]; wires: { src: string; k: Kind; paths: { sink: string; p: P[] }[]; dots: P[] }[] }
/** Every net has its own vertical track in each gap, so two wires never lie on each other. */
export function layout(s: WireSpec, b: Board): Layout {
  const sig = [...s.sig, CLOCK].map((n, i) => ({ n, y: 34 + i * ROW + (n === CLOCK ? 36 : 0) })); const yS = Object.fromEntries(sig.map((q) => [q.n, q.y])); const single = s.cond.findIndex((p) => p.length > 1); const first = s.cond.slice(0, Math.max(0, single)).flat().length;
  const a0 = 34 + first * ROW + ROW / 2; const end = yS[CLOCK]; const clear2 = Math.max(a0 + 60, end + 40); const gy: Record<string, number> = { A0: a0, A1: clear2, O0: first ? 34 + ROW * 0.7 : a0, O1: clear2 }; const gate = gates(b).map((id) => ({ id, x: id[0] === 'A' ? AX : OX, y: gy[id] }));
  let y = 14; const block = blocks(s, b).map((id) => { const h = id === ADD ? ROW * 3 : ROW * 2; const o = { id, y, h }; y += h + 18; return o; }); const top = Object.fromEntries(block.map((q) => [q.id, q.y]));
  const low = Math.max(end, ...gate.map((g) => g.y + 24)); const h0 = Math.max(y - 4, low + 26);
  const outAt = (k: string): P => (yS[k] !== undefined ? [k === CLOCK ? 54 : 32, yS[k]] : isGate(k) ? [(k[0] === 'A' ? AX : OX) + GATE, gy[k]] : k === ADD ? [RX, top[ADD] + ROW * 1.5] : [RX, top[k] + ROW * 1.5]);
  const inAt = (k: string): P => { const [p, q] = k.split('.'); return isGate(p) ? [p[0] === 'A' ? AX : OX + 5, gy[p] + (q === 'a' ? -9 : 9)] : p === ADD ? [RX, top[ADD] + ROW * (q === 'A' ? 0.5 : 2.5)] : q === 'LD' ? [BX, top[p] + ROW * 0.5] : q === 'CLK' ? [BX, top[p] + ROW * 1.5] : [RX, top[p] + ROW * 0.5]; };
  const nets: string[] = []; for (const [, v] of Object.entries(b.w)) if (!nets.includes(v)) nets.push(v); nets.sort((p, q) => outAt(p)[1] - outAt(q)[1]);
  const gap: string[][] = [[], [], [], []]; const track = (g: number, n: string) => { if (!gap[g].includes(n)) gap[g].push(n); return () => { const i = gap[g].indexOf(n), c = gap[g].length; const [l, r] = [[37, 54], [101, 125], [169, 191], [294, 320]][g]; return c === 1 ? (l + r) / 2 : l + ((r - l) * i) / (c - 1); }; };
  let lane = 0; const boxes = gate.map((g) => [g.x - 4, g.y - 22, g.x + GATE + 6, g.y + 22]); const blocked = (yy: number, x1: number, x2: number) => boxes.some(([l, t, , u]) => l < x2 && l + 4 >= x1 && yy > t && yy < u);
  const wires = nets.map((src) => {
    const [sx, sy] = outAt(src); const k = kindOf(src, s); const sinks = Object.keys(b.w).filter((q) => b.w[q] === src); let own: number | undefined; const away = () => (own ??= low + 12 + 8 * lane++);
    const todo = sinks.map((sink) => { const [ex, ey] = inAt(sink);
      if (k === 'data') { const t = track(3, src); return () => ({ sink, p: [[sx, sy], [t(), sy], [t(), ey], [ex, ey]] as P[] }); }
      const col = sx < AX ? 0 : sx < OX ? 1 : 2, to = ex <= AX ? 0 : ex < BX ? 1 : 2; const tb = track(to, src);
      if (col === to) return () => ({ sink, p: [[sx, sy], [tb(), sy], [tb(), ey], [ex, ey]] as P[] });
      if (col < to && !blocked(sy, sx, [54, 125, 191][to])) return () => ({ sink, p: [[sx, sy], [tb(), sy], [tb(), ey], [ex, ey]] as P[] });
      const ta = track(col, src), l = away(); return () => ({ sink, p: [[sx, sy], [ta(), sy], [ta(), l], [tb(), l], [tb(), ey], [ex, ey]] as P[] }); });
    return { src, k, todo };
  }).map(({ src, k, todo }) => { const paths = todo.map((f) => f()); return { src, k, paths, dots: forks(paths.map((q) => q.p)) }; });
  return { w: W0, h: Math.max(h0, lane ? low + 12 + 8 * lane : 0), sig, gate, block, wires };
}
/** Points where the branches of one net part. */
function forks(l: P[][]): P[] {
  const o: P[] = []; for (let i = 1; i < l.length; i++) for (let j = 0; j < i; j++) { const a = l[i], b = l[j]; let k = 0; while (k < a.length && k < b.length && a[k][0] === b[k][0] && a[k][1] === b[k][1]) k++; const f = a[k - 1]; if (!f || k >= a.length || k >= b.length) continue; const s1 = Math.sign(a[k][1] - f[1]) || Math.sign(a[k][0] - f[0]) * 2, s2 = Math.sign(b[k][1] - f[1]) || Math.sign(b[k][0] - f[0]) * 2; const near = Math.abs(a[k][1] - f[1]) < Math.abs(b[k][1] - f[1]) ? a[k] : b[k]; const pt = s1 === s2 ? near : f; if (!o.some((q) => q[0] === pt[0] && q[1] === pt[1])) o.push(pt); } return o;
}
