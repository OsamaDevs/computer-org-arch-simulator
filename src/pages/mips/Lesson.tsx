import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { depth } from '../../engine/mips/frames';
import { REG, role } from '../../engine/mips/isa';
import type { Session } from '../../engine/mips/session';
import { Txt, useI18n, type Key } from '../../i18n';
import { save } from '../../store';
import { book } from '../sheets/progress';
import { LoopTable } from './LoopTable';
import { ArrayView, Explain, FlowChart, LineKey, MipsBar, RegCards, varsOf } from './parts';
import { whyOf, type Program as Prog } from './programs';
import { CallView, StackView } from './Stack';
import { useMips, type Mips } from './useMips';

interface LessonProps { p: Prog; children?: (m: Mips) => ReactNode; /** Stop the program when this becomes true. */ guard?: (s: Session) => boolean; /** Shown above the explanation. */ alert?: (m: Mips) => ReactNode }
/** Programs that are the answer to a sheet question: sheet, question, part. */
export const ANSWERS: Record<string, [number, string, string]> = { s3q2a: [3, 'q2', 'a'], s3q2b: [3, 'q2', 'b'], s3q3: [3, 'q3', 'a'], s3q5a: [3, 'q5', 'a'], s3q5b: [3, 'q5', 'b'], s3q5c: [3, 'q5', 'c'], s4if: [4, 'q1', 'a'], s4abs: [4, 'q1', 'b'], s4sq: [4, 'q1', 'c'], s4q2: [4, 'q2', 'a'], s4sum: [4, 'q3', 'a'], s4count: [4, 'q3', 'b'], s4leaf: [4, 'q5', 'a'], s4double: [4, 'q4', 'a'] };
const ONE = new Set(['s3q3', 's4q2']); const opened = new Set<string>();
const NOTES: Record<string, Key[]> = { s4sq: ['n.s4b0'], s4q2: ['n.s4t4'], s4count: ['n.s4c'], s4double: ['n.s4case', 'n.s4end', 'n.s4a2'] };
/** A solved sheet question stays closed until the student tried it, or asks for it. */
export const openTo = (id: string) => { const q = ANSWERS[id]; return !q || opened.has(id) || (book()[`s${q[0]}${q[1]}${q[2]}`] ?? 'new') !== 'new'; };
/** "Sheet 4 Q3b". Code comments stay in English, so this name does too. */
export const nameOf = (id: string, sheet = 'Sheet') => { const q = ANSWERS[id]; return q ? `${sheet} ${q[0]} ${q[1].toUpperCase()}${ONE.has(id) ? '' : q[2]}` : ''; };
export function useGate(id: string) {
  const { t } = useI18n(); const q = ANSWERS[id]; const [, again] = useState(0); const open = openTo(id);
  return { open, q, name: q ? `${t('sh.n', { n: q[0] })} ${q[1].toUpperCase()}${ONE.has(id) ? '' : q[2]}` : '', show: () => { opened.add(id); again((n) => n + 1); } };
}
export function Gate({ g, onShow }: { g: ReturnType<typeof useGate>; onShow?: () => void }) {
  const { t } = useI18n();
  return <section className="gate" data-testid="gate"><p><b><Txt k="sh.gate.t" v={{ q: g.name }} terms={false} /></b></p><p><Txt k="sh.gate.w" terms={false} /></p><div className="qbtns"><Link className="btn primary" to={`/sheets/${g.q[0]}#${g.q[1]}`}>{t('sh.gate.go')}</Link><button type="button" className="btn" data-testid="gate-open" onClick={() => { g.show(); onShow?.(); }}>{t('sh.anyway')}</button></div></section>;
}
/** A slide program with its C code, flowchart, registers and memory, stepped by the real engine. */
export function Lesson(o: LessonProps) {
  const { t } = useI18n(); const g = useGate(o.p.id); if (!g.open) return <Gate g={g} />;
  return <><Program {...o} />{NOTES[o.p.id]?.map((n) => <p className="note" style={{ marginTop: 10 }} key={n}><b>{t('sim.note')}</b> <Txt k={n} /></p>)}</>;
}
/** Register usage, as the sheets write it: $s1 : g. A register without a C name shows its job. */
export function Usage({ p }: { p: Prog }) {
  const { t, lang } = useI18n(); const C = varsOf(p.vars); const arr = new Set([p.array?.label, p.array2?.label]); const named = new Set(C.map(([, x]) => x)); const rest = p.regs.filter((r) => !named.has(r)); if (!p.regs.length) return null;
  return <section className="usage" data-testid="vars"><h3>{t(p.recipe ? 'mp.rec.list' : 'mp.usage')}</h3><ul dir="ltr">{[...C].sort((a, b) => REG.indexOf(a[1] as never) - REG.indexOf(b[1] as never)).map(([c, x]) => <li key={c}><span className="vh">{c} = {x}</span><code aria-hidden="true"><b>{x}</b> : {arr.has(c) ? <bdi dir={lang === 'ar' ? 'rtl' : 'ltr'}>{t('mp.baseof', { n: c })}</bdi> : c}</code></li>)}{rest.map((x) => <li key={x} className="rl"><code><b>{x}</b> : </code><bdi>{t(`use.${role(REG.indexOf(x as never))}` as Key)}</bdi></li>)}</ul></section>;
}
const STAGE = ['load', 'calc', 'store'] as const;
/** The program, line by line. Setup lines sit in a grey block, and the comments have a column of their own. */
function Listing({ p, line, nx }: { p: Prog; line?: number; nx?: number }) {
  const { t } = useI18n(); const src = p.src.split('\n'); const pre = useRef<HTMLOListElement>(null); const set = new Set(p.setup); let was = '';
  useEffect(() => { const el = pre.current, r = el?.querySelector<HTMLElement>('.cur'); if (el && r) el.scrollTop = r.offsetTop - el.clientHeight / 2; }, [line]);
  const parts = src.map((l) => { const m = /^(\s*)(.*?)\s*(#.*)?$/.exec(l)!; return { ind: m[1], code: m[2], com: m[3] ?? '' }; }); const wide = (c: string) => /\.word|\.space/.test(c); const w = Math.max(...parts.map((q) => (wide(q.code) ? 0 : q.code.length)));
  const has = STAGE.map((k) => Object.values(p.map).some((x) => x.f === k)); const head = (k: number, none = false) => <li key={'h' + k} className="sthead"><b>{t(`mp.rec.${STAGE[k]}` as Key)}</b>{none && <span>{t(`mp.rec.${STAGE[k]}0` as Key)}</span>}</li>;
  return <ol className="code num" dir="ltr" ref={pre} tabIndex={0} aria-label={t('mp.asm')} style={{ ['--w' as never]: `${w}ch` }}>{parts.flatMap((q, i) => { const n = i + 1; const out: ReactNode[] = []; if (set.has(n) && !set.has(n - 1)) out.push(<li key={'s' + n} className="sethead" dir="auto">{t('mp.setup')}</li>);
    const f = p.recipe ? p.map[n]?.f : undefined; if (f && f !== was) { const k = STAGE.indexOf(f as never); if (k === 1 && !has[0]) out.push(head(0, true)); out.push(head(k)); was = f; }
    out.push(<li key={n} value={n} className={'ln' + (set.has(n) ? ' set' : '') + (n === line ? ' cur' : n === nx ? ' nxt' : '') + (wide(q.code) ? ' wide' : '')}><i>{n}</i><code><span className="ind">{q.ind}</span>{q.code || ' '}</code>{q.com && <span className="cm">{q.com}</span>}</li>); return out; })}{p.recipe && !has[2] && head(2, true)}</ol>;
}
function Program({ p, children, guard, alert }: LessonProps) {
  const { t } = useI18n(); const calls = p.src.includes('jal'); const m = useMips(p.src, guard, p.stack || calls ? depth(p.src) : undefined); const { view: v } = m; const [speed, setSpeed] = useState(p.src.split('\n').length > 16 ? 5 : 2); const nav = useNavigate(); const line = v.last?.stmt.line, nx = v.next?.line; const at = line ? p.map[line] : undefined;
  const set = !!nx && p.setup.includes(nx) && !v.busy; const why = line && !v.error ? whyOf(p, line) : undefined;
  return <>
    <div className={'lesson' + (p.flow ? '' : ' noflow')}>
      <div className="codes"><section className="c-c">{p.c.length > 0 && p.c[0] && <><h3>{t('mp.c')}</h3><ol className="code" dir="ltr">{p.c.map((l, i) => <li key={i} className={at?.c.includes(i + 1) ? 'cur' : ''}><code>{l || ' '}</code></li>)}</ol></>}<Usage p={p} /></section>
        <section className="c-asm"><h3>{t('mp.asm')}</h3><Listing p={p} line={line} nx={nx} /><LineKey /></section></div>
      {p.flow && <section className="lf"><h3 style={{ marginBottom: 6 }}>{t('mp.flow')}</h3><FlowChart f={p.flow} cur={at?.f} /></section>}
      <div className="lr">{alert?.(m)}<RegCards m={m} names={p.regs} vars={p.vars} base={p.hex ? 'hex' : 'dec'} />{p.array && <ArrayView m={m} p={p.array} />}{p.array2 && <ArrayView m={m} p={p.array2} />}{calls && <CallView m={m} />}{p.stack && <StackView m={m} src={p.src} />}{children?.(m)}</div>
    </div>
    {p.trace && <LoopTable m={m} p={p} spec={p.trace} />}
    <div className="dock prog"><Explain m={m} fields={false} more={set ? <p><button type="button" className="btn small" data-testid="run-setup" onClick={() => m.until((s) => !p.setup.includes(s.next()?.line ?? 0))}>{t('mp.runset')}</button></p> : why && <p className="why" data-testid="why"><Txt k={`why.${why}` as Key} terms={false} /></p>} /><MipsBar m={m} speed={speed} setSpeed={setSpeed} bps={NONE} /></div>
    <p style={{ marginTop: 10 }}><button className="btn" onClick={() => { save('code', p.src); nav('/mips'); }}>{t('mp.open')}</button></p>
  </>;
}
const NONE: ReadonlySet<number> = new Set();
