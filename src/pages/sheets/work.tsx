import { lazy, Suspense, useRef, type ReactNode } from 'react';
import { TABLE } from '../../engine/control';
import { isCell, isTx } from '../../engine/sheets/make';
import type { Answer, Cell, Grid, Lbl, Report, Work } from '../../engine/sheets/types';
import { useI18n } from '../../i18n';
import { Seg, useNarrow } from '../../ui/kit';
import { Wiring } from '../wire/Board';
import { L, pick, T } from './text';

const Editor = lazy(() => import('../mips/Editor').then((m) => ({ default: m.Editor }))); const NONE: ReadonlySet<number> = new Set(); const NOERR: never[] = [];
export interface W { a: Answer; set: (k: string, v: string) => void; r: Report | null; id: string }
const mark = (r: Report | null, k: string) => (r?.cells && k in r.cells ? (r.cells[k] ? 'yes' : 'no') : '');
const Mark = ({ m }: { m: string }) => (m ? <span className={'mk ' + m} aria-hidden="true">{m === 'yes' ? '✓' : '✎'}</span> : null);

function Box({ c, w }: { c: Cell; w: W }) {
  const { lang } = useI18n(); const v = w.a[c.k] ?? '', m = mark(w.r, c.k), name = pick(lang, c.name); const common = { 'aria-label': name, 'aria-invalid': m === 'no' || undefined, 'data-k': c.k, className: 'cell ' + m, value: v };
  if (c.as === 'pick') return <span className="cw"><select {...common} dir={lang === 'ar' && c.opts!.some((o) => isTx(o) && o[0] !== o[1]) ? 'rtl' : 'ltr'} onChange={(e) => w.set(c.k, e.target.value)}><option value="">—</option>{c.opts!.map((o, i) => <option key={i} value={i}>{pick(lang, o)}</option>)}</select><Mark m={m} /></span>;
  const n = c.size ?? (c.as === 'dec' ? 4 : 6); const rest = { ...common, dir: 'ltr' as const, spellCheck: false, autoCapitalize: 'off', autoComplete: 'off', inputMode: (c.as === 'bin' || (c.as === 'dec' && !c.want.startsWith('-')) ? 'numeric' : 'text') as 'text' };
  if (n > 24) return <span className="cw wide"><textarea {...rest} rows={2} onChange={(e) => w.set(c.k, e.target.value.replace(/\n/g, ''))} /><Mark m={m} /></span>;
  return <span className="cw"><input {...rest} style={{ width: `calc(${Math.max(n, 2)}ch + 32px)` }} onChange={(e) => w.set(c.k, e.target.value)} /><Mark m={m} /></span>;
}
const wide = (c: Cell) => (c.size ?? 0) > 24;
export function GridView({ g, w, label }: { g: Grid; w?: W; label: string }) {
  const narrow = useNarrow(); if (g.turn && g.head) { const tab = g.rows.slice(0, g.turn), rest = g.rows.slice(g.turn); const all = [g.head, ...tab]; const rows = narrow ? g.head.map((_, j) => all.map((r) => r[j])) : tab; const head = narrow ? (rows.shift() as Lbl[]) : g.head; return <div className={'turnable' + (narrow ? ' turned' : '')}><GridView g={{ head, rows }} w={w} label={label} />{rest.length > 0 && <GridView g={{ rows: rest }} w={w} label={label} />}</div>; }
  const n = Math.max(g.head?.length ?? 0, ...g.rows.map((r) => r.length));
  const { lang } = useI18n(); return <div className="gridwrap"><table className={'qgrid' + (g.head ? '' : ' plain')} dir={g.head || lang === 'en' ? 'ltr' : 'rtl'} aria-label={label}>{g.head && <thead><tr>{g.head.map((h, i) => <th key={i} scope="col"><L l={h} /></th>)}</tr></thead>}
    <tbody>{g.rows.map((r, i) => { const b = r.find((c): c is Cell => isCell(c) && wide(c)); if (b && w) return <tr key={i}><td colSpan={n} className="full"><span>{r.filter((c) => !isCell(c) && c !== '').map((c, j) => <L key={j} l={c as Lbl} />)}</span><Box c={b} w={w} /></td></tr>;
      return <tr key={i}>{r.map((c, j) => (isCell(c) ? <td key={j} className="in">{w && <Box c={c} w={w} />}</td> : <td key={j} className={isTx(c) ? 'tx' : ''} dir={isTx(c) ? 'auto' : undefined}><L l={c} /></td>))}</tr>; })}</tbody></table></div>;
}
/** One line of notation. The arrow and the prime are hard to find on a phone keyboard, so there are keys for them. */
export function Line({ k, label, w, keys, hold }: { k: string; label: ReactNode; w: W; keys: string[]; hold: string }) {
  const { t } = useI18n(); const ref = useRef<HTMLInputElement>(null); const v = w.a[k] ?? '', m = mark(w.r, k);
  const put = (s: string) => { const e = ref.current!; const a = e.selectionStart ?? v.length, b = e.selectionEnd ?? a; w.set(k, v.slice(0, a) + s + v.slice(b)); requestAnimationFrame(() => { e.focus(); e.setSelectionRange(a + s.length, a + s.length); }); };
  return <div className="qline"><label><span className="ql">{label}</span><span className="cw wide"><input ref={ref} dir="ltr" data-k={k} className={'cell ' + m} aria-invalid={m === 'no' || undefined} value={v} placeholder={hold} spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={(e) => w.set(k, e.target.value)} /><Mark m={m} /></span></label>
    <span className="keys" dir="ltr">{keys.map((s) => <button key={s} type="button" className="key" aria-label={t('sh.ins', { s })} onClick={() => put(s)}>{s}</button>)}</span></div>;
}
const LDS = ['AR', 'PC', 'DR', 'AC', 'IR', 'TR'];
export const Tick = ({ on, set, children, k }: { on: boolean; set: () => void; children: ReactNode; k?: string }) => <label className="tick" data-k={k}><input type="checkbox" checked={on} onChange={set} /><span>{children}</span></label>;
export const flip = (s: string | undefined, v: string, order?: string[]) => { const l = s ? s.split(',') : []; const n = l.includes(v) ? l.filter((q) => q !== v) : [...l, v]; return (order ? n.sort((a, b) => order.indexOf(a) - order.indexOf(b)) : n).join(','); };

