import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { bit, flipBit } from '../engine/bits';
import { Gloss, Lab, Txt, useI18n, type Key, type Msg } from '../i18n';

export function useNarrow(q = '(max-width: 720px)') {
  const [n, set] = useState(() => matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q); const f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [q]);
  return n;
}
/** True inside a lesson: the lesson already shows the title, so the simulator does not repeat it. */
export const InLesson = createContext(false);
/** A lesson can ask the simulator to show the case of its prediction. */
export type DemoRef = { current: (() => void) | null };
export const useDemo = (demo: DemoRef | undefined, run: () => void) => useEffect(() => { if (demo) demo.current = run; });
export function SimHead({ id, title, what, h }: { id: string; title?: Key; what?: Key; h?: string }) {
  return <header>{!useContext(InLesson) && <h2 id={h}><Txt k={title ?? (`${id}.title` as Key)} terms={false} /></h2>}<p className="what"><Txt k={what ?? (`${id}.what` as Key)} /></p></header>;
}
/** Heading of the sentence box: before anything ran, after a step, the outcome, or facts about a chosen part. */
export type Phase = 'before' | 'now' | 'result' | 'about';
export interface Preset { label: string; run: () => void; /** Where the example comes from: the slides, or a question of a sheet such as [1, 'Q5']. */ from?: 'slides' | readonly [sheet: 1 | 2 | 3 | 4, q: string] }
/** Example buttons, in small groups named after their source. The order of the buttons does not change. */
export function Presets({ list }: { list: Preset[] }) {
  const { t } = useI18n(); const name = (p: Preset) => (!p.from ? t('from.more') : p.from === 'slides' ? t('from.slides') : t('from.sheet', { n: p.from[0] })); const groups: { h: string; l: Preset[] }[] = [];
  for (const p of list) { const h = name(p), g = groups.find((x) => x.h === h); if (g) g.l.push(p); else groups.push({ h, l: [p] }); } const plain = list.every((p) => !p.from);
  return <section className="try"><h3>{t('sim.try')}</h3>{groups.map((g) => <div key={g.h} className="pfrom">{!plain && <h4><Lab s={g.h} /></h4>}<div className="chips">{g.l.map((p, i) => <button key={i} className="chip" data-testid="preset" onClick={p.run}><span>{Array.isArray(p.from) && <b className="pq"><bdi dir="ltr">{p.from[1]}</bdi>: </b>}<bdi>{p.label}</bdi></span></button>)}</div></div>)}</section>;
}
interface SimProps {
  id: string; children: ReactNode; now?: Msg | Msg[]; table?: ReactNode; presets?: Preset[]; time?: ReactNode; notes?: Key[]; legend?: SigKind[]; extra?: ReactNode;
  phase?: Phase; title?: Key; what?: Key;
  /** Table and presets go under the drawing until the screen is wide enough for both. `stack` always does that. */
  layout?: 'wide' | 'stack';
}
/** The one layout every simulator uses: sentence, diagram, controls, what happened, table, presets. */
export function Sim({ id, children, now, table, presets, time, notes, legend, extra, phase = 'result', title, what, layout }: SimProps) {
  const msgs = now ? (Array.isArray(now) ? now : [now]) : [];
  const { t } = useI18n();
  const h = useId(); const inside = useContext(InLesson);
  return (
    <article className="sim" data-sim={id} aria-labelledby={inside ? undefined : h} aria-label={inside ? t(title ?? (`${id}.title` as Key)) : undefined}>
      <SimHead id={id} title={title} what={what} h={h} />
      <div className={'simgrid' + (table || presets?.length || notes ? (layout ? ' ' + layout : '') : ' one')}>
        <div className="main">
          {children}
          {legend && <Legend kinds={legend} />}
          {msgs.length > 0 && <section className="now" aria-live="polite"><h3 data-phase={phase}>{t(`sim.${phase}`)}</h3>{msgs.map((m, i) => <p key={i} data-testid={i ? undefined : 'now'}><Txt {...m} /></p>)}</section>}
          {extra}
        </div>
        {(table || presets?.length || notes) && <aside className="side">
          {presets && presets.length > 0 && <Presets list={presets} />}
          {table}
          {notes?.map((n) => <p className="note" key={n}><b>{t('sim.note')}</b> <Txt k={n} /></p>)}
        </aside>}
      </div>
      {time}
    </article>
  );
}
export type SigKind = 'data' | 'control' | 'address' | 'clock';
export function Legend({ kinds, plain }: { kinds: SigKind[]; /** No values: the wires carry no 0 and 1. */ plain?: boolean }) {
  const { t } = useI18n();
  return <ul className="legend">{kinds.map((k) => <li key={k} className={'k-' + k}><svg viewBox="0 0 28 10" width="28" height="10" aria-hidden="true"><path d="M1 5H27" /></svg>{t(`sig.${k}` as Key)}</li>)}
    {!plain && <li><svg viewBox="0 0 60 12" width="60" height="12" aria-hidden="true" className="lv"><path className="on" d="M1 6H26" /><path className="off" d="M34 6H59" /></svg>{t('sig.level')}</li>}</ul>;
}
/** Bench mat with an SVG at full legible size; wide drawings scroll inside this frame, never the page. */
export function Frame({ w, h, label, children, max, className, fit = 1 }: { /** Smallest scale the drawing may shrink to before it scrolls. */ fit?: number; w: number; h: number; label: string; children: ReactNode; max?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  const { t } = useI18n();
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => setOver(el.scrollWidth > el.clientWidth + 2)); ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  return (
    <div className="framewrap">
      <div className={'frame ' + (className ?? '')} dir="ltr" ref={ref} tabIndex={over ? 0 : undefined} role={over ? 'region' : undefined} aria-label={over ? label : undefined}>
        <svg className="dia" viewBox={`0 0 ${w} ${h}`} style={{ minWidth: w * fit, maxWidth: max ?? w * 1.35 }} role="group" aria-label={label}>{children}</svg>
      </div>
      {over && <p className="panhint">{t('sim.pan')}</p>}
    </div>
  );
}
export function BitRow({ label, value, n, onChange, kind = 'data', mark, name }: { label: ReactNode; value: number; n: number; onChange?: (v: number) => void; kind?: SigKind; mark?: (i: number) => string | undefined; name?: string }) {
  const { t } = useI18n();
  const nm = name ?? (typeof label === 'string' ? label : '');
  return (
    <div className={'bitrow k-' + kind} dir="ltr"><span className="bl">{label}</span>
      <span className="bits">{Array.from({ length: Math.ceil(n / 4) }, (_, g) => <span className="nib" key={g}>{Array.from({ length: g === 0 && n % 4 ? n % 4 : 4 }, (_, j) => {
        const first = g === 0 ? n - 1 : n - 1 - (n % 4 || 4) - (g - 1) * 4; const i = first - j; const b = bit(value, i);
        const cls = `bit v${b} ${mark?.(i) ?? ''}`;
        return onChange ? <button key={i} className={cls} aria-label={t('sim.flip', { n: `${nm}${n > 1 ? `(${i})` : ''}`, v: b })} onClick={() => onChange(flipBit(value, i))}><i>{n > 1 ? i : ''}</i>{b}</button> : <span key={i} className={cls}><i>{n > 1 ? i : ''}</i>{b}</span>;
      })}</span>)}</span>
    </div>
  );
}
export function Table({ head, rows, cur, onPick, caption, split }: { head: ReactNode[]; rows: ReactNode[][]; cur?: number; onPick?: (i: number) => void; caption: string; split?: number }) {
  return (
    <div className={'tablewrap' + (head.length > 10 ? ' dense' : '')} dir="ltr"><table className={onPick ? 'pick' : ''}><caption dir="auto"><Lab s={caption} /></caption>
      <thead><tr>{head.map((h, i) => <th key={i} scope="col" className={i === split ? 'sp' : ''}><Gloss s={h} /></th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} aria-current={i === cur || undefined} className={i === cur ? 'cur' : ''} tabIndex={onPick ? 0 : undefined}
        onClick={onPick && (() => onPick(i))} onKeyDown={onPick && ((e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(i); } })}>
        {r.map((c, j) => <td key={j} className={(j === split ? 'sp' : '') + (typeof c === 'string' && /[+∧∨⊕←]/.test(c) ? ' nw' : '')}><Gloss s={c} /></td>)}</tr>)}</tbody></table></div>
  );
}
export function Seg<T extends string | number>({ label, value, options, onChange, ltr = true }: { label: string; value: T; options: { v: T; l: ReactNode }[]; onChange: (v: T) => void; ltr?: boolean }) {
  return <div className="seg" role="group" aria-label={label}><span className="seglabel"><Lab s={label} /></span><span className="segbtns" dir={ltr ? 'ltr' : undefined}>{options.map((o) => <button key={o.v} type="button" aria-pressed={o.v === value} onClick={() => onChange(o.v)}>{o.l}</button>)}</span></div>;
}
/** Text entry that keeps the draft while it is invalid and says so. */
export function Field({ label, value, onCommit, check, width, mono = true }: { label: ReactNode; value: string; onCommit: (s: string) => void; check?: (s: string) => boolean; width?: number; mono?: boolean }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const ok = !check || check(draft);
  return <label className="field"><span><Lab s={label} /></span><input dir="ltr" className={mono ? 'mono' : ''} style={{ width }} value={draft} aria-invalid={!ok} spellCheck={false} autoCapitalize="off" autoComplete="off"
    onChange={(e) => { setDraft(e.target.value); if (!check || check(e.target.value)) onCommit(e.target.value); }} /></label>;
}
export const Row = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={'row ' + className}>{children}</div>;
