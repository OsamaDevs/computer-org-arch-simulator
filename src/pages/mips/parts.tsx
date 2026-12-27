import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { bin, group } from '../../engine/bits';
import { explain } from '../../engine/mips/explain';
import { decode, h32, REG, role, writtenOrder, type Decoded } from '../../engine/mips/isa';
import type { Ran, Session } from '../../engine/mips/session';
import { Txt, useI18n, type Key, type Msg } from '../../i18n';
import { save } from '../../store';
import { Icon } from '../../ui/icons';
import { Frame, Seg, type Phase } from '../../ui/kit';
import type { Base } from '../ch5/data';
import { book } from '../sheets/progress';
import type { Flow, Program as Prog } from './programs';
import { useMips, type Mips, type View } from './useMips';

export const fmt32 = (v: number, b: Base) => (b === 'hex' ? h32(v) : b === 'dec' ? String(v | 0) : group(bin(v, 32)));
const FK: Record<string, string> = { op: 'control', funct: 'control', rs: 'data', rt: 'data', rd: 'clock', shamt: 'address', immediate: 'address', address: 'address' };
/** Fields drawn to scale: each field's width is its number of bits. */
export function Fields({ d, base = 'bin', word }: { d: Decoded; base?: Base; word: number }) {
  const { t } = useI18n(); const order = writtenOrder(d);
  const val = (v: number, w: number, b: Base) => (b === 'bin' ? bin(v, w) : b === 'hex' ? '0x' + v.toString(16) : String(v));
  const nm = (n: string, v: number) => (['rs', 'rt', 'rd'].includes(n) ? REG[v] : n === 'op' || n === 'funct' ? (n === 'funct' || d.type !== 'R' ? d.name ?? '' : '') : n === 'immediate' ? String(d.imm) : '');
  return <div className="fields" dir="ltr" role="group" aria-label={t(`mp.fmt${d.type}` as Key)}><div className="fhead"><b>{t(`mp.fmt${d.type}` as Key)}</b><code>{h32(word)}</code></div>
    <div className="frow">{d.f.map((f) => { const o = order.indexOf(f.n); return <div key={f.n} className={`fcell k-${FK[f.n]}`} style={{ flexGrow: f.w }} data-field={f.n}><small>{f.n}</small><b className={base === 'bin' ? 'b' : ''}>{val(f.v, f.w, base)}</b><span>{nm(f.n, f.v) || '\u00a0'}</span><i>{f.w} bits</i>{o >= 0 && <em aria-label={t('mp.src') + ' ' + (o + 1)}>{o + 1}</em>}</div>; })}</div></div>;
}
/** A source line as the student typed it: no comment, no label, single spaces. */
const typed = (s: string) => s.replace(/#.*/, '').replace(/^\s*[\w$.]+\s*:\s*/, '').replace(/\s+/g, ' ').replace(/ ?, ?/g, ', ').trim();
const opOf = (s: string) => s.split(' ')[0];
export function explainMsgs(v: View, last: Ran | null, label: (a: number) => string | null): Msg[] {
  if (v.error) return [{ k: `mp.r.${v.error.kind}`, v: { n: v.error.line } }];
  if (!last) return []; const s = explain(last.stmt.word, last.before, last.after, label);
  return [{ k: (s.k === 'x.li' && opOf(typed(last.stmt.source)) === 'li' ? 'x.li1' : s.k) as Key, v: s.v }];
}
/** What the last instruction did: the line you wrote, one sentence, then the real instruction for those who want it. */
export function Explain({ m, fields = true }: { m: Mips; fields?: boolean }) {
  const { view: v, ses } = m; const { t } = useI18n(); const last = v.last; const msgs = explainMsgs(v, last, (a) => ses.current?.labelAt(a) ?? null);
  const st = last?.stmt; const mine = st ? typed(st.source) : ''; const phase: Phase = !last ? 'before' : v.ended ? 'result' : 'now';
  return <section className="now" aria-live={v.busy ? 'off' : 'polite'}><h3 data-phase={phase}>{t(`sim.${phase}`)}</h3>
    {st && <p><code className="ins" dir="ltr" data-testid="mine">{mine}</code></p>}
    {st && st.parts > 1 && <p className="hint"><Txt k="mp.part" v={{ i: st.part, m: st.parts }} /></p>}
    {msgs.map((x, i) => <p key={i} data-testid={i ? undefined : 'now'} className={v.error ? 'err' : ''}><Txt {...x} terms={!v.error} /></p>)}
    {v.error && <p className="hint ltr"><b>{t('mp.mars')}:</b> <bdi dir="ltr">{v.error.msg}</bdi></p>}
    {!last && !v.error && <p data-testid="now"><Txt {...(v.status ?? { k: 'mp.start' })} /></p>}
    {last && v.status && <p className="hint"><Txt {...v.status} /></p>}
    {st && mine !== st.text && <details className="wrote"><summary>{t('mp.wrote')}</summary><p><code dir="ltr">{st.text}</code></p><p className="hint"><Txt k={opOf(mine) === opOf(st.text) ? 'mp.wrote.l' : 'mp.wrote.p'} v={{ o: opOf(mine) }} /></p></details>}
    {fields && st && <Fields d={decode(st.word, st.addr)} word={st.word} />}
  </section>;
}
/** What the two line markers mean (B15). */
export const LineKey = () => { const { t } = useI18n(); return <p className="linekey"><span><i className="ky" />{t('mp.key.cur')}</span><span><i className="kb" />{t('mp.key.nxt')}</span></p>; };
/** "a=$t1 b=$t0" as pairs [C name, register]. */
export const varsOf = (s?: string): [string, string][] => (s ? s.split(' ').map((p) => p.split('=') as [string, string]) : []);
export function RegCards({ m, names, base = 'dec', vars }: { m: Mips; names: readonly string[]; base?: Base; vars?: string }) {
  const { snap, last } = m.view; const C = Object.fromEntries(varsOf(vars).map(([c, x]) => [x, c]));
  return <div className="regcards" dir="ltr">{names.map((n) => { const i = REG.indexOf(n as never); const v = snap?.r[i] ?? 0; const ch = last && last.before.r[i] !== last.after.r[i]; return <div key={n} className={'rc' + (ch ? ' chg' : '')} data-reg={n} data-value={v}><b>{n}{C[n] && <em>{C[n]}</em>}</b><span key={m.view.v}>{fmt32(v, ['$sp', '$ra', '$gp'].includes(n) || (v >>> 0) >= 0x400000 && base === 'dec' && v > 0 ? 'hex' : base)}</span></div>; })}</div>;
}
export function RegTable({ m, base }: { m: Mips; base: Base }) {
  const { t } = useI18n(); const { snap, last, stale } = m.view; if (!snap) return null;
  const row = (n: string, num: string, r: string, v: number, was?: number) => <tr key={n} className={last && was !== v ? 'cur' : ''} data-reg={n} data-value={v}><th scope="row">{n}</th><td>{num}</td><td className="rl"><Txt k={r as Key} terms={false} /></td><td className="rv">{fmt32(v, base)}</td></tr>;
  return <>{stale && <p className="hint" data-testid="stale"><Txt k="mp.stale" terms={false} /></p>}<div className={'tablewrap regs' + (stale ? ' stale' : '')} dir="ltr" tabIndex={0} role="region" aria-label={t('mp.regsT')}><table><thead><tr><th>{t('mp.name')}</th><th>{t('mp.num')}</th><th>{t('mp.role')}</th><th>{t('mp.val')}</th></tr></thead><tbody>
    {REG.map((n, i) => row(n, '$' + i, `role.${role(i)}`, snap.r[i], last?.before.r[i] ?? snap.r[i]))}
    {(['pc', 'hi', 'lo'] as const).map((k) => <tr key={k} className={last && k !== 'pc' && last.before[k] !== snap[k] ? 'cur' : ''}><th scope="row">{k}</th><td /><td /><td className="rv">{fmt32(snap[k], k === 'pc' ? 'hex' : base)}</td></tr>)}
  </tbody></table></div></>;
}
export function MachineCode({ m }: { m: Mips }) {
  const { t } = useI18n(); const { stmts, last, next } = m.view; const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = ref.current, r = el?.querySelector<HTMLElement>('.cur,.nxt'); if (el && r) el.scrollTop = r.offsetTop - el.clientHeight / 2; }, [m.view.v]);
  return <div className="tablewrap mc" dir="ltr" ref={ref} tabIndex={0} role="region" aria-label={t('mp.machineT')}><table><thead><tr><th>{t('mp.addr')}</th><th>{t('mp.hex')}</th><th>{t('mp.basic')}</th><th>{t('mp.src')}</th></tr></thead><tbody>
    {stmts.map((s) => <tr key={s.addr} className={last?.stmt === s ? 'cur' : next === s ? 'nxt' : ''}><td>{h32(s.addr)}</td><td>{h32(s.word)}</td><td className="l">{s.text}</td><td className="l">{s.part === 1 ? `${s.line}: ${s.source.replace(/\s+/g, ' ')}` : ''}</td></tr>)}</tbody></table></div>;
}
export function MemTable({ m, seg, base }: { m: Mips; seg: 'data' | 'stack' | 'gp'; base: Base }) {
  const { t } = useI18n(); const { snap, last, src } = m.view; const s = m.ses.current; if (!snap || !s || m.view.stale) return null;
  const sp = snap.r[29] >>> 0, gp = snap.r[28] >>> 0; const labels = [...s.labels.keys()].filter((a) => a >= 0x10010000);
  const d = last ? decode(last.stmt.word) : null; const hit = d && d.f[0].v >= 32 ? (last!.before.r[d.rs] + d.imm) >>> 0 : -1;
  const start = seg === 'stack' ? Math.min(0x7ffffffc, Math.max(sp + 36, 0x7ffff000)) & ~3 : seg === 'gp' ? gp + 48 : 0x10010000;
  const rows = Array.from({ length: seg === 'data' ? Math.max(24, Math.min(256, ((Math.max(0, ...labels) - 0x10010000) >> 2) + 16)) : 24 }, (_, i) => (seg === 'data' ? start + i * 4 : start - i * 4) >>> 0); void src;
  return <div className="tablewrap mc" dir="ltr" tabIndex={0} role="region" aria-label={t('mp.memT')}><table><thead><tr><th>{t('mp.mark')}</th><th>{t('mp.addr')}</th><th>{t('mp.word')}</th></tr></thead><tbody>
    {rows.map((a) => <tr key={a} className={hit >>> 2 === a >>> 2 && hit > 0 ? 'cur' : ''}><td className="who">{[s.labelAt(a), a === sp && '$sp →', a === gp && '$gp →'].filter(Boolean).join(' ')}</td><td>{h32(a)}</td><td>{fmt32(s.word(a), base)}</td></tr>)}</tbody></table></div>;
}
export const SPEEDS = [1, 2, 5, 20, 0];
export function MipsBar({ m, speed, setSpeed, bps, children, disabled }: { m: Mips; speed: number; setSpeed: (n: number) => void; bps: ReadonlySet<number>; children?: React.ReactNode; disabled?: boolean }) {
  const { t } = useI18n(); const { view: v } = m; const can = !disabled && !!v.snap && !v.ended && !v.error && !v.stopped && v.stmts.length > 0;
  return <div className="timebar" role="group" aria-label={t('time.group')}>{children}
    <button className="btn primary" onClick={m.step} disabled={!can || v.busy} data-testid="step"><Icon n="step" />{t('time.step')}</button>
    <button className="btn" onClick={m.back} disabled={!v.canBack || v.busy || disabled} data-testid="back"><Icon n="back" />{t('time.back')}</button>
    {v.busy ? <button className="btn" onClick={m.stop} data-testid="stop"><Icon n="stop" />{t('mp.stop')}</button> : <button className="btn" onClick={() => m.run(speed, bps)} disabled={!can} data-testid="run"><Icon n="play" />{t('mp.run')}</button>}
    <button className="btn" onClick={() => v.src !== null && m.assemble(v.src)} disabled={disabled || !v.snap || v.stale} data-testid="reset"><Icon n="reset" />{t('time.reset')}</button>
    <label className="speed">{t('time.speed')}<select dir="ltr" value={speed} onChange={(e) => setSpeed(+e.target.value)} disabled={v.busy}>{SPEEDS.map((n) => <option key={n} value={n}>{n ? `${n}/s` : t('mp.max')}</option>)}</select></label></div>;
}
const CW = 164, RH = 78;
/** Small flowchart on a grid; the node that owns the last instruction lights up. */
export function FlowChart({ f, cur }: { f: Flow; cur?: string }) {
  const { t } = useI18n(); const cols = Math.max(...f.nodes.map((n) => n.col)) + 1, rows = Math.max(...f.nodes.map((n) => n.row)) + 1; const mL = f.edges.some((e) => e.how === 'back') ? 26 : 6, mR = f.edges.some((e) => e.how === 'skip') ? 34 : 6;
  const W = mL + cols * CW + mR, H = rows * RH + 6; const P = (id: string) => { const n = f.nodes.find((x) => x.id === id)!; const h = n.kind === 'dia' ? 58 : n.text.includes('\n') ? 46 : 34; return { n, x: mL + n.col * CW + CW / 2, y: n.row * RH + 34, h, w: n.kind === 'dia' ? CW - 10 : n.kind === 'end' ? 80 : CW - 20 }; };
  return <Frame w={W} h={H} label={t('mp.flow')} max={W * 1.15}>
    {f.edges.map((e, i) => { const a = P(e.a), b = P(e.b); let d = '', lx = 0, ly = 0, an: 'start' | 'end' = 'start';
      if (e.how === 'down') { d = `M${a.x} ${a.y + a.h / 2}V${b.y - b.h / 2}`; lx = a.x + 6; ly = a.y + a.h / 2 + 13; }
      else if (e.how === 'side') { const s = b.x > a.x ? 1 : -1; if (b.n.row > a.n.row && a.n.kind === 'dia') { d = `M${a.x + (s * a.w) / 2} ${a.y}H${b.x}V${b.y - b.h / 2}`; lx = a.x + (s * a.w) / 2 + 4; ly = a.y - 5; } else if (s > 0) { d = `M${a.x + a.w / 2} ${a.y}H${b.x}V${b.y - b.h / 2}`; } else { d = `M${a.x} ${a.y + a.h / 2}V${b.y}H${b.x + b.w / 2}`; } }
      else if (e.how === 'back') { d = `M${a.x - a.w / 2} ${a.y}H10V${b.y}H${b.x - b.w / 2}`; lx = 14; ly = a.y - 6; }
      else { const lane = e.how === 'hop' ? W - 20 : W - 8; d = `M${a.x + a.w / 2} ${a.y}H${lane}V${b.y}H${b.x + b.w / 2}`; lx = lane - 3; ly = a.y - 6; an = 'end'; }
      return <g key={i}><path className="fe" d={d} markerEnd="url(#fh)" />{e.label && <text x={lx} y={ly} textAnchor={an} className="sm">{e.label}</text>}</g>; })}
    <defs><marker id="fh" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L8 4L0 8z" fill="var(--off)" /></marker></defs>
    {f.nodes.map((n) => { const p = P(n.id); const L = n.text.split('\n'); const on = cur === n.id; return <g key={n.id} className={'fb' + (on ? ' on' : '')} data-node={n.id} data-on={on || undefined}>{n.kind === 'dia' ? <path d={`M${p.x - p.w / 2} ${p.y}L${p.x} ${p.y - p.h / 2}L${p.x + p.w / 2} ${p.y}L${p.x} ${p.y + p.h / 2}z`} /> : <rect x={p.x - p.w / 2} y={p.y - p.h / 2} width={p.w} height={p.h} rx={n.kind === 'end' ? p.h / 2 : 3} />}{L.map((l, i) => <text key={i} x={p.x} y={p.y + 4.5 + (i - (L.length - 1) / 2) * 16} textAnchor="middle" className={l.length > 17 ? 'sm' : ''}>{l}</text>)}</g>; })}
  </Frame>;
}
export function ArrayView({ m, p }: { m: Mips; p: NonNullable<Prog['array']> }) {
  const s = m.ses.current, { snap, last } = m.view; if (!snap || !s) return null; const a0 = s.addr(p.label); if (a0 < 0) return null;
  const i = p.index ? snap.r[REG.indexOf(p.index as never)] : -1; const d = last ? decode(last.stmt.word) : null; const hit = d && d.f[0].v >= 32 ? (last!.before.r[d.rs] + d.imm - a0) / 4 : -1;
  return <section><h3 style={{ marginBottom: 6 }}><Txt k="mp.array" v={{ n: p.label }} terms={false} /></h3><div className="arr" dir="ltr">{Array.from({ length: p.n }, (_, j) => <div key={j} className={(j === i ? 'cur ' : '') + (j === hit ? 'hit' : '')}><small>{p.label}[{j}]</small><b>{s.word(a0 + 4 * j)}</b><small>{(a0 + 4 * j).toString(16)}</small><em>{j === i ? `${p.index === '$a1' ? 'k' : 'i'} = ${i}` : '\u00a0'}</em></div>)}</div></section>;
}
/** Stack drawn with high addresses on top; `frame` names what the program saved in each word. */
export function StackView({ m, names }: { m: Mips; names?: Record<number, string> }) {
  const { t } = useI18n(); const s = m.ses.current, { snap, last } = m.view; if (!snap || !s) return null; const sp = snap.r[29] >>> 0; const top = 0x7fffeffc; const rows = Array.from({ length: 7 }, (_, i) => top - i * 4); const over = sp > top;
  const d = last ? decode(last.stmt.word) : null; const hit = d && d.f[0].v >= 32 ? (last!.before.r[d.rs] + d.imm) >>> 0 : -1;
  return <section><h3 style={{ marginBottom: 6 }}>{t('mp.stackT')}</h3><p className="hint">{t('mp.high')}</p><div className="stk" dir="ltr" data-testid="stack">{over && <div className="live"><span>$sp →</span><code>{h32(sp)}</code><b>{s.word(sp)}</b><i /></div>}{rows.map((a) => <div key={a} className={(a >= sp && a < top ? 'live ' : 'free ') + (a === hit ? 'hit' : '')}><span>{a === sp ? '$sp →' : ''}</span><code>{h32(a)}</code><b>{names?.[top - a] === '$ra' ? h32(s.word(a)) : s.word(a)}</b><i>{a >= sp && a < top ? names?.[top - a] ?? '' : ''}</i></div>)}</div><p className="hint">↓ {t('mp.low')}</p></section>;
}
interface LessonProps { p: Prog; children?: (m: Mips) => React.ReactNode; /** Stop the program when this becomes true. */ guard?: (s: Session) => boolean; /** Shown above the explanation. */ alert?: (m: Mips) => React.ReactNode }
/** Programs that are the answer to a sheet question: sheet, question, part. */
const ANSWERS: Record<string, [number, string, string]> = { s3q2a: [3, 'q2', 'a'], s3q2b: [3, 'q2', 'b'], s3q3: [3, 'q3', 'a'], s3q5a: [3, 'q5', 'a'], s3q5b: [3, 'q5', 'b'], s3q5c: [3, 'q5', 'c'], s4if: [4, 'q1', 'a'], s4abs: [4, 'q1', 'b'], s4sq: [4, 'q1', 'c'], s4q2: [4, 'q2', 'a'], s4sum: [4, 'q3', 'a'], s4count: [4, 'q3', 'b'], s4leaf: [4, 'q5', 'a'], s4double: [4, 'q4', 'a'] };
const ONE = new Set(['s3q3', 's4q2']); const opened = new Set<string>();
const NOTES: Record<string, Key[]> = { s4sq: ['n.s4b0'], s4q2: ['n.s4t4'], s4count: ['n.s4c'], s4double: ['n.s4case', 'n.s4end', 'n.s4a2'] };
/** A slide program with its C code, flowchart, registers and memory, stepped by the real engine. A solved sheet question stays closed until the student tried it. */
export function Lesson(o: LessonProps) {
  const { t } = useI18n(); const q = ANSWERS[o.p.id]; const [open, setOpen] = useState(() => !q || opened.has(o.p.id) || (book()[`s${q[0]}${q[1]}${q[2]}`] ?? 'new') !== 'new');
  if (open) return <><Program {...o} />{NOTES[o.p.id]?.map((n) => <p className="note" style={{ marginTop: 10 }} key={n}><b>{t('sim.note')}</b> <Txt k={n} /></p>)}</>;
  const name = `${t('sh.n', { n: q![0] })} ${q![1].toUpperCase()}${ONE.has(o.p.id) ? '' : q![2]}`;
  return <section className="gate" data-testid="gate"><p><b><Txt k="sh.gate.t" v={{ q: name }} terms={false} /></b></p><p><Txt k="sh.gate.w" terms={false} /></p><div className="qbtns"><Link className="btn primary" to={`/sheets/${q![0]}#${q![1]}`}>{t('sh.gate.go')}</Link><button type="button" className="btn" data-testid="gate-open" onClick={() => { opened.add(o.p.id); setOpen(true); }}>{t('sh.anyway')}</button></div></section>;
}
function Program({ p, children, guard, alert }: LessonProps) {
  const { t } = useI18n(); const m = useMips(p.src, guard); const { view: v } = m; const [speed, setSpeed] = useState(2); const nav = useNavigate(); const line = v.last?.stmt.line, nx = v.next?.line; const at = line ? p.map[line] : undefined; const src = p.src.split('\n'); const pre = useRef<HTMLOListElement>(null);
  useEffect(() => { const el = pre.current, r = el?.querySelector<HTMLElement>('.cur'); if (el && r) el.scrollTop = r.offsetTop - el.clientHeight / 2; }, [line]);
  return <>
    <div className={'lesson' + (p.flow ? '' : ' noflow')}>
      <div className="codes">{p.c.length > 0 && p.c[0] && <section><h3>{t('mp.c')}</h3><ol className="code" dir="ltr">{p.c.map((l, i) => <li key={i} className={at?.c.includes(i + 1) ? 'cur' : ''}><code>{l || ' '}</code></li>)}</ol>{p.vars && <p className="vmap" data-testid="vars"><span>{t('mp.vars')}</span> <bdi dir="ltr">{varsOf(p.vars).map(([c, x]) => <code key={c}>{c} = {x}</code>)}</bdi></p>}</section>}
        <section><h3>{t('mp.asm')}</h3><ol className="code num" dir="ltr" ref={pre} tabIndex={0} aria-label={t('mp.asm')}>{src.map((l, i) => <li key={i} className={i + 1 === line ? 'cur' : i + 1 === nx ? 'nxt' : ''}><code>{l || ' '}</code></li>)}</ol><LineKey /></section></div>
      {p.flow && <section className="lf"><h3 style={{ marginBottom: 6 }}>{t('mp.flow')}</h3><FlowChart f={p.flow} cur={at?.f} /></section>}
      <div className="lr">{alert?.(m)}<Explain m={m} fields={false} /><RegCards m={m} names={p.regs} vars={p.vars} base={p.hex ? 'hex' : 'dec'} />{p.array && <ArrayView m={m} p={p.array} />}{p.array2 && <ArrayView m={m} p={p.array2} />}{p.stack && <StackView m={m} names={p.names} />}{children?.(m)}</div>
    </div>
    <MipsBar m={m} speed={speed} setSpeed={setSpeed} bps={NONE} />
    <p style={{ marginTop: 10 }}><button className="btn" onClick={() => { save('code', p.src); nav('/mips'); }}>{t('mp.open')}</button></p>
  </>;
}
const NONE: ReadonlySet<number> = new Set();
export const BaseSeg = ({ base, set }: { base: Base; set: (b: Base) => void }) => { const { t } = useI18n(); return <Seg label={t('base.label')} value={base} onChange={set} options={(['hex', 'dec', 'bin'] as const).map((v) => ({ v, l: t(`base.${v}`) }))} />; };
