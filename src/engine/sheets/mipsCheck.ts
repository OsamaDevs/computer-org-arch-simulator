/** Judges a MIPS answer by running it on several inputs. Any program that leaves the right registers and memory is right. */
import { friendlyAll } from '../mips/friendly';
import { decode, REG } from '../mips/isa';
import { SP, Session, type Stmt } from '../mips/session';
import { x } from './make';
import type { Case, Got, MipsSpec, Report, Say, Tx } from './types';

const LIMIT = 4000, GUARD = -1234567, MARK = 24589;
const R = (n: string) => REG.indexOf((n === '$0' ? '$zero' : n) as never);
const SAVED = ['$s0', '$s1', '$s2', '$s3', '$s4', '$s5', '$s6', '$s7'];
const code = (src: string) => src.split('\n').map((l) => l.replace(/#.*/, ''));
/** Registers an instruction reads and writes. */
function uses(w: number): { r: number[]; w: number[] } {
  const d = decode(w), n = d.name ?? ''; if (w === 0) return { r: [], w: [] }; if (n === 'jr') return { r: [d.rs], w: [] }; if (n === 'jal') return { r: [], w: [31] }; if (n === 'j') return { r: [], w: [] }; if (n === 'syscall') return { r: [2], w: [] };
  if (['mult', 'multu', 'div', 'divu'].includes(n)) return { r: [d.rs, d.rt], w: [] }; if (['mfhi', 'mflo'].includes(n)) return { r: [], w: [d.rd] };
  if (d.type === 'R') return { r: ['sll', 'srl', 'sra'].includes(n) ? [d.rt] : [d.rs, d.rt], w: [d.rd] }; if (/^s[bhw]$/.test(n) || n === 'beq' || n === 'bne') return { r: [d.rs, d.rt], w: [] }; return { r: n === 'lui' ? [] : [d.rs], w: [d.rt] };
}
interface Run { s: Session; steps: number; ended: boolean; /** First register read before anything was put in it. */ raw: { line: number; reg: string } | null; /** Control ran into a function without a call: from which part of the program, into which function. */ fell: { from: string; into: string } | null; /** Functions that were called and have not returned. */ open: string[] }
/** `known`: registers that hold a meaningful value at the start. */
async function drive(s: Session, known: string[], fns: string[] = []): Promise<Run> {
  const have = new Set(known.map(R)); [0, 1, 28, 29, 30, 31].forEach((r) => have.add(r)); let raw: Run['raw'] = null, fell: Run['fell'] = null, n = 0; const heads = new Map(fns.map((f) => [s.addr(f), f])); const inside = (a: number) => [...heads].filter(([h]) => h <= a).sort((p, q) => q[0] - p[0])[0]?.[1] ?? 'main'; const open: string[] = [];
  for (; n < LIMIT && !s.ended && !s.error && !fell; n++) {
    const st: Stmt | null = s.next(); if (st && !raw) { const u = uses(st.word); const b = decode(st.word).name === 'sw' && decode(st.word).rs === 29 ? undefined : u.r.find((q) => !have.has(q)); /* pushing any register is fine */ if (b !== undefined) raw = { line: st.line, reg: REG[b] }; u.w.forEach((q) => have.add(q)); } else if (st) uses(st.word).w.forEach((q) => have.add(q));
    const name = st && decode(st.word).name; await s.step(); const nx = s.next(); if (name === 'jal' && nx) open.push(heads.get(nx.addr) ?? '?'); else if (name === 'jr') open.pop(); if (st && nx && !s.ended && !fell && heads.has(nx.addr) && nx.addr === st.addr + 4 && !/^(jal|j|beq|bne) /.test(st.text)) fell = { from: inside(st.addr), into: heads.get(nx.addr)! };
  }
  return { s, steps: n, ended: s.ended, raw, fell, open };
}
const words = (s: Session, label: string, n: number) => Array.from({ length: n }, (_, i) => s.word(s.addr(label) + 4 * i));
const runtime = (s: Session): Say[] => { const e = s.error!; const n = e.line;
  return e.kind === 'align' ? [x(`Line ${n}: this address is not a multiple of 4, so no word starts there. Check the offset: index × 4.`, `السطر ${n}: هذا العنوان ليس من مضاعفات 4، فلا تبدأ عنده كلمة. راجع الإزاحة: الفهرس × 4.`)]
    : e.kind === 'overflow' ? [x(`Line ${n}: the result does not fit in 32 bits.`, `السطر ${n}: النتيجة لا تتسع في 32 بت.`)] : [x(`Line ${n}: the program used an address where there is nothing. Check the base register.`, `السطر ${n}: استخدم البرنامج عنوانًا لا يوجد فيه شيء. راجع مسجل الأساس.`)]; };
const noReturn = (n: string) => x(`${n} never returns. End it with jr $ra.`, `لا تعود ${n} أبدًا. اختمها بالتعليمة jr $ra.`);
const endless: Tx = x('The program does not stop. Check that the counter changes in every pass and that the loop has a way out.', 'لا يتوقف البرنامج. تأكد أن العداد يتغير في كل دورة وأن للحلقة مخرجًا.');
const list = (o: Record<string, number>) => Object.entries(o).map(([k, v]) => `${k} = ${v}`).join(', ');
const nice = (a: number[]) => a.map((v) => (v === GUARD ? '…' : v)).join(', ');
/** An `lw` or `sw` whose offset is the index itself. */
function indexSlip(spec: MipsSpec, src: string): Tx | null {
  for (const { i, base } of spec.index ?? []) if (i && code(src).some((l) => new RegExp(`\\b[ls]w\\s+\\$\\w+\\s*,\\s*${i}\\s*\\(\\s*\\${base}\\s*\\)`).test(l))) return x(`You used the index. A word is 4 bytes, so the offset is ${i} × 4 = ${i * 4}.`, `استخدمت الفهرس نفسه. الكلمة 4 بايت، لذلك الإزاحة هي ${i} × 4 = ${i * 4}.`); return null;
}
/** The first difference between what a run left and what it should leave. */
function differs(want: Case['want'], g: Got): Tx | null {
  for (const [r, v] of Object.entries(want.regs ?? {})) if (g.regs[r] !== v) return x(`${r} should be ${v}. Your program leaves ${g.regs[r]}.`, `يجب أن يكون ${r} = ${v}. يترك برنامجك ${g.regs[r]}.`);
  for (const [m, v] of Object.entries(want.mem ?? {})) { const i = v.findIndex((q, j) => q !== g.mem[m][j]); if (i >= 0) return i < v.length - 1 || v[i] !== GUARD ? x(`${m}[${i}] should be ${v[i]}. Your program leaves ${g.mem[m][i]}.`, `يجب أن يكون ${m}[${i}] = ${v[i]}. يترك برنامجك ${g.mem[m][i]}.`) : x(`Your loop went one element too far: it changed the word after ${m}[${i - 1}].`, `تجاوزت الحلقة عنصرًا زائدًا: غيّرت الكلمة التي بعد ${m}[${i - 1}].`); }
  return null;
}
const fail = (...say: (Say | null | false | undefined)[]): Report => ({ ok: false, say: say.filter((s): s is Say => !!s) });
const asked = (c: Case, bases: Record<string, string> = {}) => { const o = { ...c.regs }; for (const k of Object.values(bases)) delete o[k]; const m = Object.entries(c.mem ?? {}).map(([k, v]) => `${k} = {${v.length > 8 ? nice(v.slice(0, 6)) + ', …' : nice(v)}}`); return [list(o), ...m].filter(Boolean).join('; '); };

export async function checkMips(spec: MipsSpec, src: string): Promise<Report> {
  const mine = code(src); if (!mine.some((l) => l.trim() && !/^\s*(\.|\w+:\s*(\.|$))/.test(l))) return { ok: false, empty: true, say: [x('Write at least one instruction first.', 'اكتب تعليمة واحدة على الأقل أولًا.')] };
  if (spec.shape === 'lines' && mine.some((l) => /^\s*(\w+:\s*)?\.data\b/.test(l))) return fail(x('Write only the instructions here. The arrays are already in memory.', 'اكتب التعليمات فقط هنا. المصفوفات موجودة في الذاكرة بالفعل.'));
  const slip = indexSlip(spec, src); const got: { c: Case; g: Got }[] = []; const errors = (s: Session): Report => ({ ok: false, say: friendlyAll(s.errors, src).slice(0, 3).map((e) => ({ k: `mp.e.${e.k}`, v: e.v })) });
  if (spec.shape === 'lines') return lines(); const typing = new Session(src); return typing.errors.length ? errors(typing) : fn();

  async function lines(): Promise<Report> {
    let bad: Tx | null = null, at: Case | null = null;
    for (const c of spec.cases) {
      const mem = Object.entries(c.mem ?? {}); const s = new Session(`${src}\n__end: nop\n.data\n${mem.map(([k, v]) => `${new RegExp(`^\\s*${k}\\s*:`, 'm').test(src) ? '' : k + ':\n'}__${k}: .word ${[...v, GUARD].join(', ')}`).join('\n')}\n`);
      if (s.errors.length) return errors(s);
      const known = [...Object.keys(c.regs ?? {}), ...Object.values(spec.bases ?? {})]; REG.forEach((r, i) => { if (/^\$[vast]\d/.test(r) && !known.includes(r)) s.setReg(r, 700000 + i * 1111); }); for (const [k, v] of Object.entries(c.regs ?? {})) s.setReg(k, v); for (const [k, b] of Object.entries(spec.bases ?? {})) s.setReg(b, s.addr('__' + k));
      const run = await drive(s, known); if (s.error) return fail(slip, ...(slip ? [] : runtime(s))); if (run.raw) return fail(x(`Line ${run.raw.line} reads ${run.raw.reg}, but nothing has put a value in it yet.`, `السطر ${run.raw.line} يقرأ ${run.raw.reg}، ولم توضع فيه أي قيمة بعد.`)); if (!run.ended) return fail(endless);
      const sn = s.snap(); const g: Got = { regs: Object.fromEntries(Object.keys({ ...c.regs, ...c.want.regs }).map((r) => [r, sn.r[R(r)] | 0])), mem: Object.fromEntries(mem.map(([k, v]) => [k, words(s, '__' + k, v.length + 1)])) }; got.push({ c, g });
      const w: Case['want'] = { regs: c.want.regs, mem: Object.fromEntries(mem.map(([k, v]) => [k, [...(c.want.mem?.[k] ?? v), GUARD]])) }; const d = differs(w, g); if (d && !bad) { bad = d; at = c; }
    }
    if (!bad) return { ok: true, say: [] };
    const spot = slip ?? spec.spots?.find((p) => got.every(({ c, g }) => p.is(c, g)))?.say; const t = asked(at!, spec.bases);
    return fail(spot, x(`Test: ${t}. ${bad[0]}`, `الاختبار: ${t}. ${bad[1]}`));
  }

  async function fn(): Promise<Report> {
    const f = spec.fn!, all = [f.name, ...(f.calls ?? [])]; const lost = all.find((n) => typing.addr(n) < 0); const text = mine.join('\n');
    if (lost) return fail(x(`Give the function the label ${lost}: so that jal ${lost} finds it.`, `اكتب للدالة العلامة ${lost}: حتى تجدها التعليمة jal ${lost}.`));
    const body = text.slice(text.search(new RegExp(`^\\s*${f.name}\\s*:`, 'm'))); const nested = !!f.calls?.length && !/\bsw\s+\$ra\b/.test(body);
    const raLost = nested && x(`${f.name} uses jal, and jal overwrites $ra. Save $ra on the stack first, or ${f.name} cannot return to main.`, `تستخدم ${f.name} التعليمة jal، وهي تكتب فوق $ra. احفظ $ra في المكدس أولًا، وإلا لن تعود ${f.name} إلى main.`);
    if (f.main) {
      if (typing.addr('main') < 0) return fail(x('Write main: too. The question asks for the whole program.', 'اكتب main: أيضًا. يطلب السؤال البرنامج كاملًا.'));
      if (!new RegExp(`\\bjal\\s+${f.name}\\b`).test(text)) return fail(x(`main must call the function with jal ${f.name}.`, `يجب أن تستدعي main الدالة بالتعليمة jal ${f.name}.`));
      for (const l of Object.keys(f.main.mem ?? {})) if (typing.addr(l) < 0) return fail(x(`Name the array ${l} in .data.`, `سمِّ المصفوفة ${l} في .data.`));
      const run = await drive(typing, [], all); const s = typing;
      if (run.fell) return fail(run.fell.from === 'main' ? x(`After the call returns, main runs on into ${run.fell.into} again. Put j end after main and the label end: at the bottom.`, `بعد عودة الاستدعاء، تكمل main التنفيذ داخل ${run.fell.into} مرة أخرى. ضع j end بعد main والعلامة end: في آخر البرنامج.`) : noReturn(run.fell.from));
      if (s.error) return fail(raLost, ...(raLost ? [] : runtime(s))); if (!run.ended) return fail(raLost || endless); if (run.open.length) return fail(noReturn(run.open.at(-1)!));
      const sn = s.snap(); const g: Got = { regs: Object.fromEntries(Object.keys(f.main.regs ?? {}).map((r) => [r, sn.r[R(r)] | 0])), mem: Object.fromEntries(Object.entries(f.main.mem ?? {}).map(([k, v]) => [k, words(s, k, v.length)])) };
      if ((sn.r[29] >>> 0) !== SP) return fail(x('$sp does not end where it started. Add back exactly what you subtracted.', 'لا ينتهي $sp حيث بدأ. أضف بالضبط ما طرحته منه.'));
      const d = differs(f.main, g); if (d) { const v0 = Object.values(f.main.regs ?? {})[0]; const forgot = v0 !== undefined && (sn.r[2] | 0) === v0 && x(`The function returned ${v0} in $v0. main still has to copy it to ${Object.keys(f.main.regs!)[0]}.`, `أعادت الدالة ${v0} في $v0. بقي على main أن تنسخها إلى ${Object.keys(f.main.regs!)[0]}.`); const say = forgot || await direct(); return say && !('ok' in say) ? fail(say as Tx) : say && !say.ok ? say : fail(d); }
    }
    const r = await direct(); if (!r.ok) return r; const pushes = /\bsw\s+\$(s\d|ra)\b/.test(body);
    return { ok: true, say: f.stack && !pushes ? [x('The result is right. The question also hints at the stack: if you use $s registers, push them first.', 'النتيجة صحيحة. يلمّح السؤال أيضًا إلى المكدس: إذا استخدمت مسجلات $s فاحفظها أولًا.')] : [] };

    /** Calls the function itself with other inputs, so a program that only fits the given numbers is found out. */
    async function direct(): Promise<Report> {
      let bad: Tx | null = null, at: Case | null = null;
      for (const c of spec.cases) {
        const mem = Object.entries(c.mem ?? {}); const s = new Session(`.text\nj __test\n${src.replace(/^[ \t]*\.globl.*$/gm, '')}\n.text\n__test: jal ${f.name}\nli $k0, ${MARK}\n.data\n${mem.map(([k, v]) => `__${k}: .word ${[...v, GUARD].join(', ')}`).join('\n')}\n`); if (s.errors.length) return fail(endless);
        const known = [...Object.keys(c.regs ?? {}), ...Object.values(spec.bases ?? {}), ...SAVED]; const keep = Object.fromEntries(SAVED.map((r, i) => [r, 111 * (i + 1)]));
        REG.forEach((r, i) => { if (/^\$[vat]\d/.test(r)) s.setReg(r, 700000 + i * 1111); }); for (const [k, v] of Object.entries({ ...keep, ...c.regs })) s.setReg(k, v); for (const [k, b] of Object.entries(spec.bases ?? {})) s.setReg(b, s.addr('__' + k));
        const run = await drive(s, known, ['__test', ...all]); if (run.fell) return fail(noReturn(run.fell.from === '__test' || run.fell.from === 'main' ? f.name : run.fell.from)); if (run.raw) return fail(x(`Line ${run.raw.line - 2} reads ${run.raw.reg}, but nothing has put a value in it yet.`, `السطر ${run.raw.line - 2} يقرأ ${run.raw.reg}، ولم توضع فيه أي قيمة بعد.`)); if (s.error) { s.error.line -= 2; return fail(raLost, ...(raLost ? [] : runtime(s))); }
        const sn = s.snap(); if (!run.ended) return fail(raLost || endless); if (sn.r[26] !== MARK) return fail(noReturn(f.name));
        if ((sn.r[29] >>> 0) !== SP) return fail(x('$sp does not end where it started. Add back exactly what you subtracted.', 'لا ينتهي $sp حيث بدأ. أضف بالضبط ما طرحته منه.'));
        const g: Got = { regs: Object.fromEntries(Object.keys(c.want.regs ?? {}).map((r) => [r, sn.r[R(r)] | 0])), mem: Object.fromEntries(mem.map(([k, v]) => [k, words(s, '__' + k, v.length + 1)])) }; got.push({ c, g });
        const d = differs({ regs: c.want.regs, mem: Object.fromEntries(mem.map(([k, v]) => [k, [...(c.want.mem?.[k] ?? v), GUARD]])) }, g); if (d && !bad) { bad = d; at = c; }
        const spoiled = SAVED.find((r) => (sn.r[R(r)] | 0) !== keep[r]); if (!d && spoiled) return fail(x(`${f.name} changes ${spoiled} and does not restore it. The caller may still need ${spoiled}: push it first, pop it at the end.`, `تغيّر ${f.name} المسجل ${spoiled} ولا تعيد قيمته. قد يحتاجه المستدعي: احفظه في المكدس أولًا وأعده في النهاية.`));
      }
      if (!bad) return { ok: true, say: [] }; const spot = spec.spots?.find((p) => got.every(({ c, g }) => p.is(c, g)))?.say; const t = asked(at!, spec.bases); return fail(spot, x(`Test: ${f.name} with ${t}. ${bad[0]}`, `الاختبار: ${f.name} مع ${t}. ${bad[1]}`));
    }
  }
}
