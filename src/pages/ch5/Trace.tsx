import { useState } from 'react';
import type { Cpu } from '../../engine/basic';
import type { Tx } from '../../engine/sheets/types';
import { hex } from '../../engine/bits';
import { BASIC, COLS, type Col, type TraceRow } from '../../engine/trace';
import { Txt, useI18n } from '../../i18n';
import { T } from '../sheets/text';

export interface Seen extends TraceRow { say?: [Col, Tx][] }
/** The register trace table of Sheet 2 Q9. The student writes the next row first, then the machine runs the instruction and compares. */
export function Trace({ rows, first, c, onRun }: { rows: Seen[]; first: Cpu; c: Cpu; onRun: (yours: Partial<Record<Col, string>>) => void }) {
  const { t } = useI18n(); const [d, setD] = useState<Partial<Record<Col, string>>>({}); const [more, setMore] = useState<Col[]>([]); const cols = [...BASIC, ...COLS.filter((k) => more.includes(k))]; const last = rows[rows.length - 1]; const ready = c.S === 1 && c.SC === 0;
  const start: Record<Col, string> = { AC: hex(first.AC, 4), PC: hex(first.PC, 3), IR: '—', DR: '—', AR: '—', E: String(first.E) };
  const run = () => { onRun(Object.fromEntries(Object.entries(d).filter(([k, v]) => v?.trim() && cols.includes(k as Col)))); setD({}); };
  return <form className="trace panel" data-testid="trace" onSubmit={(e) => { e.preventDefault(); if (ready) run(); }}><h3>{t('m.trace')}</h3><p className="hint"><Txt k="m.trace.hint" terms={false} /></p>
    <div className="gridwrap"><table className="qgrid" dir="ltr" aria-label={t('m.trace')}><thead><tr><th scope="col">{t('m.trace.after')}</th>{cols.map((k) => <th key={k} scope="col">{k}</th>)}</tr></thead><tbody>
      <tr><td className="tx">{t('m.trace.start')}</td>{cols.map((k) => <td key={k}>{start[k]}</td>)}</tr>
      {rows.map((r, i) => <tr key={i} className={i === rows.length - 1 ? 'cur' : ''}><td className="nw">{r.name === 'INT' ? t('m.trace.int') : r.name}</td>{cols.map((k) => <td key={k}>{r.good && k in r.good ? r.good[k] ? <>{r.v[k]} <span className="mk yes" aria-label={t('sh.ok')}>✓</span></> : <><s>{r.yours![k]}</s> <b>{r.v[k]}</b></> : r.v[k]}</td>)}</tr>)}
      {ready && <tr className="fill"><td className="tx">{t('m.trace.next')}</td>{cols.map((k) => <td key={k} className="in"><input className="cell" dir="ltr" data-k={'tr' + k} aria-label={t('m.trace.guess', { r: k })} value={d[k] ?? ''} maxLength={5} style={{ width: k === 'E' ? 44 : 62 }} spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={(e) => setD({ ...d, [k]: e.target.value })} /></td>)}</tr>}
    </tbody></table></div>
    {ready ? <div className="qbtns"><button className="btn primary" data-testid="trace-run">{t('m.trace.run')}</button></div> : <p className="hint">{t(c.S ? 'm.trace.mid' : 'm.trace.halt')}</p>}
    <div role="status" aria-live="polite">{last?.good && <div className={'qfb ' + (last.say?.length ? 'no' : 'yes')} data-testid="trace-say"><b>{t(last.say?.length ? 'sh.no' : 'sh.ok')}</b>{last.say?.map(([k, x]) => <p key={k}><b dir="ltr">{k}</b>: <T x={x} /></p>)}</div>}</div>
    <div className="seg" role="group" aria-label={t('m.trace.more')}><span className="seglabel">{t('m.trace.more')}</span><span className="segbtns" dir="ltr">{COLS.filter((k) => !BASIC.includes(k)).map((k) => <button key={k} type="button" aria-pressed={more.includes(k)} onClick={() => setMore(more.includes(k) ? more.filter((q) => q !== k) : [...more, k])}>{k}</button>)}</span></div>
  </form>;
}