export function Workspace({ work, w }: { work: Work; w: W }) {
  const { t, lang } = useI18n(); const on = (k: string, v: string) => (w.a[k] ?? '').split(',').includes(v);
  switch (work.t) {
    case 'grid': return <GridView g={work.grid as Grid} w={w} label={t('sh.write')} />;
    case 'cond': return <div className="qlines"><Line k="s1" label={t('sh.st1')} w={w} keys={['←', "'"]} hold="" /><Line k="s2" label={t('sh.st2')} w={w} keys={['←', "'"]} hold="" /></div>;
    case 'transfer': return <Line k="s" label={t('sh.trans')} w={w} keys={['←', 'M[AR]', '∧']} hold="" />;
    case 'signals': return <div className="qsig"><Seg label={t('sh.bus')} value={w.a.bus ?? ''} options={['000', '001', '010', '011', '100', '101', '110', '111'].map((v) => ({ v, l: v }))} onChange={(v) => w.set('bus', v)} />
      <div className="seg" role="group" aria-label={t('sh.ld')}><span className="seglabel">{t('sh.ld')}</span><span className="segbtns" dir="ltr">{LDS.map((r) => <button key={r} type="button" aria-pressed={on('ld', r)} onClick={() => w.set('ld', flip(w.a.ld, r, LDS))}>{r}</button>)}</span></div>
      <Seg label={t('sh.mem')} value={w.a.mem ?? ''} options={[{ v: '', l: t('sh.none') }, { v: 'read', l: 'Read' }, { v: 'write', l: 'Write' }]} onChange={(v) => w.set('mem', v)} />
      <Seg label={t('sh.alu')} value={w.a.alu ?? ''} options={[{ v: '', l: t('sh.none') }, { v: 'ADD', l: 'ADD' }, { v: 'AND', l: 'AND' }, { v: 'DR', l: 'DR' }]} onChange={(v) => w.set('alu', v)} /></div>;
    case 'order': { const seq = w.a.seq ? w.a.seq.split(',') : []; return <div className="qorder"><div><h4>{t('sh.pool')}</h4><div className="chips" dir="ltr">{work.pool.map((p, i) => <button key={i} type="button" className="chip mono" disabled={seq.length > 5} onClick={() => w.set('seq', [...seq, i].join(','))}>{p.text}</button>)}</div></div>
      <div><h4>{t('sh.pulses')}</h4>{seq.length ? <ol className="seq" dir="ltr">{seq.map((i, n) => <li key={n}><i>{n + 1}</i><code>{work.pool[+i].text}</code><button type="button" aria-label={t('sh.remove', { n: n + 1, s: work.pool[+i].text })} onClick={() => w.set('seq', seq.filter((_, q) => q !== n).join(','))}>×</button></li>)}</ol> : <p className="hint">{t('sh.empty')}</p>}</div></div>; }
    case 'rows': return <div className="qlines"><fieldset className={'rowpick ' + mark(w.r, 'rows')}><legend>{t('sh.rows')}</legend><div tabIndex={0} dir="ltr" role="group" aria-label={t('sh.rows')}>{TABLE.map((r, i) => <Tick key={i} k={'row' + i} on={on('rows', String(i))} set={() => w.set('rows', flip(w.a.rows, String(i)))}><b>{r.ctl}</b> <code>{r.micro}</code></Tick>)}</div></fieldset>
      <Line k="eq" label={<bdi dir="ltr">{work.out} =</bdi>} w={w} keys={["'", '+', '(', ')']} hold="" /></div>;
    case 'mips': return <div className="qcode"><div className="regmap" dir="ltr">{work.spec.map.map(([c, r]) => <span key={c + r}><b>{c}</b> {r}</span>)}</div><Suspense fallback={<p role="status">{t('load.wait')}</p>}><Editor value={w.a.src ?? work.spec.starter} onChange={(s) => w.set('src', s)} label={t('sh.code')} breaks={NONE} onBreaks={() => {}} errors={NOERR} /></Suspense><p className="hint">{t('sh.accept')}</p></div>;
    case 'wire': return <Wiring spec={work.spec} a={w.a} set={w.set} />;
    case 'self': return work.how === 'write' ? <label className="qwrite"><span className="ql">{t('sh.write')}</span><textarea dir="auto" data-k="text" className="prose-t" rows={4} value={w.a.text ?? ''} onChange={(e) => w.set('text', e.target.value)} lang={lang} /></label> : <p className="drawit">{t('sh.draw')}</p>;
  }
}
export function Checklist({ work, w }: { work: Extract<Work, { t: 'self' }>; w: W }) {
  const { t } = useI18n(); return <fieldset className="checklist"><legend>{t('sh.marks')}</legend>{work.list.map((x, i) => <Tick key={i} k={'tick' + i} on={(w.a.ticks ?? '').split(',').includes(String(i))} set={() => w.set('ticks', flip(w.a.ticks, String(i)))}><T x={x} terms={false} /></Tick>)}</fieldset>;
}
