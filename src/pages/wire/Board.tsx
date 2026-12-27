import { useState, type ReactNode } from 'react';
import { ADD, BW as W, BX as X, CLOCK, gates, isGate, join, kindOf, layout, MAXG, model, needsAdder, NONE, read, regsOf, setGates, stmtOf, togglePart, write, type Board, type WireSpec } from '../../engine/wiring';
import type { Answer, Tx } from '../../engine/sheets/types';
import { useI18n } from '../../i18n';
import { Frame, Legend, Seg } from '../../ui/kit';
import { Gate, Text, Wire } from '../../ui/svg';
import { T } from '../sheets/text';

type Tap = (id: string, end?: boolean) => void;
/** One tappable place of the drawing: at least 44 units wide and high. */
function Spot({ id, x, y, w, h, label, on, run, children }: { id: string; x: number; y: number; w: number; h: number; label: string; on?: boolean; run?: () => void; children?: ReactNode }) {
  if (!run) return <g>{children}</g>;
  return <g role="button" tabIndex={0} data-spot={id} aria-label={label} aria-pressed={on} className={'tapg spot' + (on ? ' on' : '')} onClick={run} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); } }}><rect className="hit" x={x} y={y} width={w} height={h} rx={4} />{children}</g>;
}
/** The drawing itself. Without `tap` it is a picture. `lit` marks the wires of these sources; all wires are lit when it is missing. */
export function BoardPic({ spec, b, from, tap, lit, label }: { spec: WireSpec; b: Board; from?: string | null; tap?: Tap; lit?: string[]; label: string }) {
  const { t } = useI18n(); const g = layout(spec, b); const start = (n: string) => t('w.a.start', { n }), stop = (n: string) => t('w.a.end', { n });
  return <Frame w={g.w} h={g.h} label={label} max={560}>
    {g.wires.map((w) => { const on = lit ? lit.includes(w.src) : from ? w.src === from : true; return <g key={w.src} data-net={w.src}>{w.paths.map((p) => <Wire key={p.sink} k={w.k} v={on} dim={!on} p={p.p} arrow dots={on ? w.dots : undefined} />)}</g>; })}
    {g.sig.map(({ n, y }) => <Spot key={n} id={n} x={0} y={y - 23} w={n === CLOCK ? 58 : 46} h={46} label={start(n)} on={from === n} run={tap && (() => tap(n))}><circle className={'src k-' + kindOf(n, spec)} cx={n === CLOCK ? 52 : 30} cy={y} r={4} /><Text x={2} y={y + 5} a="start" c="ttl">{n}</Text></Spot>)}
    {g.gate.map(({ id, x, y }) => <Spot key={id} id={id} x={x - 6} y={y - 25} w={56} h={50} label={from && from !== id ? stop(id[0] === 'A' ? 'AND' : 'OR') : start(id[0] === 'A' ? 'AND' : 'OR')} on={from === id} run={tap && (() => tap(id, true))}><Gate t={id[0] === 'A' ? 'AND' : 'OR'} x={x} y={y} h={36} v={1} /><Text x={x + 17} y={y + 5} c="sm">{id[0] === 'A' ? 'AND' : 'OR'}</Text></Spot>)}
    {g.block.map(({ id, y, h }) => { const R = 46; const add = id === ADD; return <g key={id} data-block={id}><rect className="blk" x={X} y={y} width={W} height={h} rx={3} />
      {(add ? [['A', 1, 0], ['OUT', 1, 1], ['B', 1, 2]] as const : [['LD', 0, 0], ['CLK', 0, 1], ['IN', 1, 0], ['OUT', 1, 1]] as const).map(([p, c, r]) => { const out = p === 'OUT', key = out ? id : `${id}.${p}`, name = `${add ? 'Adder' : id} ${p}`; return <Spot key={p} id={key} x={X + c * (W / 2)} y={y + r * R} w={W / 2} h={R} label={out ? start(name) : stop(name)} on={out && from === id} run={tap && (() => tap(key, !out))}><Text x={c ? X + W - 5 : X + (p === 'CLK' ? 13 : 5)} y={y + r * R + 27} a={c ? 'end' : 'start'} c="sm">{p}</Text>{p === 'CLK' && <path className="arc" d={`M${X} ${y + r * R + 17}l10 6l-10 6`} />}</Spot>; })}
      <text className={add ? 'big' : 'ttl'} x={X + (add ? 24 : W / 2)} y={add ? y + h / 2 + 7 : y + 50.500} textAnchor="middle" pointerEvents="none">{add ? '+' : id}</text></g>; })}
  </Frame>;
}
/** Tray and drawing board. The whole drawing is one text in the answer, so a draft can be stored. */
export function Wiring({ spec, a, set }: { spec: WireSpec; a: Answer; set: (k: string, v: string) => void }) {
  const { t } = useI18n(); const b = read(a); const [from, setFrom] = useState<string | null>(null); const [say, setSay] = useState<{ x: Tx; bad?: boolean } | null>(null); const [back, setBack] = useState<string[]>([]);
  const put = (n: Board) => { setBack([...back.slice(-29), a.b ?? '']); set('b', write(n)); };
  const edit = (n: Board) => { put(n); setFrom(null); setSay(null); };
  const tap: Tap = (id, end) => {
    if (from === null) { if (end && !isGate(id)) { if (b.w[id]) { const { [id]: _, ...w } = b.w; put({ ...b, w }); setSay({ x: ['Wire removed.', 'حُذف السلك.'] }); } else setSay({ x: ['A wire starts at a signal, a gate or OUT. Tap one of these first.', 'يبدأ السلك من إشارة أو بوابة أو OUT. المس واحدًا منها أولًا.'], bad: true }); return; } setFrom(id); setSay(null); return; }
    if (from === id) { setFrom(null); return; } if (!end) { setFrom(id); setSay(null); return; }
    const r = join(spec, b, from, id); setSay({ x: r.say, bad: r.bad }); if (!r.bad) { put(r.b); setFrom(null); }
  };
  const nice = (k: string) => (isGate(k) ? (k[0] === 'A' ? 'AND' : 'OR') : k === ADD ? 'Adder OUT' : regsOf(spec).includes(k) || k === spec.extra ? `${k} OUT` : k); const some = b.on.length + gates(b).length > 0;
  return <div className="wiring" data-testid="wiring">
    <fieldset className="tray"><legend>{t('w.tray')}</legend><Seg label={t('w.and')} value={b.n.A} onChange={(n) => edit(setGates(b, 'A', n))} options={Array.from({ length: MAXG + 1 }, (_, i) => ({ v: i, l: i }))} /><Seg label={t('w.or')} value={b.n.O} onChange={(n) => edit(setGates(b, 'O', n))} options={Array.from({ length: MAXG + 1 }, (_, i) => ({ v: i, l: i }))} />
      <div className="chips">{[...regsOf(spec), ...(spec.extra ? [spec.extra] : []), ...(needsAdder(spec) ? [ADD] : [])].map((p) => <button key={p} type="button" className="chip" data-part-chip={p} aria-pressed={b.on.includes(p)} onClick={() => edit(togglePart(b, p))}>{p === ADD ? t('w.adder') : <>{t('w.reg')} <bdi dir="ltr">{p}</bdi></>}</button>)}</div></fieldset>
    <p className={'wsays' + (say?.bad ? ' bad' : '')} role="status" aria-live="polite" data-testid="wire-say">{say ? <T x={say.x} /> : from ? t('w.to', { n: nice(from) }) : some ? t('w.from') : t('w.empty')}</p>
    <BoardPic spec={spec} b={b} from={from} tap={tap} label={`${t('w.board')}: ${stmtOf(spec)}`} /><Legend kinds={['control', 'data', 'clock']} plain />
    <div className="qbtns"><button type="button" className="btn" data-testid="wire-undo" disabled={!back.length} onClick={() => { set('b', back[back.length - 1]); setBack(back.slice(0, -1)); setFrom(null); setSay(null); }}>{t('w.undo')}</button><button type="button" className="btn" data-testid="wire-clear" disabled={!some} onClick={() => edit(NONE)}>{t('w.clear')}</button></div>
  </div>;
}
export const ModelPic = ({ spec }: { spec: WireSpec }) => { const { t } = useI18n(); return <BoardPic spec={spec} b={model(spec)} label={`${t('sh.model')}: ${stmtOf(spec)}`} />; };
