import { useEffect, useState } from 'react';
import type { Bit } from '../../engine/bits';
import { bin } from '../../engine/bits';
import { BUS } from '../../engine/basic';
import { DESIGNS, exclusive, TABLE } from '../../engine/control';
import { FACTOR, isScan, judgeRows, lineOf, MARK, rowsOf, sums, type ScanId } from '../../engine/method';
import { evalNet } from '../../engine/net';
import { Txt, useI18n, type Key, type Msg } from '../../i18n';
import { load, save } from '../../store';
import { Seg, Sim, Table } from '../../ui/kit';
import { Net } from '../../ui/Net';
import { T } from '../sheets/text';
import { Tick } from '../sheets/work';

const FIRST: Record<string, string[]> = { ar: ['T0'], read: ['T1'], write: ['D3', 'T4'], ien: ['p', 'B7'], enc: ['x2'], x1: ['D4', 'T4'], ac: ['D1', 'T5'] };
const on = (l: string[]) => Object.fromEntries(l.map((n) => [n, 1])) as Record<string, Bit>;
/** Steps 1 to 4: rows, control functions, OR, factor. The student picks the rows from the whole table. */
function Method({ id, done, onDone }: { id: ScanId; done: number; onDone: (n: number) => void }) {
  const { t } = useI18n(); const [on, setOn] = useState<number[]>([]); const [r, setR] = useState<ReturnType<typeof judgeRows> | null>(null); const [told, setTold] = useState(false); const need = rowsOf(id); const d = DESIGNS.find((q) => q.id === id)!; const plain = sums(id); const open = done > 0;
  const flip = (i: number) => { setR(null); setOn(on.includes(i) ? on.filter((q) => q !== i) : [...on, i].sort((x, y) => x - y)); }; const check = () => { const q = judgeRows(id, on); setR(q); if (q.ok) onDone(1); }; const tell = () => { setOn(need); setR(null); setTold(true); onDone(1); };
  const H = ({ n, k }: { n: number; k: Key }) => <h4><i>{n}</i>{t(k)}</h4>; const Next = ({ n }: { n: number }) => (done === n ? <div className="qbtns"><button type="button" className="btn primary" data-testid="mnext" onClick={() => onDone(n + 1)}>{t('c5.ctl.next')}</button></div> : null);
  return <><p className="wn" data-testid="now" aria-live="polite">{t('c5.ctl.stepn', { n: Math.max(done, 1) })}</p><ol className="method">
    <li><H n={1} k="c5.ctl.s1" /><p><Txt k="c5.ctl.s1.t" v={{ m: MARK[id] }} terms={false} /></p>
      <fieldset className={'rowpick' + (r ? (r.ok ? ' yes' : ' no') : open ? ' yes' : '')} disabled={open}><legend>{t('sh.rows')}</legend><div tabIndex={0} dir="ltr" role="group" aria-label={t('sh.rows')}>{TABLE.map((q, i) => (open && !need.includes(i) ? null : <Tick key={i} k={'mrow' + i} on={on.includes(i)} set={() => flip(i)}><b>{q.ctl}</b> <code>{q.micro}</code></Tick>))}</div></fieldset>
      <div role="status" aria-live="polite">{open ? <p className="qfb yes" data-testid="rows-say"><b>{t(told ? 'c5.ctl.s1.see' : 'c5.ctl.s1.ok', { n: need.length })}</b></p> : r && !r.ok && <p className="qfb no" data-testid="rows-say"><b>{t('sh.no')}</b><span>{on.length ? <T x={r.say!} /> : t('c5.ctl.s1.none')}</span></p>}</div>
      {!open && <div className="qbtns"><button type="button" className="btn primary" data-testid="rows-check" onClick={check}>{t('c5.ctl.s1.b')}</button><button type="button" className="btn" data-testid="rows-show" onClick={tell}>{t('c5.ctl.s1.show')}</button></div>}<Next n={1} /></li>
    {done > 1 && <li><H n={2} k="c5.ctl.s2" /><p>{t('c5.ctl.s2.t')}</p><div className="gridwrap"><table className="qgrid" dir="ltr" data-testid="cfs"><thead><tr><th scope="col">{t('c5.ctl.cf')}</th><th scope="col">{t('c5.ctl.wire')}</th></tr></thead><tbody>{need.map((i) => <tr key={i}><td><b>{TABLE[i].ctl}</b></td><td>{lineOf(id, i)}</td></tr>)}</tbody></table></div><Next n={2} /></li>}
    {done > 2 && <li><H n={3} k="c5.ctl.s3" /><p>{t('c5.ctl.s3.t')}</p><div className="pulse" data-testid="sums">{plain.map((q) => <div key={q.out}>{q.out} = {q.terms.join(' + ')}</div>)}</div><Next n={3} /></li>}
    {done > 3 && <li><H n={4} k="c5.ctl.s4" /><p><T x={FACTOR[id]} /></p><div className="pulse" data-testid="factored">{d.eq.map((q) => <div key={q}>{q}</div>)}</div><Next n={4} /></li>}
    {done > 4 && <li><H n={5} k="c5.ctl.s5" /><p>{t('c5.ctl.s5.t')}</p></li>}
  </ol></>;
}
export function Control({ demo }: { demo?: { current: (() => void) | null } }) {
  const { t } = useI18n(); const [all, setAll] = useState(() => load('ctl') === 'all'); const [done, setDone] = useState(0); const mode = (v: boolean) => { setAll(v); save('ctl', v ? 'all' : 'steps'); }; const [i, setI] = useState(0); const [v, setV] = useState<Record<string, Bit>>(on(FIRST.ar)); const [ien, setIen] = useState<Bit>(0);
  const go = (j: number) => { setI(j); setV(on(FIRST[DESIGNS[j].id])); setDone(0); }; useEffect(() => { if (demo) demo.current = () => { const j = DESIGNS.findIndex((q) => q.id === 'write'); setI(j); setAll(true); setV({ R: 1, T1: 1 }); }; });
  const d = DESIGNS[i]; const e = evalNet(d.net, v); const outs = d.net.outs.filter((o) => e[o.from]);
  const flip = (n: string) => setV((p) => { const q = { ...p }; const was = q[n]; for (const k of d.net.inputs) if (exclusive(k) === exclusive(n)) q[k] = 0; q[n] = was ? 0 : 1; return q; });
  const hits = TABLE.filter((s) => (d.id === 'enc' ? DESIGNS[5] : d).find.test(s.micro)); const what: Record<string, string> = { ar: 'AR ← ?', read: '? ← M[AR]', write: 'M[AR] ← ?', ien: 'IEN ← ?', enc: '? ← AR', x1: '? ← AR', ac: 'AC ← ?' };
  let now: Msg = outs.length ? { k: 'c5.ctl.on', v: { o: outs.map((o) => o.name).join(', '), i: d.net.inputs.filter((x) => v[x]).join(', ') } } : { k: 'c5.ctl.off' };
  if (d.id === 'ien') { const j = e.j, k = e.k; const q = j && k ? (ien ? 0 : 1) : j ? 1 : k ? 0 : ien; now = { k: 'c5.ctl.j', v: { q, j, k } }; }
  if (d.id === 'enc') { const s = e.s2 * 4 + e.s1 * 2 + e.s0; now = { k: 'c5.ctl.enc.now', v: { s: bin(s, 3), r: s ? (BUS[s] === 'M' ? 'M[AR]' : BUS[s]) : '—' } }; }
  const setRow = (ctl: string) => { const n: Record<string, Bit> = {}; const neg = /([A-Z]\d?)'/g; const s = ctl.replace(neg, ''); for (const x of d.net.inputs) if (new RegExp(`${x}(?!\\d)`).test(s)) n[x] = 1; setV(d.id === 'enc' ? { x1: 1 } : n); };
  const Pick = <Seg label={t('c5.ctl.pick')} value={i} options={DESIGNS.map((x, j) => ({ v: j, l: t(`c5.ctl.${x.id}` as Key) }))} onChange={go} ltr={false} />; const Mode = <Seg label={t('c5.ctl.mode')} value={all ? 1 : 0} options={[{ v: 0, l: t('c5.ctl.steps') }, { v: 1, l: t('c5.ctl.all') }]} onChange={(v) => mode(!!v)} ltr={false} />;
  const steps = !all && isScan(d.id); const head = <>{Mode}{Pick}{!all && d.id === 'enc' && <p className="hint">{t('c5.ctl.enc.t')}</p>}{steps && <Method key={d.id} id={d.id as ScanId} done={done} onDone={setDone} />}</>;
  if (steps && done < 5) return <Sim id="c5.ctl">{head}</Sim>;
  return <Sim id="c5.ctl" layout="wide" now={now} legend={['control']} notes={d.id === 'read' ? ['n.read'] : d.id === 'ac' ? ['n.acshl'] : undefined}
    table={<Table caption={t('c5.ctl.table', { t: what[d.id] })} head={['Control', 'Microoperations']} rows={hits.map((h) => [h.ctl, <>{h.micro}</>])} cur={hits.findIndex((h) => { const n = h.ctl.replace(/([A-Z]\d?)'/g, ''); const need = d.net.inputs.filter((x) => new RegExp(`${x}(?!\\d)`).test(n)); const no = [...h.ctl.matchAll(/([A-Z]\d?)'/g)].map((m) => m[1]); return need.length > 0 && need.every((x) => v[x]) && no.every((x) => !v[x]) && d.id !== 'enc'; })} onPick={(r) => setRow(hits[r].ctl)} />}>
    {head}
    <Net net={d.net} vals={v} onFlip={flip} label={t(`c5.ctl.${d.id}` as Key)} kind={() => 'control'} gk="control" />
    {!steps && <div className="pulse">{d.eq.map((q) => <div key={q}>{q}</div>)}</div>}
    {d.id === 'ien' && <Seg label="IEN" value={ien} options={[{ v: 0, l: '0' }, { v: 1, l: '1' }]} onChange={setIen} />}
  </Sim>;
}
